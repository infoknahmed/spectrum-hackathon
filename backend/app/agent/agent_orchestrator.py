"""Agent orchestrator: tool-choosing loop with checkpoints and proposals.

The LLM only chooses tools and drafts text. Every number comes from the tools,
which wrap the pure engine.
"""

from __future__ import annotations

import json
import time
import uuid
from collections.abc import AsyncIterator
from dataclasses import dataclass
from datetime import UTC, datetime
from typing import Any, Literal

from pydantic import BaseModel, ConfigDict, Field
from sqlalchemy.orm import Session

from ..contract.api import ProposalOut
from ..contract.events import (
    AgentEvent,
    ProposalCreatedEvent,
    ProviderSwitchEvent,
    RunCompletedEvent,
    RunFailedEvent,
    RunStartedEvent,
    StepStartedEvent,
    ThoughtEvent,
    ToolCallEvent,
    ToolResultEvent,
)
from ..models import (
    AgentRun,
    Proposal,
    ProposalKind,
    ProposalStatus,
    RiskLevel,
    RunStatus,
)
from ..tools.registry import TOOLS, tool_schemas
from .llm import LLMClient, Message

MAX_STEPS = 8
MAX_LLM_CALLS = 12

SYSTEM_PROMPT = """You are OpsPilot, an operations analyst for a small Indian trader.
Your job is to protect cash over the next 13 weeks.
Rules:
- Choose ONE tool at a time from the provided tool schemas.
- Never invent or calculate numbers yourself; use tool results.
- After each tool result, decide the next tool or finish.
- Finish when you have enough to summarise the situation.
- Keep "thought" to a short public rationale (max 280 characters).
Available tools:
"""

FINAL_SYSTEM_PROMPT = """You are OpsPilot writing the final plan for an Indian trader.
Return JSON with "summary" (two sentences) and "reminder_messages" mapping
customer_id (string) to a polite payment-reminder draft. Do not invent numbers:
quote only the numbers provided in the tool results."""


class AgentDecision(BaseModel):
    """One LLM decision inside the loop."""

    model_config = ConfigDict(extra="ignore")

    thought: str = Field(max_length=280)
    action: Literal["call_tool", "finish"]
    tool_name: str | None = None
    tool_args: dict[str, Any] = Field(default_factory=dict)


class FinalPlan(BaseModel):
    """Final summary and per-customer reminder drafts."""

    model_config = ConfigDict(extra="ignore")

    summary: str
    reminder_messages: dict[int, str] = Field(default_factory=dict)


class _EventStream:
    """Assigns ``seq`` and timestamps to events for one run."""

    def __init__(self, run_id: str) -> None:
        self.run_id = run_id
        self._seq = 0

    def emit(self, event_cls: type[Any], **fields: Any) -> AgentEvent:
        event = event_cls(
            run_id=self.run_id,
            seq=self._seq,
            ts=datetime.now(UTC).isoformat(),
            **fields,
        )
        self._seq += 1
        return event


@dataclass(frozen=True)
class _StepContext:
    """Everything recorded for one completed step."""

    step_index: int
    thought: str
    tool: str
    args: dict[str, Any]
    result: dict[str, Any]
    provider: str
    duration_ms: int


def _now() -> datetime:
    return datetime.now(UTC)


def _validate_decision(decision: AgentDecision) -> tuple[BaseModel | None, str | None]:
    """Validate the tool name and arguments; return (payload, error)."""
    if decision.action == "finish":
        return None, None
    if not decision.tool_name:
        return None, "action is call_tool but tool_name is missing"
    spec = TOOLS.get(decision.tool_name)
    if spec is None:
        allowed = ", ".join(sorted(TOOLS))
        return None, f"unknown tool {decision.tool_name!r}; allowed tools: {allowed}"
    try:
        payload = spec.input_model.model_validate(decision.tool_args)
    except Exception as exc:  # noqa: BLE001 - surface any validation error to the LLM
        return None, f"invalid arguments for {decision.tool_name}: {exc}"
    return payload, None


def _decision_signature(tool: str, args: dict[str, Any]) -> str:
    return json.dumps({"tool": tool, "args": args}, sort_keys=True, default=str)


def _template_reminder(item: dict[str, Any]) -> str:
    return (
        f"Namaste {item['customer_name']}, invoice {item['invoice_id']} for "
        f"{item['amount_paise']} paise is {item['overdue_days']} days overdue. "
        "Please arrange payment this week."
    )


def proposal_to_out(proposal: Proposal) -> ProposalOut:
    """Convert an ORM proposal into the API contract model."""
    return ProposalOut(
        id=str(proposal.id),
        run_id=str(proposal.agent_run_id),
        kind=str(proposal.kind.value if hasattr(proposal.kind, "value") else proposal.kind),
        title=proposal.title,
        summary=proposal.summary,
        payload=dict(proposal.payload or {}),
        evidence=dict(proposal.evidence or {}),
        risk_level=str(
            proposal.risk_level.value if hasattr(proposal.risk_level, "value") else proposal.risk_level
        ),
        status=str(
            proposal.status.value if hasattr(proposal.status, "value") else proposal.status
        ),
        created_at=proposal.created_at,
    )


def _collection_proposals(
    run_id: uuid.UUID,
    overdue_result: dict[str, Any],
    reminders: dict[int, str],
) -> list[Proposal]:
    proposals: list[Proposal] = []
    for item in list(overdue_result.get("items", []))[:3]:
        customer_id = int(item["customer_id"])
        invoice_ids = [int(item["invoice_id"])]
        amount_paise = int(item["amount_paise"])
        draft = reminders.get(customer_id) or _template_reminder(item)
        risk = RiskLevel.HIGH if int(item["overdue_days"]) >= 30 else RiskLevel.MEDIUM
        proposals.append(
            Proposal(
                id=uuid.uuid4(),
                agent_run_id=run_id,
                kind=ProposalKind.COLLECTION_REMINDER,
                title=f"Collect {amount_paise} paise from {item['customer_name']}",
                summary=(
                    f"Invoice {invoice_ids[0]} is {item['overdue_days']} days overdue; "
                    "a reminder protects near-term cash."
                ),
                payload={
                    "customer_id": customer_id,
                    "invoice_ids": invoice_ids,
                    "amount_paise": amount_paise,
                    "message_draft": draft,
                    "indicative_interest_paise": int(
                        item["indicative_interest_paise"]
                    ),
                },
                evidence={
                    "invoice_ids": invoice_ids,
                    "overdue_days": int(item["overdue_days"]),
                    "amount_paise": amount_paise,
                    "priority_score": float(item["priority_score"]),
                },
                risk_level=risk,
                status=ProposalStatus.PENDING,
                created_at=_now(),
            )
        )
    return proposals


def _purchase_order_proposals(
    run_id: uuid.UUID,
    quote_result: dict[str, Any] | None,
    stockout_result: dict[str, Any] | None,
) -> list[Proposal]:
    proposals: list[Proposal] = []

    if quote_result and quote_result.get("items"):
        for item in quote_result["items"]:
            meets_deadline = bool(item["meets_deadline"])
            proposals.append(
                Proposal(
                    id=uuid.uuid4(),
                    agent_run_id=run_id,
                    kind=ProposalKind.PURCHASE_ORDER,
                    title=f"Reorder {item['product_name']}",
                    summary=(
                        f"{item['reorder_qty']} units from {item['supplier_name']} for "
                        f"{item['total_cost_paise']} paise, arriving in "
                        f"{item['lead_time_days']} days."
                    ),
                    payload={
                        "product_id": int(item["product_id"]),
                        "supplier_id": int(item["supplier_id"]),
                        "qty": int(item["reorder_qty"]),
                        "total_cost_paise": int(item["total_cost_paise"]),
                        "lead_time_days": int(item["lead_time_days"]),
                        "message_draft": (
                            f"Please confirm {item['reorder_qty']} units of "
                            f"{item['product_name']} at {item['unit_price_paise']} paise "
                            f"per unit, delivery in {item['lead_time_days']} days."
                        ),
                    },
                    evidence={
                        "velocity": float(item["velocity"]) if "velocity" in item else None,
                        "days_cover": item.get("days_cover"),
                        "quote_total_paise": int(item["total_cost_paise"]),
                        "savings_paise": int(item["savings_paise"]),
                    },
                    risk_level=RiskLevel.LOW if meets_deadline else RiskLevel.HIGH,
                    status=ProposalStatus.PENDING,
                    created_at=_now(),
                )
            )
        return proposals

    for item in (stockout_result or {}).get("items", []):
        if not item.get("at_risk"):
            continue
        proposals.append(
            Proposal(
                id=uuid.uuid4(),
                agent_run_id=run_id,
                kind=ProposalKind.PURCHASE_ORDER,
                title=f"Reorder {item['name']}",
                summary=(
                    f"{item['reorder_qty']} units needed for {item['reorder_cost_paise']} "
                    f"paise; cover is {item['days_cover']} days."
                ),
                payload={
                    "product_id": int(item["product_id"]),
                    "supplier_id": None,
                    "qty": int(item["reorder_qty"]),
                    "total_cost_paise": int(item["reorder_cost_paise"]),
                    "lead_time_days": None,
                    "message_draft": (
                        f"Please confirm {item['reorder_qty']} units of {item['name']} "
                        "for immediate delivery."
                    ),
                },
                evidence={
                    "velocity": float(item["velocity"]),
                    "days_cover": item.get("days_cover"),
                    "projected_stockout_date": item.get("projected_stockout_date"),
                },
                risk_level=RiskLevel.HIGH,
                status=ProposalStatus.PENDING,
                created_at=_now(),
            )
        )
    return proposals


def _fallback_plan(overdue_result: dict[str, Any]) -> FinalPlan:
    reminders: dict[int, str] = {}
    for item in list(overdue_result.get("items", []))[:3]:
        reminders[int(item["customer_id"])] = _template_reminder(item)
    return FinalPlan(
        summary="Cash is under pressure and overdue collections are the fastest lever.",
        reminder_messages=reminders,
    )


async def run_agent(
    command: str,
    db: Session,
    llm: LLMClient,
    user: str | None,
    resume_run_id: str | None = None,
) -> AsyncIterator[AgentEvent]:
    """Run the agent loop, yielding contract events and checkpointing each step."""
    run: AgentRun | None = None
    if resume_run_id:
        try:
            run_uuid = uuid.UUID(resume_run_id)
        except ValueError:
            run_uuid = None
        if run_uuid is not None:
            run = db.get(AgentRun, run_uuid)

    if run is None:
        run = AgentRun(
            id=uuid.uuid4(),
            command=command,
            created_by=user,
            status=RunStatus.RUNNING,
            steps=[],
        )
        db.add(run)
        db.commit()
    else:
        run.status = RunStatus.RUNNING
        run.error = None
        db.commit()

    stream = _EventStream(str(run.id))
    assert run.id is not None
    saved_steps: list[dict[str, Any]] = list(run.steps or [])
    step_index = len(saved_steps)
    previous_provider: str | None = (
        str(saved_steps[-1].get("provider")) if saved_steps else None
    )
    results_by_tool: dict[str, dict[str, Any]] = {
        str(step.get("tool")): dict(step.get("result", {})) for step in saved_steps
    }
    seen_signatures: set[str] = {
        _decision_signature(str(step.get("tool")), dict(step.get("args", {})))
        for step in saved_steps
    }

    messages: list[Message] = [
        Message(role="user", content=f"Operator command: {run.command}")
    ]
    for step in saved_steps:
        messages.append(
            Message(
                role="assistant",
                content=json.dumps(
                    {
                        "thought": step.get("thought"),
                        "action": "call_tool",
                        "tool_name": step.get("tool"),
                        "tool_args": step.get("args"),
                    },
                    ensure_ascii=False,
                ),
            )
        )
        messages.append(
            Message(
                role="tool",
                content=json.dumps(
                    {"tool": step.get("tool"), "result": step.get("result")},
                    ensure_ascii=False,
                ),
            )
        )

    system_prompt = SYSTEM_PROMPT + json.dumps(tool_schemas(), ensure_ascii=False)
    attempts = 0
    provider_used = previous_provider or "unknown"

    def _fail(message: str) -> RunFailedEvent:
        run.status = RunStatus.FAILED
        run.error = message
        run.finished_at = _now()
        db.commit()
        return stream.emit(RunFailedEvent, error=message)

    try:
        yield stream.emit(RunStartedEvent, command=run.command)

        while step_index < MAX_STEPS and attempts < MAX_LLM_CALLS:
            attempts += 1
            decision: AgentDecision | None = None
            provider = provider_used
            pending_switch: tuple[str, str] | None = None

            for validation_try in range(2):
                try:
                    decision, provider = await llm.complete_json(
                        system=system_prompt,
                        messages=messages,
                        response_model=AgentDecision,
                    )
                except Exception as exc:  # noqa: BLE001 - any provider failure fails the run
                    yield _fail(f"LLM call failed: {exc}")
                    return

                if previous_provider is not None and provider != previous_provider:
                    pending_switch = (previous_provider, provider)
                previous_provider = provider
                provider_used = provider

                _, error = _validate_decision(decision)
                if decision.action == "finish" or error is None:
                    break
                messages.append(
                    Message(role="assistant", content=decision.model_dump_json())
                )
                messages.append(
                    Message(
                        role="user",
                        content=(
                            f"Your tool call was invalid: {error}. "
                            "Reply with a valid tool call or finish."
                        ),
                    )
                )
                if validation_try == 1:
                    yield _fail(f"invalid tool call twice: {error}")
                    return

            if decision is None:
                yield _fail("agent produced no decision")
                return
            if decision.action == "finish":
                if pending_switch is not None:
                    from_provider, to_provider = pending_switch
                    yield stream.emit(
                        ProviderSwitchEvent,
                        step_index=step_index,
                        from_provider=from_provider,
                        to_provider=to_provider,
                        reason="primary unavailable",
                    )
                break

            payload, error = _validate_decision(decision)
            if payload is None or decision.tool_name is None:
                yield _fail(f"invalid tool call: {error}")
                return

            signature = _decision_signature(decision.tool_name, decision.tool_args)
            if signature in seen_signatures:
                messages.append(
                    Message(role="assistant", content=decision.model_dump_json())
                )
                messages.append(
                    Message(
                        role="user",
                        content=(
                            f"You already called {decision.tool_name} with those exact "
                            "arguments. Move on and choose a different tool or finish."
                        ),
                    )
                )
                continue
            seen_signatures.add(signature)

            label = decision.tool_name
            yield stream.emit(
                StepStartedEvent, step_index=step_index, label=label
            )
            if pending_switch is not None:
                from_provider, to_provider = pending_switch
                yield stream.emit(
                    ProviderSwitchEvent,
                    step_index=step_index,
                    from_provider=from_provider,
                    to_provider=to_provider,
                    reason="primary unavailable",
                )
            yield stream.emit(
                ThoughtEvent, step_index=step_index, text=decision.thought
            )
            yield stream.emit(
                ToolCallEvent,
                step_index=step_index,
                tool=decision.tool_name,
                args=decision.tool_args,
            )

            spec = TOOLS[decision.tool_name]
            started = time.perf_counter()
            try:
                tool_output = spec.run(db, payload)
            except Exception as exc:  # noqa: BLE001 - any tool failure fails the run
                yield _fail(f"tool {decision.tool_name} failed: {exc}")
                return
            duration_ms = int((time.perf_counter() - started) * 1000)
            result_json: dict[str, Any] = tool_output.model_dump(mode="json")
            results_by_tool[decision.tool_name] = result_json

            context = _StepContext(
                step_index=step_index,
                thought=decision.thought,
                tool=decision.tool_name,
                args=dict(decision.tool_args),
                result=result_json,
                provider=provider,
                duration_ms=duration_ms,
            )
            run.steps = [
                *list(run.steps or []),
                {
                    "step_index": context.step_index,
                    "thought": context.thought,
                    "tool": context.tool,
                    "args": context.args,
                    "result": context.result,
                    "provider": context.provider,
                    "duration_ms": context.duration_ms,
                },
            ]
            run.provider_used = provider
            db.commit()

            yield stream.emit(
                ToolResultEvent,
                step_index=step_index,
                tool=decision.tool_name,
                result=result_json,
                duration_ms=duration_ms,
            )

            messages.append(
                Message(role="assistant", content=decision.model_dump_json())
            )
            messages.append(
                Message(
                    role="tool",
                    content=json.dumps(
                        {"tool": decision.tool_name, "result": result_json},
                        ensure_ascii=False,
                    ),
                )
            )
            step_index += 1

        # Final plan (LLM-drafted text only); any failure falls back to templates.
        plan: FinalPlan | None = None
        try:
            plan, provider = await llm.complete_json(
                system=FINAL_SYSTEM_PROMPT,
                messages=messages,
                response_model=FinalPlan,
            )
            if provider != provider_used:
                yield stream.emit(
                    ProviderSwitchEvent,
                    step_index=step_index,
                    from_provider=provider_used,
                    to_provider=provider,
                    reason="primary unavailable",
                )
            provider_used = provider
        except Exception:  # noqa: BLE001 - deliberately fall back to templates
            plan = None

        overdue_result = results_by_tool.get("rank_overdue", {})
        if plan is None:
            plan = _fallback_plan(overdue_result)

        proposals = _collection_proposals(
            run.id, overdue_result, plan.reminder_messages
        )
        proposals.extend(
            _purchase_order_proposals(
                run.id,
                results_by_tool.get("quote_suppliers"),
                results_by_tool.get("find_stockouts"),
            )
        )
        for proposal in proposals:
            db.add(proposal)

        summary = plan.summary or "Agent finished without a summary."
        if not proposals:
            summary = f"{summary} No actions were required."

        run.status = RunStatus.COMPLETED
        run.provider_used = provider_used
        run.finished_at = _now()
        db.commit()

        proposal_ids = [str(proposal.id) for proposal in proposals]
        for proposal in proposals:
            yield stream.emit(
                ProposalCreatedEvent, proposal=proposal_to_out(proposal)
            )
        yield stream.emit(
            RunCompletedEvent, summary=summary, proposal_ids=proposal_ids
        )

    except Exception as exc:  # noqa: BLE001 - convert any run failure into an event
        yield _fail(str(exc))
