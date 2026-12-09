"""Proposal aggregate."""

from __future__ import annotations

import uuid
from datetime import UTC, datetime
from typing import Any

from sqlalchemy import JSON, DateTime, Enum, ForeignKey, String, Text, Uuid
from sqlalchemy.orm import Mapped, mapped_column

from .db import Base
from .enums import ProposalKind, ProposalStatus, RiskLevel, enum_values


def _utcnow() -> datetime:
    return datetime.now(UTC)


class Proposal(Base):
    """An agent proposal awaiting a human decision."""

    __tablename__ = "proposals"

    id: Mapped[uuid.UUID] = mapped_column(Uuid, primary_key=True, default=uuid.uuid4)
    agent_run_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("agent_runs.id"))
    kind: Mapped[ProposalKind] = mapped_column(
        Enum(ProposalKind, values_callable=enum_values, native_enum=False, length=30)
    )
    title: Mapped[str] = mapped_column(String(200))
    summary: Mapped[str] = mapped_column(Text)
    payload: Mapped[dict[str, Any]] = mapped_column(JSON, default=dict)
    evidence: Mapped[dict[str, Any]] = mapped_column(JSON, default=dict)
    risk_level: Mapped[RiskLevel] = mapped_column(
        Enum(RiskLevel, values_callable=enum_values, native_enum=False, length=10)
    )
    status: Mapped[ProposalStatus] = mapped_column(
        Enum(ProposalStatus, values_callable=enum_values, native_enum=False, length=10),
        default=ProposalStatus.PENDING,
    )
    decided_by: Mapped[str | None] = mapped_column(String(200), nullable=True)
    decided_at: Mapped[datetime | None] = mapped_column(
        DateTime(timezone=True), nullable=True
    )
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=_utcnow
    )
