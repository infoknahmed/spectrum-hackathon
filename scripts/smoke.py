#!/usr/bin/env python
"""OpsPilot smoke test against the real API.

Flow (all over HTTP through FastAPI's TestClient):

1. mint an owner token and a staff token
2. run the agent and consume the SSE stream
3. fetch proposals
4. approve as staff  -> 403
5. approve as owner  -> 200 (status ``executed``)
6. fetch the cash forecast

The provider chain needs an API key, so the LLM client is replaced with a
deterministic stub. Everything else is the real application: real routes, real
JWT verification, real role dependency, real database writes.

Run from the repo root::

    python scripts/smoke.py
"""

from __future__ import annotations

import os
import sys
import uuid
from datetime import date
from pathlib import Path

PROJECT_ROOT = Path(__file__).resolve().parents[1]
BACKEND_ROOT = PROJECT_ROOT / "backend"
for candidate in (str(PROJECT_ROOT), str(BACKEND_ROOT)):
    if candidate not in sys.path:
        sys.path.insert(0, candidate)

# ``app.core.config`` builds Settings at import time; set the environment first.
os.environ.setdefault("DATABASE_URL", "sqlite:///./opspilot_smoke.db")
os.environ.setdefault("JWT_SECRET", "smoke-test-secret")

from fastapi.testclient import TestClient  # noqa: E402
from sqlalchemy import create_engine  # noqa: E402
from sqlalchemy.pool import StaticPool  # noqa: E402

from backend.app.agent.agent_orchestrator import AgentDecision, FinalPlan  # noqa: E402
from backend.app.auth.deps import create_access_token  # noqa: E402
from backend.app.models import Base, SessionLocal, db as db_module  # noqa: E402
from backend.app.seed import seed  # noqa: E402

failures: list[str] = []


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
            AgentDecision(
                thought="Check which products will stock out.",
                action="call_tool",
                tool_name="find_stockouts",
                tool_args={},
            ),
            AgentDecision(thought="That is enough evidence.", action="finish"),
        ]

    async def complete_json(self, *, system, messages, response_model):
        """Return the next scripted decision, then a fixed final plan."""
        if response_model is AgentDecision:
            return self.decisions.pop(0), "stub"
        return FinalPlan(summary="Protect cash.", reminder_messages={}), "stub"


def check(name: str, condition: bool, detail: str = "") -> None:
    """Record and print one assertion."""
    if condition:
        print(f"  PASS  {name}")
        return
    failures.append(name)
    print(f"  FAIL  {name}{f' -> {detail}' if detail else ''}")


def headers(role: str) -> dict[str, str]:
    """Mint a bearer token for ``role`` (the backend has no login route yet)."""
    token = create_access_token(
        f"{role}-{uuid.uuid4().hex[:8]}@opspilot.test", role=role
    )
    return {"Authorization": f"Bearer {token}"}


def main() -> int:
    # One shared in-memory database, seeded with the demo scenario.
    engine = create_engine(
        "sqlite://",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    )
    db_module._engine = engine
    Base.metadata.create_all(engine)
    with SessionLocal(bind=engine) as session:
        seed(session, date.today())

    import backend.app.agent.routes as routes_module
    from backend.app.main import app

    routes_module.FailoverLLMClient = StubLLM  # type: ignore[assignment]

    with TestClient(app) as client:
        print("\n[1] authentication")
        owner = headers("owner")
        staff = headers("staff")
        check(
            "owner token works",
            client.get("/api/proposals", headers=owner).status_code == 200,
        )
        check(
            "unauthenticated request is rejected",
            client.get("/api/proposals").status_code == 401,
        )

        print("\n[2] run the agent")
        run = client.post(
            "/api/agent/run",
            json={"command": "Protect cash over the next 13 weeks"},
            headers=owner,
        )
        check("agent run accepted", run.status_code == 200, str(run.status_code))
        check("stream completed", "event: run_completed" in run.text, run.text[:400])
        check("stream did not fail", "event: run_failed" not in run.text, run.text[:400])

        print("\n[3] fetch proposals")
        listing = client.get("/api/proposals", headers=staff)
        check("list proposals", listing.status_code == 200, str(listing.status_code))
        proposals = listing.json() if listing.status_code == 200 else []
        check("proposals created", bool(proposals), "no proposals returned")
        if not proposals:
            print("\nRESULT: FAILED (nothing to decide)\n")
            return 1
        proposal_id = proposals[0]["id"]
        print(f"        proposal {proposal_id} ({proposals[0]['kind']})")

        print("\n[4] staff attempts approval")
        forbidden = client.post(
            f"/api/proposals/{proposal_id}/decide",
            json={"decision": "approve"},
            headers=staff,
        )
        check(
            "staff gets 403",
            forbidden.status_code == 403,
            f"{forbidden.status_code} {forbidden.text}",
        )

        print("\n[5] owner approves")
        approved = client.post(
            f"/api/proposals/{proposal_id}/decide",
            json={"decision": "approve"},
            headers=owner,
        )
        check(
            "owner gets 200",
            approved.status_code == 200,
            f"{approved.status_code} {approved.text}",
        )
        check(
            "proposal is executed",
            approved.status_code == 200 and approved.json().get("status") == "executed",
            approved.text,
        )

        print("\n[6] cash forecast")
        forecast = client.get(
            "/api/cash/forecast", params={"scenario": "likely", "whatif": "approved"},
            headers=staff,
        )
        check(
            "forecast returns 200",
            forecast.status_code == 200,
            f"{forecast.status_code} {forecast.text[:300]}",
        )
        if forecast.status_code == 200:
            payload = forecast.json()
            check("forecast has weeks", len(payload.get("weeks", [])) == 13, str(payload)[:200])

    engine.dispose()
    db_module._engine = None

    if failures:
        print(f"\nRESULT: FAILED ({len(failures)} check(s))")
        for name in failures:
            print(f"  - {name}")
        return 1

    print("\nRESULT: ALL CHECKS PASSED")
    return 0


if __name__ == "__main__":
    sys.exit(main())
