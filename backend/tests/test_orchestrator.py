"""Orchestrator tests: in-memory SQLite plus a scripted fake LLM."""

from __future__ import annotations

import asyncio
from datetime import date
from typing import Any

from sqlalchemy import create_engine, select
from sqlalchemy.orm import Session
from sqlalchemy.pool import StaticPool

from backend.app.agent.agent_orchestrator import (
    AgentDecision,
    FinalPlan,
    run_agent,
)
from backend.app.agent.llm import LLMError, Message
from backend.app.agent.pii import mask_pii, restore_pii
from backend.app.agent.routes import build_forecast
from backend.app.contract.events import AgentEvent
from backend.app.models import (
    AgentRun,
    Base,
    Invoice,
    Proposal,
    ProposalKind,
    ProposalStatus,
    RunStatus,
)
from backend.app.seed import seed


def make_db() -> Session:
    engine = create_engine(
        "sqlite://",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    )
    Base.metadata.create_all(engine)
    session = Session(engine)
    seed(session, date.today())
    return session


class FakeLLM:
    """Scripted LLM: pops decisions and returns a fixed final plan."""

    def __init__(
        self,
        decisions: list[AgentDecision | Exception],
        *,
        providers: list[str] | None = None,
        final: FinalPlan | Exception | None = None,
        final_provider: str = "gemini",
    ) -> None:
        self.decisions = list(decisions)
        self.providers = list(providers or ["gemini"] * len(decisions))
        self.final = final
        self.final_provider = final_provider
        self.calls = 0

    async def complete_json(
        self,
        *,
        system: str,
        messages: list[Message],
        response_model: type[Any],
    ) -> tuple[Any, str]:
        if response_model is AgentDecision:
            index = self.calls
            self.calls += 1
            if index >= len(self.decisions):
                raise LLMError("script exhausted")
            item = self.decisions[index]
            provider = self.providers[index] if index < len(self.providers) else "gemini"
            if isinstance(item, Exception):
                raise item
            return item, provider
        if isinstance(self.final, Exception):
            raise self.final
        if self.final is None:
            raise LLMError("no final plan scripted")
        return self.final, self.final_provider


def call(tool: str, **args: Any) -> AgentDecision:
    return AgentDecision(
        thought=f"Use {tool} to move forward.",
        action="call_tool",
        tool_name=tool,
        tool_args=args,
    )


def finish() -> AgentDecision:
    return AgentDecision(
        thought="Enough information gathered; wrap up.", action="finish"
    )


async def collect(
    db: Session, llm: FakeLLM, command: str = "Protect cash"
) -> list[AgentEvent]:
    return [event async for event in run_agent(command, db, llm, "tester")]


def of_type(events: list[AgentEvent], name: str) -> list[Any]:
    return [event for event in events if event.type == name]


def test_happy_path_event_order_and_proposals() -> None:
    db = make_db()
    llm = FakeLLM(
        [
            call("forecast_cash", scenario="likely"),
            call("rank_overdue", limit=10),
            call("find_stockouts"),
            call("quote_suppliers", product_ids=[2, 6, 10, 15]),
            finish(),
        ],
        final=FinalPlan(summary="Cash turns negative in week 5.", reminder_messages={}),
    )
    events = asyncio.run(collect(db, llm))

    assert events[0].type == "run_started"
    assert events[-1].type == "run_completed"
    assert [event.seq for event in events] == list(range(len(events)))

    step_events = [event.type for event in events if event.type in {"step_started", "thought", "tool_call", "tool_result"}]
    assert step_events[:4] == ["step_started", "thought", "tool_call", "tool_result"]

    proposals = of_type(events, "proposal_created")
    kinds = [event.proposal.kind for event in proposals]
    assert kinds.count("collection_reminder") == 3
    assert kinds.count("purchase_order") == 4

    completed = events[-1]
    assert len(completed.proposal_ids) == len(proposals)

    stored = db.scalars(select(Proposal)).all()
    assert len(stored) == len(proposals)
    run = db.scalars(select(AgentRun)).one()
    assert run.status == RunStatus.COMPLETED
    assert len(run.steps) == 4


def test_invalid_tool_name_corrected_then_fails_on_second_error() -> None:
    db = make_db()
    bad = AgentDecision(
        thought="Try a tool that does not exist.",
        action="call_tool",
        tool_name="do_magic",
        tool_args={},
    )
    corrected = FakeLLM([bad, call("forecast_cash"), finish()], final=FinalPlan(summary="ok"))
    events = asyncio.run(collect(db, corrected))
    assert events[-1].type == "run_completed"

    db2 = make_db()
    failing = FakeLLM([bad, bad, finish()])
    failed_events = asyncio.run(collect(db2, failing))
    assert failed_events[-1].type == "run_failed"
    assert "invalid tool call" in failed_events[-1].error
    run = db2.scalars(select(AgentRun)).one()
    assert run.status == RunStatus.FAILED


def test_checkpoint_and_resume_continue_at_next_step() -> None:
    db = make_db()
    first = FakeLLM(
        [
            call("forecast_cash", scenario="likely"),
            call("rank_overdue", limit=10),
            call("find_stockouts"),
        ]
    )

    async def consume_three() -> str:
        run_id = ""
        seen_results = 0
        async for event in run_agent("Protect cash", db, first, "tester"):
            if event.type == "run_started":
                run_id = event.run_id
            if event.type == "tool_result":
                seen_results += 1
                if seen_results == 3:
                    break
        return run_id

    run_id = asyncio.run(consume_three())
    saved = db.scalars(select(AgentRun)).one()
    assert len(saved.steps) == 3

    second = FakeLLM([finish()], final=FinalPlan(summary="Resumed."))

    async def resume() -> list[AgentEvent]:
        return [
            event
            async for event in run_agent("ignored", db, second, "tester", run_id)
        ]

    resume_events = asyncio.run(resume())
    assert resume_events[0].type == "run_started"
    step_starts = of_type(resume_events, "step_started")
    assert step_starts == []
    tool_calls = of_type(resume_events, "tool_call")
    assert tool_calls == []
    assert resume_events[-1].type == "run_completed"
    assert "Resumed." in resume_events[-1].summary


def test_provider_switch_event_appears() -> None:
    db = make_db()
    llm = FakeLLM(
        [
            call("forecast_cash"),
            call("rank_overdue"),
            call("find_stockouts"),
            finish(),
        ],
        providers=["gemini", "gemini", "deepseek", "deepseek"],
        final=FinalPlan(summary="done"),
        final_provider="deepseek",
    )
    events = asyncio.run(collect(db, llm))
    switches = of_type(events, "provider_switch")
    assert len(switches) == 1
    assert switches[0].from_provider == "gemini"
    assert switches[0].to_provider == "deepseek"
    assert switches[0].step_index == 2


def test_invalid_final_plan_falls_back_to_templates() -> None:
    db = make_db()
    llm = FakeLLM(
        [call("rank_overdue", limit=10), finish()],
        final=LLMError("not valid json"),
    )
    events = asyncio.run(collect(db, llm))
    assert events[-1].type == "run_completed"
    reminders = [
        event.proposal
        for event in of_type(events, "proposal_created")
        if event.proposal.kind == "collection_reminder"
    ]
    assert reminders
    assert all("Namaste" in proposal.payload["message_draft"] for proposal in reminders)


def test_identical_tool_call_is_refused() -> None:
    db = make_db()
    llm = FakeLLM(
        [
            call("forecast_cash", scenario="likely"),
            call("forecast_cash", scenario="likely"),
            finish(),
        ],
        final=FinalPlan(summary="done"),
    )
    events = asyncio.run(collect(db, llm))
    assert events[-1].type == "run_completed"
    assert len(of_type(events, "tool_result")) == 1
    assert len(of_type(events, "tool_call")) == 1


def test_pii_masking_round_trip() -> None:
    text = "Call 9876543210 or +91 9123456789. GSTIN 27ABCDE1234F1Z5."
    masked, mapping = mask_pii(text)
    assert "9876543210" not in masked
    assert "9123456789" not in masked
    assert "27ABCDE1234F1Z5" not in masked
    assert restore_pii(masked, mapping) == text


def test_whatif_approved_changes_forecast_and_lists_assumptions() -> None:
    db = make_db()
    base = build_forecast(db, "likely", "none")
    far_invoice = db.scalars(
        select(Invoice).where(Invoice.paid_date.is_(None)).order_by(Invoice.due_date.desc())
    ).first()
    assert far_invoice is not None

    run = AgentRun(command="seed", status=RunStatus.COMPLETED, steps=[])
    db.add(run)
    db.flush()
    db.add(
        Proposal(
            agent_run_id=run.id,
            kind=ProposalKind.COLLECTION_REMINDER,
            title="Collect",
            summary="Collect early",
            payload={
                "customer_id": far_invoice.customer_id,
                "invoice_ids": [far_invoice.id],
                "amount_paise": far_invoice.amount_paise,
                "message_draft": "Please pay.",
                "indicative_interest_paise": 0,
            },
            evidence={},
            risk_level="medium",
            status=ProposalStatus.EXECUTED,
        )
    )
    db.commit()

    whatif = build_forecast(db, "likely", "approved")
    assert whatif.weeks[0].inflow_paise == base.weeks[0].inflow_paise + far_invoice.amount_paise
    assert whatif.beyond_horizon_inflow_paise == base.beyond_horizon_inflow_paise - far_invoice.amount_paise
    assert any("approved" in assumption.lower() for assumption in whatif.assumptions)
