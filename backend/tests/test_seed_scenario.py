"""The seeded demo must tell the promised story, through the real tools."""

from __future__ import annotations

from collections import defaultdict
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
    StockoutsToolInput,
)


@pytest.fixture(scope="module")
def db() -> Iterator[Session]:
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


def test_cash_negative_in_week_five(db: Session) -> None:
    spec = TOOLS["forecast_cash"]
    likely = spec.run(db, ForecastToolInput(scenario="likely"))
    worst = spec.run(db, ForecastToolInput(scenario="worst"))
    assert likely.first_negative_week == 5
    assert worst.first_negative_week is not None
    assert worst.first_negative_week <= 5


def test_top_three_customers_drive_overdue_value(db: Session) -> None:
    spec = TOOLS["rank_overdue"]
    result = spec.run(db, OverdueToolInput(limit=100))
    by_customer: dict[int, int] = defaultdict(int)
    for item in result.items:
        by_customer[item.customer_id] += item.amount_paise

    total = result.total_overdue_paise
    assert total > 0
    top_three = sorted(by_customer.values(), reverse=True)[:3]
    assert sum(top_three) / total >= 0.60


def test_exactly_four_products_at_risk(db: Session) -> None:
    spec = TOOLS["find_stockouts"]
    result = spec.run(db, StockoutsToolInput(window_days=28))
    assert result.at_risk_count == 4
    assert sum(1 for item in result.items if item.at_risk) == 4
