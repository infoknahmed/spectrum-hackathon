"""Tool tests against a seeded in-memory SQLite database."""

from __future__ import annotations

from collections.abc import Iterator
from datetime import date

import pytest
from sqlalchemy import create_engine
from sqlalchemy.orm import Session
from sqlalchemy.pool import StaticPool

from backend.app.models import Base
from backend.app.seed import seed
from backend.app.tools.registry import (
    TOOLS,
    ForecastToolInput,
    OverdueToolInput,
    QuoteSuppliersToolInput,
    StockoutsToolInput,
    tool_schemas,
)


@pytest.fixture(scope="module")
def db() -> Iterator[Session]:
    """One seeded in-memory database for all tool tests."""
    engine = create_engine(
        "sqlite://",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    )
    Base.metadata.create_all(engine)
    session = Session(engine)
    seed(session, date.today())
    try:
        yield session
    finally:
        session.close()
        engine.dispose()


def test_tool_schemas_expose_inputs() -> None:
    schemas = tool_schemas()
    assert set(schemas) == {"forecast_cash", "find_stockouts", "rank_overdue", "quote_suppliers"}
    assert "properties" in schemas["forecast_cash"]["parameters"]


def test_forecast_tool_money_is_int(db: Session) -> None:
    spec = TOOLS["forecast_cash"]
    result = spec.run(db, ForecastToolInput(scenario="likely"))
    assert len(result.weeks) == 13
    assert isinstance(result.min_balance_paise, int)
    assert isinstance(result.beyond_horizon_inflow_paise, int)
    assert isinstance(result.opening_balance_paise, int)
    for week in result.weeks:
        assert isinstance(week.inflow_paise, int)
        assert isinstance(week.outflow_paise, int)
        assert isinstance(week.closing_balance_paise, int)


def test_stockouts_tool_counts_at_risk(db: Session) -> None:
    spec = TOOLS["find_stockouts"]
    result = spec.run(db, StockoutsToolInput(window_days=28))
    assert result.at_risk_count == 4
    for item in result.items:
        assert isinstance(item.reorder_cost_paise, int)


def test_overdue_tool_respects_limit_and_totals(db: Session) -> None:
    spec = TOOLS["rank_overdue"]
    result = spec.run(db, OverdueToolInput(limit=5, interest_rate_bps=1_000))
    assert len(result.items) == 5
    assert result.total_overdue_paise >= sum(item.amount_paise for item in result.items)
    for item in result.items:
        assert isinstance(item.amount_paise, int)
        assert isinstance(item.indicative_interest_paise, int)
    scores = [item.priority_score for item in result.items]
    assert scores == sorted(scores, reverse=True)


def test_quote_tool_has_non_negative_savings(db: Session) -> None:
    spec = TOOLS["quote_suppliers"]
    result = spec.run(db, QuoteSuppliersToolInput(product_ids=[2, 6, 10, 15]))
    assert result.items
    for item in result.items:
        assert item.savings_paise >= 0
        assert isinstance(item.total_cost_paise, int)
        assert item.total_cost_paise > 0
    assert result.total_cost_paise == sum(item.total_cost_paise for item in result.items)


def test_quote_tool_skips_products_without_reorder(db: Session) -> None:
    spec = TOOLS["quote_suppliers"]
    result = spec.run(db, QuoteSuppliersToolInput(product_ids=[1]))
    assert result.items == []
    assert result.notes
