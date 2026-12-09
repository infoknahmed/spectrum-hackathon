"""Agent run aggregate (also the checkpoint store)."""

from __future__ import annotations

import uuid
from datetime import UTC, datetime
from typing import Any

from sqlalchemy import JSON, DateTime, Enum, String, Text, Uuid
from sqlalchemy.orm import Mapped, mapped_column

from .db import Base
from .enums import RunStatus, enum_values


def _utcnow() -> datetime:
    return datetime.now(UTC)


class AgentRun(Base):
    """One agent execution; ``steps`` is the committed checkpoint list."""

    __tablename__ = "agent_runs"

    id: Mapped[uuid.UUID] = mapped_column(Uuid, primary_key=True, default=uuid.uuid4)
    created_by: Mapped[str | None] = mapped_column(String(200), nullable=True)
    command: Mapped[str] = mapped_column(Text)
    status: Mapped[RunStatus] = mapped_column(
        Enum(RunStatus, values_callable=enum_values, native_enum=False, length=20),
        default=RunStatus.PENDING,
    )
    provider_used: Mapped[str | None] = mapped_column(String(40), nullable=True)
    steps: Mapped[list[dict[str, Any]]] = mapped_column(JSON, default=list)
    error: Mapped[str | None] = mapped_column(Text, nullable=True)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=_utcnow
    )
    finished_at: Mapped[datetime | None] = mapped_column(
        DateTime(timezone=True), nullable=True
    )
