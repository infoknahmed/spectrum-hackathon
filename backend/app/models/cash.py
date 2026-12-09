"""Cash balance snapshots."""

from __future__ import annotations

from datetime import date

from sqlalchemy import BigInteger, Date
from sqlalchemy.orm import Mapped, mapped_column

from .db import Base


class CashSnapshot(Base):
    """Observed cash balance at a date."""

    __tablename__ = "cash_snapshots"

    id: Mapped[int] = mapped_column(primary_key=True, autoincrement=True)
    as_of: Mapped[date] = mapped_column(Date)
    balance_paise: Mapped[int] = mapped_column(BigInteger)
