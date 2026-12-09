"""Pure cash-protection maths for OpsPilot.

No database, no I/O, no clock reads: ``today`` is always a parameter. Every
input and output is a frozen Pydantic v2 model. All money is integer paise;
floats appear only for ratios (velocity, probability, score).

Interest figures are labelled **indicative** and use integer arithmetic only.
"""

from __future__ import annotations

import math
import statistics
from datetime import date, timedelta
from typing import Literal

from pydantic import BaseModel, ConfigDict

DEFAULT_MEAN_DELAY_DAYS: int = 14
DEFAULT_SD_DAYS: float = 7.0
DAYS_PER_WEEK: int = 7


class EngineModel(BaseModel):
    """Frozen, closed model used by the pure engine."""

    model_config = ConfigDict(frozen=True, extra="forbid")


class InvoiceIn(EngineModel):
    """An invoice snapshot for the engine."""

    id: int
    customer_id: int
    amount_paise: int
    due_date: date
    paid_date: date | None = None


class BillIn(EngineModel):
    """A payable snapshot for the engine."""

    id: int
    amount_paise: int
    due_date: date
    paid_date: date | None = None
    is_recurring: bool = False
    recurrence_days: int | None = None


class ProductIn(EngineModel):
    """A product snapshot for the engine."""

    id: int
    sku: str
    name: str
    on_hand: int
    on_order: int
    lead_time_days: int
    safety_days: int
    cover_target_days: int
    unit_cost_paise: int
    unit_price_paise: int


class SaleIn(EngineModel):
    """One day of sales for a product."""

    sale_date: date
    quantity: int


class CustomerIn(EngineModel):
    """Minimal customer identity for reporting."""

    id: int
    name: str


class ForecastWeek(EngineModel):
    """One forecast week (1-based)."""

    week_number: int
    inflow_paise: int
    outflow_paise: int
    closing_balance_paise: int


class ForecastResult(EngineModel):
    """Cash forecast over a weekly horizon."""

    scenario: Literal["likely", "worst"]
    weeks: list[ForecastWeek]
    first_negative_week: int | None
    min_balance_paise: int
    min_balance_week: int
    beyond_horizon_inflow_paise: int


class StockoutItem(EngineModel):
    """Stockout projection for one product."""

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


class OverdueItem(EngineModel):
    """Overdue invoice ranked for collection."""

    invoice_id: int
    customer_id: int
    customer_name: str
    amount_paise: int
    overdue_days: int
    pay_probability: float
    priority_score: float
    indicative_interest_paise: int


def _delay_stats(invoices: list[InvoiceIn]) -> dict[int, tuple[float, float]]:
    """Return (mean, population SD) of paid delay days per customer."""
    history: dict[int, list[int]] = {}
    for invoice in invoices:
        if invoice.paid_date is not None:
            delay = (invoice.paid_date - invoice.due_date).days
            history.setdefault(invoice.customer_id, []).append(delay)

    stats: dict[int, tuple[float, float]] = {}
    for customer_id, delays in history.items():
        if len(delays) >= 2:
            stats[customer_id] = (
                statistics.fmean(delays),
                statistics.pstdev(delays),
            )
        else:
            stats[customer_id] = (float(DEFAULT_MEAN_DELAY_DAYS), DEFAULT_SD_DAYS)
    return stats


def _ceil_days(value: float) -> int:
    """Ceil a day count while stripping binary float noise."""
    return math.ceil(round(value, 9))


def forecast_cash(
    opening_balance_paise: int,
    invoices: list[InvoiceIn],
    bills: list[BillIn],
    today: date,
    scenario: Literal["likely", "worst"],
    horizon_weeks: int = 13,
    assume_collected_invoice_ids: frozenset[int] = frozenset(),
    extra_bills: list[BillIn] | None = None,
) -> ForecastResult:
    """Forecast weekly cash over ``horizon_weeks`` weeks.

    Collections are placed on ``due_date + ceil(mean delay)`` for ``likely`` and
    ``due_date + ceil(mean + sd)`` for ``worst``, never earlier than today.
    Invoices listed in ``assume_collected_invoice_ids`` are collected in week 1.
    Recurring bills are templates repeated every ``recurrence_days``.
    """
    if horizon_weeks < 1:
        raise ValueError("horizon_weeks must be >= 1")

    horizon_days = DAYS_PER_WEEK * horizon_weeks
    stats = _delay_stats(invoices)

    inflows = [0] * horizon_weeks
    outflows = [0] * horizon_weeks
    beyond_horizon_inflow_paise = 0

    for invoice in invoices:
        if invoice.paid_date is not None:
            continue

        if invoice.id in assume_collected_invoice_ids:
            inflows[0] += invoice.amount_paise
            continue

        mean, sd = stats.get(
            invoice.customer_id, (float(DEFAULT_MEAN_DELAY_DAYS), DEFAULT_SD_DAYS)
        )
        offset = _ceil_days(mean) if scenario == "likely" else _ceil_days(mean + sd)
        expected_date = invoice.due_date + timedelta(days=offset)
        expected_date = max(expected_date, today)
        delta_days = (expected_date - today).days

        if delta_days >= horizon_days:
            beyond_horizon_inflow_paise += invoice.amount_paise
        else:
            inflows[delta_days // DAYS_PER_WEEK] += invoice.amount_paise

    ordinary_bills: list[BillIn] = [bill for bill in bills if not bill.is_recurring]
    if extra_bills:
        ordinary_bills.extend(extra_bills)
    for bill in ordinary_bills:
        if bill.paid_date is not None:
            continue
        delta_days = (bill.due_date - today).days
        delta_days = max(delta_days, 0)
        if delta_days < horizon_days:
            outflows[delta_days // DAYS_PER_WEEK] += bill.amount_paise

    for bill in bills:
        if not bill.is_recurring:
            continue
        recurrence = bill.recurrence_days
        if recurrence is None or recurrence <= 0:
            # A recurring bill with no cadence behaves like a single bill.
            if bill.paid_date is None:
                delta_days = max(0, (bill.due_date - today).days)
                if delta_days < horizon_days:
                    outflows[delta_days // DAYS_PER_WEEK] += bill.amount_paise
            continue

        occurrence = bill.due_date
        while occurrence < today:
            occurrence += timedelta(days=recurrence)
        while (occurrence - today).days < horizon_days:
            outflows[(occurrence - today).days // DAYS_PER_WEEK] += bill.amount_paise
            occurrence += timedelta(days=recurrence)

    weeks: list[ForecastWeek] = []
    balance = opening_balance_paise
    first_negative_week: int | None = None
    min_balance_paise = balance
    min_balance_week = 1

    for index in range(horizon_weeks):
        week_number = index + 1
        balance += inflows[index] - outflows[index]
        weeks.append(
            ForecastWeek(
                week_number=week_number,
                inflow_paise=inflows[index],
                outflow_paise=outflows[index],
                closing_balance_paise=balance,
            )
        )
        if balance < 0 and first_negative_week is None:
            first_negative_week = week_number
        if balance < min_balance_paise:
            min_balance_paise = balance
            min_balance_week = week_number

    return ForecastResult(
        scenario=scenario,
        weeks=weeks,
        first_negative_week=first_negative_week,
        min_balance_paise=min_balance_paise,
        min_balance_week=min_balance_week,
        beyond_horizon_inflow_paise=beyond_horizon_inflow_paise,
    )


def find_stockouts(
    products: list[ProductIn],
    sales: dict[int, list[SaleIn]],
    today: date,
    window_days: int = 28,
    alpha: float = 0.2,
) -> list[StockoutItem]:
    """Project stockouts using an EWMA of daily sales over ``window_days``.

    The window is ``[today - window_days, today - 1]``; missing days count as
    zero. ``velocity`` is units per day. Results are sorted by ``days_cover``
    ascending, with unknown cover last.
    """
    if window_days < 1:
        raise ValueError("window_days must be >= 1")
    if not 0.0 < alpha <= 1.0:
        raise ValueError("alpha must be in (0, 1]")

    window_start = today - timedelta(days=window_days)
    window_dates = [window_start + timedelta(days=offset) for offset in range(window_days)]

    items: list[StockoutItem] = []
    for product in products:
        daily: dict[date, int] = {}
        for sale in sales.get(product.id, []):
            if window_start <= sale.sale_date <= today - timedelta(days=1):
                daily[sale.sale_date] = daily.get(sale.sale_date, 0) + sale.quantity

        series = [daily.get(day, 0) for day in window_dates]
        if series:
            ewma = float(series[0])
            for value in series[1:]:
                ewma = alpha * float(value) + (1.0 - alpha) * ewma
        else:
            ewma = 0.0

        velocity = ewma
        days_cover: float | None = None
        projected: date | None = None
        if velocity != 0.0:
            # Strip binary float noise so cover does not read as 4.999999...,
            # which would shift floor() and quote-deadline comparisons by a day.
            days_cover = round(product.on_hand / velocity, 9)
            projected = today + timedelta(days=math.floor(days_cover))

        at_risk = (
            velocity > 0.0
            and days_cover is not None
            and days_cover < product.lead_time_days + product.safety_days
        )

        raw_reorder = velocity * (product.lead_time_days + product.cover_target_days)
        reorder_qty = max(
            0,
            math.ceil(round(raw_reorder - product.on_hand - product.on_order, 9)),
        )

        items.append(
            StockoutItem(
                product_id=product.id,
                sku=product.sku,
                name=product.name,
                on_hand=product.on_hand,
                velocity=velocity,
                days_cover=days_cover,
                projected_stockout_date=projected,
                at_risk=at_risk,
                reorder_qty=reorder_qty,
                reorder_cost_paise=reorder_qty * product.unit_cost_paise,
            )
        )

    items.sort(key=lambda item: (1, 0.0) if item.days_cover is None else (0, item.days_cover))
    return items


def rank_overdue(
    invoices: list[InvoiceIn],
    customers: list[CustomerIn],
    today: date,
    interest_rate_bps: int = 0,
) -> list[OverdueItem]:
    """Rank overdue invoices by expected collection value.

    ``pay_probability`` is the share of a customer's paid invoices settled
    within 30 days of due date (0.5 when there is no history).
    ``priority_score = amount_paise * overdue_days * (1 - pay_probability)``.
    ``indicative_interest_paise`` is a simple integer estimate, not a demand.
    """
    paid_delays: dict[int, list[int]] = {}
    for invoice in invoices:
        if invoice.paid_date is not None:
            paid_delays.setdefault(invoice.customer_id, []).append(
                (invoice.paid_date - invoice.due_date).days
            )

    names = {customer.id: customer.name for customer in customers}
    items: list[OverdueItem] = []

    for invoice in invoices:
        if invoice.paid_date is not None or invoice.due_date >= today:
            continue

        overdue_days = (today - invoice.due_date).days
        delays = paid_delays.get(invoice.customer_id, [])
        if delays:
            pay_probability = sum(1 for delay in delays if delay <= 30) / len(delays)
        else:
            pay_probability = 0.5

        priority_score = invoice.amount_paise * overdue_days * (1.0 - pay_probability)
        interest = (
            invoice.amount_paise * interest_rate_bps * overdue_days // (10_000 * 365)
        )

        items.append(
            OverdueItem(
                invoice_id=invoice.id,
                customer_id=invoice.customer_id,
                customer_name=names.get(invoice.customer_id, f"Customer {invoice.customer_id}"),
                amount_paise=invoice.amount_paise,
                overdue_days=overdue_days,
                pay_probability=pay_probability,
                priority_score=float(priority_score),
                indicative_interest_paise=interest,
            )
        )

    items.sort(key=lambda item: item.priority_score, reverse=True)
    return items
