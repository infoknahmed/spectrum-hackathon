"""Thin FastAPI routes for the OpsPilot API.

Auth reuses the skeleton's ``get_current_user`` dependency. Route handlers only
validate, delegate and serialise.
"""

from __future__ import annotations

import json
import os
import uuid
from collections.abc import AsyncIterator
from datetime import UTC, datetime, timedelta
from typing import Annotated, Literal

from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.responses import StreamingResponse
from sqlalchemy import select
from sqlalchemy.orm import Session

from ..auth.deps import get_current_user
from ..auth.rbac import require_role
from ..contract.api import (
    AgentRunRequest,
    DecideRequest,
    ForecastOut,
    ForecastWeekOut,
    ProposalOut,
)
from ..contract.events import AgentEvent
from ..engine import BillIn, forecast_cash
from ..models import Proposal, ProposalKind, ProposalStatus, get_db
from ..tools.data import latest_opening_balance, load_bills, load_invoices
from ..tools.data import today as today_default
from .agent_orchestrator import proposal_to_out, run_agent
from .llm import FailoverLLMClient, set_kill_primary

router = APIRouter(prefix="/api", tags=["opspilot"])

DbSession = Annotated[Session, Depends(get_db)]
CurrentUser = Annotated[dict, Depends(get_current_user)]


def _sse_frame(event: AgentEvent) -> str:
    """Serialise one event as an SSE frame."""
    payload = event.model_dump(mode="json")
    return f"event: {event.type}\ndata: {json.dumps(payload, ensure_ascii=False)}\n\n"


def _current_user_sub(user: dict) -> str | None:
    subject = user.get("sub")
    return None if subject is None else str(subject)


@router.post("/agent/run")
async def start_agent_run(
    request: AgentRunRequest,
    db: DbSession,
    user: CurrentUser,
) -> StreamingResponse:
    """Stream an agent run as Server-Sent Events."""
    llm = FailoverLLMClient()
    created_by = _current_user_sub(user)
    command = request.command
    resume_run_id = request.resume_run_id

    async def event_stream() -> AsyncIterator[str]:
        async for event in run_agent(command, db, llm, created_by, resume_run_id):
            yield _sse_frame(event)

    return StreamingResponse(
        event_stream(),
        media_type="text/event-stream",
        headers={
            "Cache-Control": "no-cache",
            "X-Accel-Buffering": "no",
        },
    )


def build_forecast(
    db: Session,
    scenario: Literal["likely", "worst"],
    whatif: Literal["none", "approved"],
) -> ForecastOut:
    """Build the cash forecast, optionally applying approved proposals."""
    today = today_default()
    assume_ids: set[int] = set()
    extra_bills: list[BillIn] = []
    assumptions: list[str] = [
        "Collections follow each customer's historical payment delay.",
        "Recurring bills repeat on their configured cadence.",
    ]

    if whatif == "approved":
        approved = db.scalars(
            select(Proposal).where(
                Proposal.status.in_([ProposalStatus.APPROVED, ProposalStatus.EXECUTED])
            )
        ).all()
        reminders = 0
        orders = 0
        for proposal in approved:
            payload = proposal.payload or {}
            if proposal.kind == ProposalKind.COLLECTION_REMINDER:
                for invoice_id in payload.get("invoice_ids", []):
                    assume_ids.add(int(invoice_id))
                reminders += 1
            elif proposal.kind == ProposalKind.PURCHASE_ORDER:
                lead = payload.get("lead_time_days")
                due = today + timedelta(days=int(lead)) if lead is not None else today
                amount = int(payload.get("total_cost_paise", 0))
                extra_bills.append(
                    BillIn(
                        id=900_000 + orders,
                        amount_paise=amount,
                        due_date=due,
                        paid_date=None,
                        is_recurring=False,
                        recurrence_days=None,
                    )
                )
                orders += 1
        if reminders:
            assumptions.append(
                f"Assumes {reminders} approved collection reminder(s) are collected in week 1."
            )
        if orders:
            assumptions.append(
                f"Assumes {orders} approved purchase order(s) are paid on their lead-time due date."
            )

    result = forecast_cash(
        opening_balance_paise=latest_opening_balance(db),
        invoices=load_invoices(db),
        bills=load_bills(db),
        today=today,
        scenario=scenario,
        assume_collected_invoice_ids=frozenset(assume_ids),
        extra_bills=extra_bills,
    )
    return ForecastOut(
        scenario=result.scenario,
        weeks=[
            ForecastWeekOut(
                week_number=week.week_number,
                inflow_paise=week.inflow_paise,
                outflow_paise=week.outflow_paise,
                closing_balance_paise=week.closing_balance_paise,
            )
            for week in result.weeks
        ],
        first_negative_week=result.first_negative_week,
        min_balance_paise=result.min_balance_paise,
        min_balance_week=result.min_balance_week,
        beyond_horizon_inflow_paise=result.beyond_horizon_inflow_paise,
        assumptions=assumptions,
    )


@router.get("/cash/forecast", response_model=ForecastOut)
def cash_forecast(
    db: DbSession,
    user: CurrentUser,
    scenario: Literal["likely", "worst"] = "likely",
    whatif: Literal["none", "approved"] = "none",
) -> ForecastOut:
    """Return the weekly cash forecast."""
    return build_forecast(db, scenario, whatif)


@router.get("/proposals", response_model=list[ProposalOut])
def list_proposals(
    db: DbSession,
    user: CurrentUser,
) -> list[ProposalOut]:
    """List proposals, newest first."""
    rows = db.scalars(select(Proposal).order_by(Proposal.created_at.desc())).all()
    return [proposal_to_out(row) for row in rows]


@router.post("/proposals/{proposal_id}/decide", response_model=ProposalOut)
def decide_proposal(
    proposal_id: str,
    request: DecideRequest,
    db: DbSession,
    user: Annotated[dict, Depends(require_role("owner"))],
) -> ProposalOut:
    """Approve (simulated execution) or reject a proposal.

    Owner-only: ``require_role("owner")`` rejects ``staff`` and ``accountant``
    tokens with 403 before the proposal id is even parsed.
    """
    try:
        parsed_id = uuid.UUID(proposal_id)
    except ValueError as exc:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST, detail="invalid proposal id"
        ) from exc

    proposal = db.get(Proposal, parsed_id)
    if proposal is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="proposal not found"
        )

    proposal.decided_by = _current_user_sub(user)
    proposal.decided_at = datetime.now(UTC)

    if request.decision == "approve":
        payload = dict(proposal.payload or {})
        payload["execution"] = {
            "simulated": True,
            "at": datetime.now(UTC).isoformat(),
        }
        proposal.payload = payload
        proposal.status = ProposalStatus.EXECUTED
    else:
        proposal.status = ProposalStatus.REJECTED

    db.commit()
    return proposal_to_out(proposal)


@router.post("/debug/kill-provider")
def kill_provider(
    user: CurrentUser,
) -> dict[str, object]:
    """Demo-only: force the primary LLM provider to fail."""
    # TODO(L3): restrict this demo switch to owner/admin roles.
    if os.getenv("OPSPILOT_DEMO_KILL", "0") != "1":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="demo kill switch is disabled",
        )
    set_kill_primary(True)
    return {"killed": True, "primary": "gemini"}
