"""Pure engine tests. Fixed ``today``; no DB, no I/O."""

from __future__ import annotations

from datetime import date, timedelta

import pytest

from backend.app.engine.cash_engine import (
    BillIn,
    CustomerIn,
    InvoiceIn,
    ProductIn,
    SaleIn,
    find_stockouts,
    forecast_cash,
    rank_overdue,
)

TODAY = date(2026, 12, 9)


def d(offset: int) -> date:
    """Date at ``offset`` days from TODAY."""
    return TODAY + timedelta(days=offset)


def inv(
    invoice_id: int,
    customer_id: int,
    amount_paise: int,
    due_offset: int,
    paid_offset: int | None = None,
) -> InvoiceIn:
    return InvoiceIn(
        id=invoice_id,
        customer_id=customer_id,
        amount_paise=amount_paise,
        due_date=d(due_offset),
        paid_date=None if paid_offset is None else d(paid_offset),
    )


def bill(
    bill_id: int,
    amount_paise: int,
    due_offset: int,
    *,
    recurring: bool = False,
    recurrence_days: int | None = None,
    paid_offset: int | None = None,
) -> BillIn:
    return BillIn(
        id=bill_id,
        amount_paise=amount_paise,
        due_date=d(due_offset),
        paid_date=None if paid_offset is None else d(paid_offset),
        is_recurring=recurring,
        recurrence_days=recurrence_days,
    )


def product(
    product_id: int,
    *,
    on_hand: int = 100,
    lead_time_days: int = 5,
    safety_days: int = 2,
    cover_target_days: int = 14,
    unit_cost_paise: int = 10_000,
) -> ProductIn:
    return ProductIn(
        id=product_id,
        sku=f"SKU-{product_id}",
        name=f"Product {product_id}",
        on_hand=on_hand,
        on_order=0,
        lead_time_days=lead_time_days,
        safety_days=safety_days,
        cover_target_days=cover_target_days,
        unit_cost_paise=unit_cost_paise,
        unit_price_paise=unit_cost_paise * 2,
    )


def sales_series(product_id: int, values: list[int]) -> list[SaleIn]:
    """Sales over the last ``len(values)`` window days, ending at today-1."""
    count = len(values)
    return [
        SaleIn(sale_date=TODAY - timedelta(days=count - index), quantity=value)
        for index, value in enumerate(values)
    ]


def test_no_invoices_or_bills_keeps_opening_balance() -> None:
    result = forecast_cash(1_000_000, [], [], TODAY, "likely")
    assert len(result.weeks) == 13
    assert all(week.closing_balance_paise == 1_000_000 for week in result.weeks)
    assert all(week.inflow_paise == 0 for week in result.weeks)
    assert result.first_negative_week is None


def test_invoice_with_stable_delay_lands_in_week_two() -> None:
    invoices = [
        inv(1, 1, 200_000, -40, -35),
        inv(2, 1, 200_000, -30, -25),
        inv(99, 1, 1_000_000, 3),
    ]
    likely = forecast_cash(0, invoices, [], TODAY, "likely")
    worst = forecast_cash(0, invoices, [], TODAY, "worst")
    assert likely.weeks[1].inflow_paise == 1_000_000
    assert worst.weeks[1].inflow_paise == 1_000_000


def test_delay_spread_splits_likely_and_worst() -> None:
    invoices = [
        inv(1, 1, 100_000, -40, -40),  # delay 0
        inv(2, 1, 100_000, -30, -20),  # delay 10
        inv(99, 1, 1_000_000, 0),
    ]
    likely = forecast_cash(0, invoices, [], TODAY, "likely")
    worst = forecast_cash(0, invoices, [], TODAY, "worst")
    assert likely.weeks[0].inflow_paise == 1_000_000
    assert worst.weeks[1].inflow_paise == 1_000_000


def test_customer_without_history_uses_defaults() -> None:
    invoices = [inv(99, 7, 500_000, 0)]
    likely = forecast_cash(0, invoices, [], TODAY, "likely")
    worst = forecast_cash(0, invoices, [], TODAY, "worst")
    assert likely.weeks[2].inflow_paise == 500_000  # 14 days -> week 3
    assert worst.weeks[3].inflow_paise == 500_000  # 21 days -> week 4


def test_overdue_invoice_clamps_to_week_one() -> None:
    invoices = [
        inv(1, 3, 100_000, -50, -45),
        inv(2, 3, 100_000, -40, -35),
        inv(99, 3, 750_000, -30),
    ]
    result = forecast_cash(0, invoices, [], TODAY, "likely")
    assert result.weeks[0].inflow_paise == 750_000


def test_bill_in_week_three_makes_balance_negative() -> None:
    result = forecast_cash(100_000, [], [bill(1, 500_000, 15)], TODAY, "likely")
    assert result.weeks[0].closing_balance_paise == 100_000
    assert result.weeks[1].closing_balance_paise == 100_000
    assert result.weeks[2].closing_balance_paise == -400_000
    assert result.first_negative_week == 3
    assert result.min_balance_week == 3
    assert result.min_balance_paise == -400_000


def test_past_bill_lands_week_one_and_far_invoice_is_beyond_horizon() -> None:
    result = forecast_cash(
        0,
        [inv(99, 1, 900_000, 200)],
        [bill(1, 300_000, -10)],
        TODAY,
        "likely",
    )
    assert result.weeks[0].outflow_paise == 300_000
    assert result.beyond_horizon_inflow_paise == 900_000
    assert all(week.inflow_paise == 0 for week in result.weeks)


def test_recurring_bills_repeat_and_ignore_past_occurrences() -> None:
    rent = bill(1, 100_000, 0, recurring=True, recurrence_days=7)
    result = forecast_cash(10_000_000, [], [rent], TODAY, "likely")
    assert all(week.outflow_paise == 100_000 for week in result.weeks)

    past = bill(2, 50_000, -10, recurring=True, recurrence_days=7)
    past_result = forecast_cash(10_000_000, [], [past], TODAY, "likely")
    total_outflow = sum(week.outflow_paise for week in past_result.weeks)
    assert total_outflow == 13 * 50_000  # occurrences at +4, +11, ... only


def test_assumptions_move_inflow_and_extra_bill_adds_outflow() -> None:
    invoices = [inv(1, 5, 400_000, -80, -60), inv(2, 5, 400_000, -70, -50)]
    unpaid = [inv(99, 5, 1_000_000, 0)]  # mean 20 -> week 3
    base = forecast_cash(0, invoices + unpaid, [], TODAY, "likely")
    assert base.weeks[2].inflow_paise == 1_000_000

    assumed = forecast_cash(
        0,
        invoices + unpaid,
        [],
        TODAY,
        "likely",
        assume_collected_invoice_ids=frozenset({99}),
    )
    assert assumed.weeks[0].inflow_paise == 1_000_000
    assert sum(week.inflow_paise for week in assumed.weeks) == 1_000_000

    with_extra = forecast_cash(
        5_000_000,
        [],
        [],
        TODAY,
        "likely",
        extra_bills=[bill(10, 250_000, 8)],
    )
    assert with_extra.weeks[1].outflow_paise == 250_000


def test_all_engine_money_fields_are_ints() -> None:
    forecast = forecast_cash(
        100_000,
        [inv(99, 1, 123_456, 2), inv(1, 1, 5_000, -20, -10), inv(2, 1, 6_000, -30, -25)],
        [bill(1, 77_777, 5), bill(2, 11_111, 0, recurring=True, recurrence_days=30)],
        TODAY,
        "likely",
    )
    money_values = [forecast.min_balance_paise, forecast.beyond_horizon_inflow_paise]
    for week in forecast.weeks:
        money_values.extend(
            [
                week.inflow_paise,
                week.outflow_paise,
                week.closing_balance_paise,
            ]
        )
    assert all(isinstance(value, int) and not isinstance(value, bool) for value in money_values)

    stockouts = find_stockouts(
        [product(1, on_hand=10)], {1: sales_series(1, [5] * 28)}, TODAY
    )
    assert isinstance(stockouts[0].reorder_cost_paise, int)

    overdue = rank_overdue(
        [inv(50, 1, 100_000, -10)], [CustomerIn(id=1, name="A")], TODAY, 1_000
    )
    assert isinstance(overdue[0].amount_paise, int)
    assert isinstance(overdue[0].indicative_interest_paise, int)


def test_ewma_constant_velocity_and_reorder() -> None:
    items = find_stockouts(
        [product(1, on_hand=60, lead_time_days=5, safety_days=2, cover_target_days=14)],
        {1: sales_series(1, [10] * 28)},
        TODAY,
    )
    item = items[0]
    assert item.velocity == pytest.approx(10.0)
    assert item.days_cover == pytest.approx(6.0)
    assert item.at_risk is True
    assert item.projected_stockout_date == TODAY + timedelta(days=6)
    assert item.reorder_qty == 130
    assert item.reorder_cost_paise == 130 * 10_000


def test_ewma_weights_recent_days() -> None:
    recent = find_stockouts(
        [product(1, on_hand=1000)], {1: sales_series(1, [0] * 27 + [28])}, TODAY
    )[0]
    assert recent.velocity == pytest.approx(5.6)

    old = find_stockouts(
        [product(1, on_hand=1000)], {1: sales_series(1, [28] + [0] * 27)}, TODAY
    )[0]
    assert old.velocity < 0.1


def test_zero_sales_sorts_last() -> None:
    items = find_stockouts(
        [product(1, on_hand=50), product(2, on_hand=50)],
        {1: sales_series(1, [5] * 28), 2: []},
        TODAY,
    )
    zero = items[-1]
    assert zero.product_id == 2
    assert zero.velocity == 0.0
    assert zero.days_cover is None
    assert zero.at_risk is False
    assert zero.reorder_qty == 0


def test_rank_overdue_orders_by_priority() -> None:
    customers = [
        CustomerIn(id=1, name="A"),
        CustomerIn(id=2, name="B"),
        CustomerIn(id=3, name="C"),
    ]
    invoices = [
        # C: 1 of 2 paid within 30 days -> p = 0.5
        inv(10, 3, 1_000, -100, -90),
        inv(11, 3, 1_000, -100, -50),
        inv(30, 3, 500_000, -40),
        # A: no history -> p = 0.5
        inv(20, 1, 1_000_000, -10),
        # B: always within 30 days -> p = 1.0
        inv(40, 2, 1_000, -100, -95),
        inv(41, 2, 1_000, -100, -80),
        inv(50, 2, 200_000, -100),
    ]
    ranked = rank_overdue(invoices, customers, TODAY)
    assert [item.invoice_id for item in ranked] == [30, 20, 50]
    assert ranked[0].priority_score == 10_000_000
    assert ranked[1].priority_score == 5_000_000
    assert ranked[2].priority_score == 0
    assert ranked[2].pay_probability == 1.0


def test_indicative_interest_integer_maths() -> None:
    invoices = [inv(1, 1, 1_000_000, -30)]
    customers = [CustomerIn(id=1, name="A")]
    charged = rank_overdue(invoices, customers, TODAY, interest_rate_bps=1_000)
    assert charged[0].indicative_interest_paise == 8_219

    free = rank_overdue(invoices, customers, TODAY, interest_rate_bps=0)
    assert free[0].indicative_interest_paise == 0
