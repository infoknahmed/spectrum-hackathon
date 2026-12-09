"""Supplier aggregate and per-product quotes."""

from __future__ import annotations

from sqlalchemy import BigInteger, ForeignKey, String
from sqlalchemy.orm import Mapped, mapped_column, relationship

from .db import Base


class Supplier(Base):
    """A supplier who can fulfil purchase orders."""

    __tablename__ = "suppliers"

    id: Mapped[int] = mapped_column(primary_key=True, autoincrement=True)
    name: Mapped[str] = mapped_column(String(200))
    phone: Mapped[str | None] = mapped_column(String(20), nullable=True)


class SupplierQuote(Base):
    """One supplier's offer for one product."""

    __tablename__ = "supplier_quotes"

    id: Mapped[int] = mapped_column(primary_key=True, autoincrement=True)
    supplier_id: Mapped[int] = mapped_column(ForeignKey("suppliers.id"))
    product_id: Mapped[int] = mapped_column(ForeignKey("products.id"))
    unit_price_paise: Mapped[int] = mapped_column(BigInteger)
    lead_time_days: Mapped[int] = mapped_column(default=0)
    min_qty: Mapped[int] = mapped_column(default=1)

    supplier: Mapped[Supplier] = relationship(lazy="joined")
