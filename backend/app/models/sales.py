"""Daily sales records used for velocity."""

from __future__ import annotations

from datetime import date

from sqlalchemy import Date, ForeignKey
from sqlalchemy.orm import Mapped, mapped_column

from .db import Base


class SaleRecord(Base):
    """Quantity of one product sold on one day."""

    __tablename__ = "sale_records"

    id: Mapped[int] = mapped_column(primary_key=True, autoincrement=True)
    product_id: Mapped[int] = mapped_column(ForeignKey("products.id"))
    sale_date: Mapped[date] = mapped_column(Date)
    quantity: Mapped[int] = mapped_column(default=0)
