"""Agent tool registry.

Every tool takes a DB session plus a validated Pydantic input and returns a
Pydantic output built **only** from engine results. The LLM never computes
money; it only picks a tool and drafts text.
"""

from __future__ import annotations

from collections.abc import Callable
from dataclasses import dataclass
from datetime import date
from typing import Any, Literal

from pydantic import BaseModel, ConfigDict, Field
from sqlalchemy import select
from sqlalchemy.orm import Session

from ..contract.api import (
    ForecastOut,
    OverdueItemOut,
    StockoutItemOut,
)
from ..engine import find_stockouts, forecast_cash, rank_overdue
from ..models import SupplierQuote
from .data import (
    latest_opening_balance,
    load_bills,
    load_customers,
    load_invoices,
    load_products,
    load_sales,
)
from .data import (
    today as today_default,
)


class ToolInput(BaseModel):
    """Closed base for tool inputs."""

    model_config = ConfigDict(extra="forbid")


class ForecastToolInput(ToolInput):
    """Input for the cash forecast tool."""

    scenario: Literal["likely", "worst"] = "likely"
    opening_balance_paise: int | None = None


class ForecastToolOut(ForecastOut):
    """Forecast plus the opening balance used."""

    opening_balance_paise: int


class StockoutsToolInput(ToolInput):
    """Input for the stockout tool."""

    window_days: int = Field(default=28, ge=1, le=365)


class StockoutsToolOut(BaseModel):
    """Stockout projections plus a convenience count."""

    model_config = ConfigDict(extra="forbid")

    items: list[StockoutItemOut]
    at_risk_count: int


class OverdueToolInput(ToolInput):
    """Input for the overdue-ranking tool."""

    limit: int = Field(default=10, ge=1, le=100)
    interest_rate_bps: int = Field(default=0, ge=0)


class OverdueToolOut(BaseModel):
    """Ranked overdue invoices and their total value."""

    model_config = ConfigDict(extra="forbid")

    items: list[OverdueItemOut]
    total_overdue_paise: int
    interest_rate_bps: int


class QuoteSuppliersToolInput(ToolInput):
    """Input for the supplier-quote tool."""

    product_ids: list[int]


class QuoteItemOut(BaseModel):
    """The recommended quote for one product."""

    model_config = ConfigDict(extra="forbid")

    product_id: int
    product_name: str
    reorder_qty: int
    days_cover: float | None
    supplier_id: int
    supplier_name: str
    unit_price_paise: int
    lead_time_days: int
    total_cost_paise: int
    meets_deadline: bool
    savings_paise: int
    recommended: bool = True


class QuoteSuppliersToolOut(BaseModel):
    """Recommended quotes plus notes for skipped products."""

    model_config = ConfigDict(extra="forbid")

    items: list[QuoteItemOut]
    notes: list[str]
    total_cost_paise: int


@dataclass(frozen=True)
class ToolSpec:
    """A tool the agent may call."""

    name: str
    description: str
    input_model: type[ToolInput]
    run: Callable[[Session, Any], BaseModel]


def _as_contract_stockout(item: Any) -> StockoutItemOut:
    return StockoutItemOut(
        product_id=item.product_id,
        sku=item.sku,
        name=item.name,
        on_hand=item.on_hand,
        velocity=item.velocity,
        days_cover=item.days_cover,
        projected_stockout_date=item.projected_stockout_date,
        at_risk=item.at_risk,
        reorder_qty=item.reorder_qty,
        reorder_cost_paise=item.reorder_cost_paise,
    )


def run_forecast_cash(db: Session, payload: ForecastToolInput) -> ForecastToolOut:
    """Run ``forecast_cash`` on live DB data."""
    opening = (
        payload.opening_balance_paise
        if payload.opening_balance_paise is not None
        else latest_opening_balance(db)
    )
    result = forecast_cash(
        opening_balance_paise=opening,
        invoices=load_invoices(db),
        bills=load_bills(db),
        today=today_default(),
        scenario=payload.scenario,
    )
    assumptions = [
        "Collections follow each customer's historical payment delay; 14 days is used when history is thin.",
        "Recurring bills repeat every recurrence_days from their due date.",
        "The horizon is 13 weeks; inflows after it are reported separately.",
    ]
    if payload.opening_balance_paise is None:
        assumptions.append("Opening balance is the latest cash snapshot.")
    return ForecastToolOut(
        **result.model_dump(),
        opening_balance_paise=opening,
        assumptions=assumptions,
    )


def run_find_stockouts(db: Session, payload: StockoutsToolInput) -> StockoutsToolOut:
    """Run ``find_stockouts`` on live DB data."""
    items = find_stockouts(
        products=load_products(db),
        sales=load_sales(db),
        today=today_default(),
        window_days=payload.window_days,
    )
    contracted = [_as_contract_stockout(item) for item in items]
    return StockoutsToolOut(
        items=contracted,
        at_risk_count=sum(1 for item in contracted if item.at_risk),
    )


def run_rank_overdue(db: Session, payload: OverdueToolInput) -> OverdueToolOut:
    """Run ``rank_overdue`` on live DB data and apply the display limit."""
    items = rank_overdue(
        invoices=load_invoices(db),
        customers=load_customers(db),
        today=today_default(),
        interest_rate_bps=payload.interest_rate_bps,
    )
    total = sum(item.amount_paise for item in items)
    limited = [
        OverdueItemOut(
            invoice_id=item.invoice_id,
            customer_id=item.customer_id,
            customer_name=item.customer_name,
            amount_paise=item.amount_paise,
            overdue_days=item.overdue_days,
            pay_probability=item.pay_probability,
            priority_score=item.priority_score,
            indicative_interest_paise=item.indicative_interest_paise,
        )
        for item in items[: payload.limit]
    ]
    return OverdueToolOut(
        items=limited,
        total_overdue_paise=total,
        interest_rate_bps=payload.interest_rate_bps,
    )


def run_quote_suppliers(
    db: Session, payload: QuoteSuppliersToolInput
) -> QuoteSuppliersToolOut:
    """Recommend the cheapest on-time supplier quote for each product.

    ``reorder_qty`` comes from the engine's stockout projection; no maths is
    re-implemented here.
    """
    products = load_products(db)
    stockouts = {
        item.product_id: item
        for item in find_stockouts(products, load_sales(db), today_default())
    }

    notes: list[str] = []
    items: list[QuoteItemOut] = []

    for product_id in payload.product_ids:
        product = next((entry for entry in products if entry.id == product_id), None)
        if product is None:
            notes.append(f"Product {product_id} not found.")
            continue

        stockout = stockouts.get(product_id)
        if stockout is None or stockout.reorder_qty <= 0:
            notes.append(f"Product {product_id} needs no reorder; skipped.")
            continue

        quotes = db.scalars(
            select(SupplierQuote).where(SupplierQuote.product_id == product_id)
        ).all()
        if not quotes:
            notes.append(f"No supplier quotes for product {product_id}; skipped.")
            continue

        evaluated: list[tuple[Any, int, bool]] = []
        for quote in quotes:
            qty = max(stockout.reorder_qty, quote.min_qty)
            total = quote.unit_price_paise * qty
            meets = (
                stockout.days_cover is not None
                and quote.lead_time_days <= stockout.days_cover
            )
            evaluated.append((quote, total, meets))

        qualifying = [entry for entry in evaluated if entry[2]]
        if qualifying:
            considered = qualifying
            meets_deadline = True
        else:
            considered = evaluated
            meets_deadline = False

        quote, total, _ = min(considered, key=lambda entry: entry[1])
        savings = max(entry[1] for entry in considered) - total

        items.append(
            QuoteItemOut(
                product_id=product.id,
                product_name=product.name,
                reorder_qty=stockout.reorder_qty,
                days_cover=stockout.days_cover,
                supplier_id=quote.supplier_id,
                supplier_name=quote.supplier.name,
                unit_price_paise=quote.unit_price_paise,
                lead_time_days=quote.lead_time_days,
                total_cost_paise=total,
                meets_deadline=meets_deadline,
                savings_paise=savings,
            )
        )

    return QuoteSuppliersToolOut(
        items=items,
        notes=notes,
        total_cost_paise=sum(item.total_cost_paise for item in items),
    )


TOOLS: dict[str, ToolSpec] = {
    "forecast_cash": ToolSpec(
        name="forecast_cash",
        description=(
            "Forecast weekly cash for the next 13 weeks under the likely or worst "
            "collection scenario. Returns integer paise."
        ),
        input_model=ForecastToolInput,
        run=run_forecast_cash,
    ),
    "find_stockouts": ToolSpec(
        name="find_stockouts",
        description=(
            "Project which products will run out before replenishment arrives, "
            "with velocity, days of cover and reorder quantity."
        ),
        input_model=StockoutsToolInput,
        run=run_find_stockouts,
    ),
    "rank_overdue": ToolSpec(
        name="rank_overdue",
        description=(
            "Rank overdue invoices for collection by amount, lateness and the "
            "customer's payment history."
        ),
        input_model=OverdueToolInput,
        run=run_rank_overdue,
    ),
    "quote_suppliers": ToolSpec(
        name="quote_suppliers",
        description=(
            "Compare supplier quotes for products that need reordering and "
            "recommend the cheapest quote that arrives before the stockout."
        ),
        input_model=QuoteSuppliersToolInput,
        run=run_quote_suppliers,
    ),
}


def tool_schemas() -> dict[str, dict[str, Any]]:
    """Return JSON schemas for every tool, keyed by tool name."""
    return {
        name: {
            "description": spec.description,
            "parameters": spec.input_model.model_json_schema(),
        }
        for name, spec in TOOLS.items()
    }


def get_today() -> date:
    """Expose the tool clock for tests and routes."""
    return today_default()
