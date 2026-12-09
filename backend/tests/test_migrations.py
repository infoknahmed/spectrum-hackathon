"""The Alembic migration must match the ORM models exactly."""

from __future__ import annotations

import os
from contextlib import redirect_stdout
from io import StringIO
from pathlib import Path

from alembic import command
from alembic.config import Config
from sqlalchemy import create_engine, inspect

PROJECT_ROOT = Path(__file__).resolve().parents[2]

EXPECTED_TABLES = {
    "agent_runs",
    "bills",
    "cash_snapshots",
    "customers",
    "invoices",
    "products",
    "proposals",
    "sale_records",
    "supplier_quotes",
    "suppliers",
}


def _alembic_config() -> Config:
    cfg = Config(str(PROJECT_ROOT / "alembic.ini"))
    cfg.set_main_option("script_location", str(PROJECT_ROOT / "alembic"))
    return cfg


def test_upgrade_head_matches_models(tmp_path, monkeypatch):
    """Applying the migration produces every table/column the models declare."""
    from backend.app.models import Base

    url = f"sqlite:///{(tmp_path / 'migrated.db').as_posix()}"
    monkeypatch.setenv("DATABASE_URL", url)

    command.upgrade(_alembic_config(), "head")

    engine = create_engine(url)
    try:
        inspector = inspect(engine)
        tables = set(inspector.get_table_names())
        assert EXPECTED_TABLES <= tables
        assert {table.name for table in Base.metadata.sorted_tables} <= tables

        for table in Base.metadata.sorted_tables:
            model_columns = {column.name for column in table.columns}
            db_columns = {column["name"] for column in inspector.get_columns(table.name)}
            assert model_columns == db_columns, f"column drift in {table.name}"
    finally:
        engine.dispose()


def test_postgres_ddl_is_valid_postgres(monkeypatch):
    """Offline mode renders the DDL we would run on the PostgreSQL server."""
    monkeypatch.setenv(
        "DATABASE_URL", "postgresql+psycopg://spectrum:spectrum@localhost:5432/spectrum"
    )

    buffer = StringIO()
    with redirect_stdout(buffer):
        command.upgrade(_alembic_config(), "head", sql=True)

    sql = buffer.getvalue()
    for table in EXPECTED_TABLES:
        assert f"CREATE TABLE {table}" in sql, f"missing table {table}"
    assert "id UUID NOT NULL" in sql
    assert "SERIAL NOT NULL" in sql
    assert "FOREIGN KEY(agent_run_id) REFERENCES agent_runs (id)" in sql
    assert "JSON NOT NULL" in sql


def test_downgrade_drops_every_table(tmp_path, monkeypatch):
    url = f"sqlite:///{(tmp_path / 'downgraded.db').as_posix()}"
    monkeypatch.setenv("DATABASE_URL", url)

    cfg = _alembic_config()
    command.upgrade(cfg, "head")
    command.downgrade(cfg, "base")

    engine = create_engine(url)
    try:
        remaining = set(inspect(engine).get_table_names()) - {"alembic_version"}
        assert remaining == set()
    finally:
        engine.dispose()


def test_single_head():
    from alembic.script import ScriptDirectory

    script = ScriptDirectory.from_config(_alembic_config())
    assert len(script.get_heads()) == 1
