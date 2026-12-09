"""Public API contract models (Pydantic v2).

Money is always integer paise. Every money field name ends in ``_paise``.
Dates are ISO-8601 date/datetime values and serialise to ISO strings.
"""

from __future__ import annotations

from datetime import date, datetime
from typing import Any, Literal

from pydantic import BaseModel, ConfigDict


class ContractModel(BaseModel):
    """Base for every contract model: no unknown keys, strict-ish."""

    model_config = ConfigDict(extra="forbid")


ProposalKind = Literal["collection_reminder", "purchase_order"]
RiskLevel = Literal["low", "medium", "high"]
ProposalStatus = Literal["pending", "approved", "rejected", "executed"]
Scenario = Literal["likely", "worst"]


class ProposalOut(ContractModel):
    """An action the agent proposes; a human approves or rejects it."""

    id: str
    run_id: str
    kind: ProposalKind
    title: str
    summary: str
    payload: dict[str, Any]
    evidence: dict[str, Any]
    risk_level: RiskLevel
    status: ProposalStatus
    created_at: datetime


class ForecastWeekOut(ContractModel):
    """One week of the cash forecast."""

    week_number: int
    inflow_paise: int
    outflow_paise: int
    closing_balance_paise: int


class ForecastOut(ContractModel):
    """Cash forecast response."""

    scenario: Scenario
    weeks: list[ForecastWeekOut]
    first_negative_week: int | None
    min_balance_paise: int
    min_balance_week: int
    beyond_horizon_inflow_paise: int
    assumptions: list[str] = []


class StockoutItemOut(ContractModel):
    """One product stockout projection."""

    product_id: int
    sku: str
    name: str
    on_hand: int
    velocity: float
    days_cover: float | None
    projected_stockout_date: date | None
    at_risk: bool
    reorder_qty: int
    reorder_cost_paise: int


class OverdueItemOut(ContractModel):
    """One overdue invoice ranked by collection priority."""

    invoice_id: int
    customer_id: int
    customer_name: str
    amount_paise: int
    overdue_days: int
    pay_probability: float
    priority_score: float
    indicative_interest_paise: int


class AgentRunRequest(ContractModel):
    """Start (or resume) an agent run."""

    command: str
    resume_run_id: str | None = None


class DecideRequest(ContractModel):
    """Approve or reject a proposal."""

    decision: Literal["approve", "reject"]


class ErrorOut(ContractModel):
    """Standard error envelope."""

    detail: str
