"""ORM models. Importing this module registers every table on ``Base.metadata``."""

from .agent_run import AgentRun
from .bill import Bill
from .cash import CashSnapshot
from .customer import Customer
from .db import Base, SessionLocal, get_db, get_engine
from .enums import ProposalKind, ProposalStatus, RiskLevel, RunStatus
from .invoice import Invoice
from .product import Product
from .proposal import Proposal
from .sales import SaleRecord
from .supplier import Supplier, SupplierQuote

__all__ = [
    "AgentRun",
    "Base",
    "Bill",
    "CashSnapshot",
    "Customer",
    "Invoice",
    "Product",
    "Proposal",
    "ProposalKind",
    "ProposalStatus",
    "RiskLevel",
    "RunStatus",
    "SaleRecord",
    "SessionLocal",
    "Supplier",
    "SupplierQuote",
    "get_db",
    "get_engine",
]
