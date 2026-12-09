"""Deterministic demo data for OpsPilot.

Scenario (all relative to ``today``): a hardware and electricals distributor
with cash turning negative in week 5, three slow-paying customers holding most
of the overdue value, and exactly four products about to stock out.

Run from ``backend/``:  ``python -m app.seed``  (add ``--force`` to reset).
"""

from __future__ import annotations

import argparse
import random
from datetime import date, timedelta

from sqlalchemy.orm import Session

from .models import (
    Base,
    Bill,
    CashSnapshot,
    Customer,
    Invoice,
    Product,
    SaleRecord,
    SessionLocal,
    Supplier,
    SupplierQuote,
    get_engine,
)

RANDOM_SEED = 20261209

CUSTOMER_NAMES: list[str] = [
    "Sharma Hardware & Sanitary",
    "Verma Electricals",
    "Gupta Traders",
    "Agarwal Hardware",
    "Singh Electricals",
    "Mehta Sanitary Mart",
    "Nair Hardware Store",
    "Reddy Electricals",
    "Iyer Traders",
    "Patel Hardware Hub",
    "Desai Electricals",
    "Kulkarni Sanitary",
    "Joshi Hardware",
    "Rao Electricals",
    "Menon Traders",
    "Pillai Hardware",
    "Das Electricals",
    "Bose Sanitary",
    "Chatterjee Hardware",
    "Banerjee Traders",
    "Mishra Electricals",
    "Tiwari Hardware",
    "Pandey Sanitary",
    "Yadav Traders",
    "Chauhan Electricals",
    "Rathore Hardware",
    "Jain Sanitary",
    "Shah Electricals",
    "Trivedi Traders",
    "Kapoor Hardware",
    "Malhotra Electricals",
    "Chopra Sanitary",
    "Bhatia Traders",
    "Sethi Hardware",
    "Ahuja Electricals",
    "Grewal Sanitary",
    "Sandhu Traders",
    "Gill Hardware",
    "Saxena Electricals",
    "Bhat Sanitary",
]

# (name, unit_cost_paise)
PRODUCTS: list[tuple[str, int]] = [
    ("PVC Conduit 20mm", 8_000),
    ("PVC Conduit 25mm", 10_000),
    ("PVC Bend 20mm", 3_000),
    ("PVC Junction Box", 4_500),
    ("Copper Wire 1.0sqmm", 28_000),
    ("Copper Wire 1.5sqmm", 35_000),
    ("Copper Wire 2.5sqmm", 48_000),
    ("Copper Wire 4.0sqmm", 72_000),
    ("MCB 6A", 16_000),
    ("MCB 16A", 18_000),
    ("MCB 32A", 24_000),
    ("RCCB 40A", 85_000),
    ("Switch 6A Modular", 6_500),
    ("Socket 16A Modular", 9_000),
    ("LED Bulb 9W", 9_000),
    ("LED Bulb 12W", 12_000),
    ("LED Tube 20W", 22_000),
    ("Ceiling Fan 1200mm", 210_000),
    ("Ceiling Rose", 2_500),
    ("Insulation Tape", 1_200),
    ("GI Box 4x4", 7_500),
    ("Cable Clip 20mm", 600),
    ("Distribution Board 4-way", 95_000),
    ("Distribution Board 8-way", 165_000),
    ("Doorbell Chime", 45_000),
]

PRODUCT_SKUS: list[str] = [
    "PVC-20", "PVC-25", "BND-20", "JBX-20", "CU-10", "CU-15", "CU-25", "CU-40",
    "MCB-06", "MCB-16", "MCB-32", "RCCB-40", "SW-06", "SKT-16", "LED-9W", "LED-12W",
    "LED-20W", "FAN-1200", "ROSE-01", "TAPE-01", "GI-44", "CLIP-20", "DB-04",
    "DB-08", "BELL-01",
]

# product_id -> (on_hand, velocity): exactly these four cover < 7 days.
AT_RISK: dict[int, tuple[int, float]] = {
    2: (60, 10.0),
    6: (40, 8.0),
    10: (30, 6.0),
    15: (60, 12.0),
}


def _make_customers(rng: random.Random) -> list[Customer]:
    customers: list[Customer] = []
    for index, name in enumerate(CUSTOMER_NAMES, start=1):
        phone = f"9{rng.randint(100_000_000, 999_999_999)}"
        gstin = f"27ABCDE{1000 + index}Z1Z{chr(65 + index % 26)}"
        customers.append(
            Customer(
                name=name,
                phone=phone,
                gstin=gstin,
                credit_limit_paise=rng.randrange(5_000_000, 20_000_000, 100_000),
            )
        )
    return customers


def _make_products(rng: random.Random) -> list[Product]:
    products: list[Product] = []
    for index, (name, cost) in enumerate(PRODUCTS, start=1):
        on_hand, _velocity = AT_RISK.get(index, (1500, float(rng.randint(3, 9))))
        products.append(
            Product(
                sku=PRODUCT_SKUS[index - 1],
                name=name,
                on_hand=on_hand,
                on_order=0,
                lead_time_days=5,
                safety_days=2,
                cover_target_days=14,
                unit_cost_paise=cost,
                unit_price_paise=int(cost * 1.4),
            )
        )
    return products


def _make_sales(rng: random.Random, products: list[Product], today: date) -> list[SaleRecord]:
    records: list[SaleRecord] = []
    for product in products:
        at_risk = AT_RISK.get(product.id or 0)
        for day_offset in range(-120, 0):
            if at_risk is not None:
                quantity = int(at_risk[1])
            else:
                quantity = rng.randint(3, 9)
            records.append(
                SaleRecord(
                    product_id=product.id,
                    sale_date=today + timedelta(days=day_offset),
                    quantity=quantity,
                )
            )
    return records


def _invoice(
    number: int,
    customer_id: int,
    amount_paise: int,
    due: date,
    paid: date | None,
) -> Invoice:
    return Invoice(
        customer_id=customer_id,
        number=f"INV-{number:05d}",
        amount_paise=amount_paise,
        issue_date=due - timedelta(days=30),
        due_date=due,
        paid_date=paid,
    )


def _make_invoices(rng: random.Random, customers: list[Customer], today: date) -> list[Invoice]:
    invoices: list[Invoice] = []
    number = 1

    # Paid history: 2-6 invoices per customer, slowly paid (45-60 days late).
    for customer in customers:
        for _ in range(rng.randint(2, 6)):
            due_offset = -rng.randint(60, 120)
            delay = rng.randint(45, 60)
            amount = rng.randrange(50_000, 450_000, 500)
            invoices.append(
                _invoice(
                    number,
                    customer.id,
                    amount,
                    today + timedelta(days=due_offset),
                    today + timedelta(days=due_offset + delay),
                )
            )
            number += 1

    # Three slow payers hold most of the overdue value (5,000,000 paise).
    top_three = [
        (customers[0].id, 1_800_000, -10),
        (customers[0].id, 200_000, -6),
        (customers[1].id, 1_400_000, -5),
        (customers[1].id, 100_000, -8),
        (customers[2].id, 1_300_000, -15),
        (customers[2].id, 200_000, -3),
    ]
    for customer_id, amount, due_offset in top_three:
        invoices.append(
            _invoice(number, customer_id, amount, today + timedelta(days=due_offset), None)
        )
        number += 1

    # Other overdue invoices: 1,300,000 paise spread over 26 invoices.
    for index in range(26):
        customer = customers[3 + index % 36]
        due_offset = -rng.randint(2, 10)
        invoices.append(
            _invoice(number, customer.id, 50_000, today + timedelta(days=due_offset), None)
        )
        number += 1

    # Future collections, incl. one beyond the 13-week horizon.
    future = [
        (customers[3].id, 1_200_000, 2),
        (customers[4].id, 900_000, 5),
        (customers[5].id, 1_500_000, 8),
        (customers[6].id, 800_000, 12),
        (customers[7].id, 1_000_000, 16),
        (customers[8].id, 900_000, 39),
    ]
    for customer_id, amount, due_offset in future:
        invoices.append(
            _invoice(number, customer_id, amount, today + timedelta(days=due_offset), None)
        )
        number += 1

    return invoices


def _make_bills(today: date) -> list[Bill]:
    bills = [
        Bill(
            description="Shop rent",
            amount_paise=1_500_000,
            due_date=today,
            is_recurring=True,
            recurrence_days=30,
        ),
        Bill(
            description="Staff payroll",
            amount_paise=2_000_000,
            due_date=today + timedelta(days=3),
            is_recurring=True,
            recurrence_days=30,
        ),
        Bill(description="Supplier settlement 1", amount_paise=1_000_000,
             due_date=today + timedelta(days=10)),
        Bill(description="Supplier settlement 2", amount_paise=1_200_000,
             due_date=today + timedelta(days=17)),
        Bill(description="Supplier settlement 3", amount_paise=800_000,
             due_date=today + timedelta(days=24)),
        Bill(description="Supplier settlement 4", amount_paise=1_500_000,
             due_date=today + timedelta(days=31)),
        Bill(description="Supplier settlement 5", amount_paise=1_000_000,
             due_date=today + timedelta(days=34)),
        Bill(description="Supplier settlement 6", amount_paise=1_000_000,
             due_date=today + timedelta(days=45)),
    ]
    return bills


def _make_suppliers(products: list[Product]) -> list[SupplierQuote]:
    bharat = Supplier(name="Bharat Electricals", phone="9820011223")
    metro = Supplier(name="Metro Switchgear", phone="9820033445")
    quotes: list[SupplierQuote] = []
    for product in products:
        if product.id == 10:
            bharat_price = product.unit_cost_paise + 500
            metro_price = 17_500
        else:
            bharat_price = product.unit_cost_paise
            metro_price = int(product.unit_cost_paise * 1.08)
        quotes.append(
            SupplierQuote(
                supplier=bharat,
                product_id=product.id,
                unit_price_paise=bharat_price,
                lead_time_days=5,
                min_qty=10,
            )
        )
        quotes.append(
            SupplierQuote(
                supplier=metro,
                product_id=product.id,
                unit_price_paise=metro_price,
                lead_time_days=3,
                min_qty=25,
            )
        )
    return quotes


def seed(db: Session, today: date) -> None:
    """Seed the demo scenario. Deterministic for a fixed random seed."""
    rng = random.Random(RANDOM_SEED)

    customers = _make_customers(rng)
    db.add_all(customers)
    db.flush()

    products = _make_products(rng)
    db.add_all(products)
    db.flush()

    quotes = _make_suppliers(products)
    db.add_all(quotes)

    db.add_all(_make_invoices(rng, customers, today))
    db.add_all(_make_bills(today))
    db.add_all(_make_sales(rng, products, today))
    db.add(CashSnapshot(as_of=today, balance_paise=10_000_000))
    db.commit()


def main() -> None:
    """CLI entry point: create tables and seed."""
    parser = argparse.ArgumentParser(description="Seed the OpsPilot demo scenario")
    parser.add_argument("--force", action="store_true", help="drop and recreate tables")
    args = parser.parse_args()

    engine = get_engine()
    if args.force:
        Base.metadata.drop_all(engine)
    Base.metadata.create_all(engine)

    with SessionLocal(bind=engine) as session:
        existing = session.query(Customer).count()
        if existing and not args.force:
            print(f"Already seeded ({existing} customers). Use --force to reset.")
            return
        seed(session, date.today())
        print("Seeded OpsPilot demo data.")


if __name__ == "__main__":
    main()
