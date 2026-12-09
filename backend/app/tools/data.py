"""Load engine inputs from the database (no business maths here)."""

from __future__ import annotations

from datetime import date

from sqlalchemy import select
from sqlalchemy.orm import Session

from ..engine import BillIn, CustomerIn, InvoiceIn, ProductIn, SaleIn
from ..models import Bill, CashSnapshot, Customer, Invoice, Product, SaleRecord


def load_invoices(db: Session) -> list[InvoiceIn]:
    """Return every invoice as an engine input."""
    rows = db.scalars(select(Invoice).order_by(Invoice.id)).all()
    return [
        InvoiceIn(
            id=row.id,
            customer_id=row.customer_id,
            amount_paise=row.amount_paise,
            due_date=row.due_date,
            paid_date=row.paid_date,
        )
        for row in rows
    ]


def load_bills(db: Session) -> list[BillIn]:
    """Return every bill as an engine input."""
    rows = db.scalars(select(Bill).order_by(Bill.id)).all()
    return [
        BillIn(
            id=row.id,
            amount_paise=row.amount_paise,
            due_date=row.due_date,
            paid_date=row.paid_date,
            is_recurring=row.is_recurring,
            recurrence_days=row.recurrence_days,
        )
        for row in rows
    ]


def load_products(db: Session) -> list[ProductIn]:
    """Return every product as an engine input."""
    rows = db.scalars(select(Product).order_by(Product.id)).all()
    return [
        ProductIn(
            id=row.id,
            sku=row.sku,
            name=row.name,
            on_hand=row.on_hand,
            on_order=row.on_order,
            lead_time_days=row.lead_time_days,
            safety_days=row.safety_days,
            cover_target_days=row.cover_target_days,
            unit_cost_paise=row.unit_cost_paise,
            unit_price_paise=row.unit_price_paise,
        )
        for row in rows
    ]


def load_sales(db: Session) -> dict[int, list[SaleIn]]:
    """Return sales grouped by product id."""
    grouped: dict[int, list[SaleIn]] = {}
    rows = db.scalars(select(SaleRecord).order_by(SaleRecord.sale_date)).all()
    for row in rows:
        grouped.setdefault(row.product_id, []).append(
            SaleIn(sale_date=row.sale_date, quantity=row.quantity)
        )
    return grouped


def load_customers(db: Session) -> list[CustomerIn]:
    """Return customer identities for reporting."""
    rows = db.scalars(select(Customer).order_by(Customer.id)).all()
    return [CustomerIn(id=row.id, name=row.name) for row in rows]


def latest_opening_balance(db: Session) -> int:
    """Return the balance from the most recent cash snapshot (0 if none)."""
    snapshot = db.scalars(
        select(CashSnapshot).order_by(CashSnapshot.as_of.desc(), CashSnapshot.id.desc())
    ).first()
    return 0 if snapshot is None else snapshot.balance_paise


def today() -> date:
    """The single clock read used by tools."""
    return date.today()
