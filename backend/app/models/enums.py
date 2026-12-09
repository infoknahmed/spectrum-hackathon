"""Enumerations shared by ORM models and the API contract."""

from __future__ import annotations

from enum import StrEnum


class RunStatus(StrEnum):
    """Lifecycle of an agent run."""

    PENDING = "pending"
    RUNNING = "running"
    COMPLETED = "completed"
    FAILED = "failed"


class ProposalKind(StrEnum):
    """What a proposal asks a human to do."""

    COLLECTION_REMINDER = "collection_reminder"
    PURCHASE_ORDER = "purchase_order"


class RiskLevel(StrEnum):
    """How urgent a proposal is."""

    LOW = "low"
    MEDIUM = "medium"
    HIGH = "high"


class ProposalStatus(StrEnum):
    """Human decision state of a proposal."""

    PENDING = "pending"
    APPROVED = "approved"
    REJECTED = "rejected"
    EXECUTED = "executed"


def enum_values(enum_class: type[StrEnum]) -> list[str]:
    """Return enum values for a SQLAlchemy ``Enum`` (store values, not names)."""
    return [member.value for member in enum_class]
