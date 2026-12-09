"""Sync SQLAlchemy 2.0 base, engine and session dependency.

Works on PostgreSQL and on in-memory SQLite. The engine is created lazily so
importing the models never needs a live database or a driver. Tests build their
own engine with a ``StaticPool`` so every session sees the same in-memory DB.
"""

from __future__ import annotations

import os
from collections.abc import Iterator
from pathlib import Path

from dotenv import load_dotenv
from sqlalchemy import Engine, create_engine
from sqlalchemy.orm import DeclarativeBase, Session, sessionmaker

# Best effort: the CLI runs from ``backend/`` while the file lives at repo root.
for candidate in (Path.cwd() / ".env", Path.cwd().parent / ".env"):
    if candidate.is_file():
        load_dotenv(candidate)
        break

DEFAULT_DATABASE_URL = "sqlite:///./opspilot.db"


def get_database_url() -> str:
    """Return the configured database URL (SQLite file by default)."""
    return os.getenv("DATABASE_URL", DEFAULT_DATABASE_URL)


class Base(DeclarativeBase):
    """Declarative base for every OpsPilot model."""


_engine: Engine | None = None


def get_engine() -> Engine:
    """Return the process-wide engine, creating it on first use."""
    global _engine
    if _engine is None:
        _engine = create_engine(get_database_url(), pool_pre_ping=True)
    return _engine


SessionLocal = sessionmaker(expire_on_commit=False, autoflush=False)


def get_db() -> Iterator[Session]:
    """FastAPI dependency yielding a session that is always closed."""
    session = SessionLocal(bind=get_engine())
    try:
        yield session
    finally:
        session.close()
