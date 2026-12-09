"""RBAC tests against the real approval route.

The provider chain needs an API key, so the LLM client is swapped for a
deterministic stub. Everything else - routing, JWT verification, the role
dependency, persistence - is the real application.
"""

from __future__ import annotations

import uuid
from datetime import date

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.pool import StaticPool

from backend.app.agent.agent_orchestrator import AgentDecision, FinalPlan
from backend.app.auth.deps import create_access_token
from backend.app.models import (
    AgentRun,
    Base,
    Proposal,
    SessionLocal,
    db as db_module,
)
from backend.app.seed import seed


class StubLLM:
    """Deterministic stand-in for the Gemini/DeepSeek chain."""

    def __init__(self) -> None:
        self.decisions: list[AgentDecision] = [
            AgentDecision(
                thought="Rank the overdue invoices first.",
                action="call_tool",
                tool_name="rank_overdue",
                tool_args={},
            ),
            AgentDecision(thought="That is enough evidence.", action="finish"),
        ]

    async def complete_json(self, *, system, messages, response_model):
        """Return the next scripted decision, then a fixed final plan."""
        if response_model is AgentDecision:
            return self.decisions.pop(0), "stub"
        return FinalPlan(summary="Protect cash.", reminder_messages={}), "stub"


def auth_headers(role: str) -> dict[str, str]:
    """Mint a bearer token carrying ``role`` (no login route exists yet)."""
    token = create_access_token(f"{role}-{uuid.uuid4().hex[:8]}", role=role)
    return {"Authorization": f"Bearer {token}"}


@pytest.fixture(scope="session", autouse=True)
def _in_memory_db():
    """Point the app at one shared in-memory database and seed the scenario."""
    engine = create_engine(
        "sqlite://",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    )
    db_module._engine = engine
    Base.metadata.create_all(engine)
    with SessionLocal(bind=engine) as session:
        seed(session, date.today())
    yield engine
    engine.dispose()
    db_module._engine = None


@pytest.fixture(autouse=True)
def _clean_runs():
    """Drop agent output between tests; master data stays seeded."""
    yield
    with SessionLocal(bind=db_module._engine) as session:
        session.query(Proposal).delete()
        session.query(AgentRun).delete()
        session.commit()


@pytest.fixture()
def client(monkeypatch):
    monkeypatch.setattr("backend.app.agent.routes.FailoverLLMClient", StubLLM)
    from backend.app.main import app

    with TestClient(app) as test_client:
        yield test_client


def _create_proposal(client: TestClient) -> str:
    """Run the agent with a stub LLM and return a pending proposal id."""
    response = client.post(
        "/api/agent/run",
        json={"command": "Protect cash over the next 13 weeks"},
        headers=auth_headers("owner"),
    )
    assert response.status_code == 200, response.text
    assert "event: run_failed" not in response.text, response.text
    assert "event: run_completed" in response.text, response.text

    listing = client.get("/api/proposals", headers=auth_headers("staff"))
    assert listing.status_code == 200, listing.text
    proposals = listing.json()
    assert proposals, "agent run produced no proposals"
    return proposals[0]["id"]


def test_staff_cannot_decide(client):
    proposal_id = _create_proposal(client)

    response = client.post(
        f"/api/proposals/{proposal_id}/decide",
        json={"decision": "approve"},
        headers=auth_headers("staff"),
    )

    assert response.status_code == 403, response.text
    assert "owner" in response.json()["detail"]


def test_accountant_cannot_decide(client):
    proposal_id = _create_proposal(client)

    response = client.post(
        f"/api/proposals/{proposal_id}/decide",
        json={"decision": "approve"},
        headers=auth_headers("accountant"),
    )

    assert response.status_code == 403, response.text


def test_staff_forbidden_even_for_unknown_proposal(client):
    """Authorization runs before the id is parsed, so nothing leaks."""
    response = client.post(
        "/api/proposals/not-a-uuid/decide",
        json={"decision": "approve"},
        headers=auth_headers("staff"),
    )

    assert response.status_code == 403, response.text


def test_owner_can_approve(client):
    proposal_id = _create_proposal(client)

    response = client.post(
        f"/api/proposals/{proposal_id}/decide",
        json={"decision": "approve"},
        headers=auth_headers("owner"),
    )

    assert response.status_code == 200, response.text
    assert response.json()["status"] == "executed"


def test_owner_can_reject(client):
    proposal_id = _create_proposal(client)

    response = client.post(
        f"/api/proposals/{proposal_id}/decide",
        json={"decision": "reject"},
        headers=auth_headers("owner"),
    )

    assert response.status_code == 200, response.text
    assert response.json()["status"] == "rejected"


def test_decide_requires_a_token(client):
    proposal_id = _create_proposal(client)

    response = client.post(
        f"/api/proposals/{proposal_id}/decide", json={"decision": "approve"}
    )

    assert response.status_code == 401, response.text


def test_role_claim_round_trips_through_the_token(client):
    from backend.app.auth.deps import verify_token

    token = create_access_token("42", role="owner")
    claims = verify_token(token)

    assert claims["role"] == "owner"
    assert claims["sub"] == "42"


def test_require_role_rejects_unknown_role():
    from backend.app.auth.rbac import require_role

    with pytest.raises(ValueError):
        require_role("admin")


def test_role_from_claims_normalizes():
    from backend.app.auth.rbac import role_from_claims

    assert role_from_claims({"role": "  Owner "}) == "owner"
    assert role_from_claims({"role": ""}) is None
    assert role_from_claims({}) is None
