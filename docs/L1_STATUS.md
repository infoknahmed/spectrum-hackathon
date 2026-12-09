# OpsPilot Backend — L1 Status

## What is built

- **Phase A (frozen):** `backend/app/contract/{events,api}.py`, `docs/CONTRACT.md`,
  `docs/mocks/sample_run.jsonl` (21 valid events incl. one provider switch and two
  proposals), `backend/tests/test_contract.py`.
- **Phase B:** ORM models in `backend/app/models/` (Customer, Product, Invoice,
  Bill, AgentRun, Proposal, Supplier, SupplierQuote, SaleRecord, CashSnapshot) on
  SQLAlchemy 2.0 `DeclarativeBase` with `Mapped`/`mapped_column`, generic `JSON`,
  `sqlalchemy.Uuid`, BigInteger paise. Pure engine in
  `backend/app/engine/cash_engine.py`: `forecast_cash`, `find_stockouts`,
  `rank_overdue`, frozen Pydantic inputs/outputs, 15 engine tests.
- **Phase C:** `backend/app/tools/` registry (4 tools, JSON schemas, engine-only
  maths) and deterministic `backend/app/seed.py` (fixed seed). Seeded numbers:
  likely/worst cash negative in **week 5** (min −2,500,000 paise),
  total overdue **6,300,000** paise with the top 3 customers at **~79%**,
  exactly **4** products at risk, beyond-horizon inflow **900,000**.
- **Phase D:** PII masking, JSON-only LLM wrapper over the existing
  Gemini→DeepSeek chain (PII mask/restore, one parse retry, kill flag),
  async orchestrator with per-step checkpoints, resume, duplicate-call refusal,
  8-step cap, deterministic proposals, and thin routes (SSE, forecast, proposals,
  decide, kill-provider).

## Verification actually run

- `python -m pytest backend -q` → **36 passed**.
- `python -c "from app.main import app"` from `backend/` → imports; all five
  `/api/...` paths present.
- Route smoke test (TestClient + JWT + SQLite): anonymous 401, proposals 200,
  forecast 200 (negative week 5), bad decide id 400, kill switch disabled 403.
- `python -m app.seed --force` with `DATABASE_URL=sqlite:///...` → seeded.
- `ruff check backend` → 29 remaining findings, **all** in pre-existing skeleton
  files (`ai/chain.py`, `ai/golden_cache.py`, `auth/deps.py`, `core/config.py`,
  `middleware/security.py`, `tests/test_ai.py`) or frozen Phase A contract files.
  No findings remain in the code written for this task.
- mypy is not installed, so the optional engine type-check was not run.

## Known limitations / stubs

1. **Live LLM path not exercised.** No live Gemini/DeepSeek call was made; the
   orchestrator was tested with a scripted `FakeLLM`. With no valid key the chain
   raises and the run ends with `run_failed` (by design).
2. **DeepSeek is commented out in `backend/app/ai/chain.py`** (skeleton, not
   modified). Until it is re-enabled, the kill-provider demo ends in failure
   instead of a live provider switch. The `provider_switch` event and failover
   logic are implemented and tested with the fake client.
3. **`POST /api/agent/run` was not streamed end-to-end** (it would need a live
   provider). Its framing/auth/registration were checked, and `run_agent` plus
   SSE formatting are covered by tests.
4. **Skeleton auth defects left untouched:** `create_access_token` calls
   `jose.jwt.encode(payload=...)`, but installed python-jose 3.5 takes `claims`
   positionally; token *verification* works. `middleware/security.py` references
   an undefined `BaseHTTPMiddleware` and a missing `get_settings`; it is not
   mounted by `main.py`.
5. **Seed invoice count** exceeds "about 60" because 2-6 paid invoices per 40
   customers were also required; see `docs/L1_DECISIONS.md`.

## How to run

```bash
# From the repo root, with the venv active (Windows: venv\Scripts\activate)
python -m pytest backend -q                 # full suite

cd backend
python -m app.seed                          # seed DATABASE_URL (PostgreSQL via docker compose)
python -m app.seed --force                  # drop and reseed OpsPilot tables
cd ..

uvicorn backend.app.main:app --reload       # start the API (from repo root)
# or: cd backend && uvicorn app.main:app --reload

# Demo kill switch (owner-only demo flag):
#   set OPSPILOT_DEMO_KILL=1 before starting, then POST /api/debug/kill-provider
```

The database URL comes from `.env` / `DATABASE_URL`; `psycopg[binary]` is
installed for PostgreSQL. `python -m app.seed` creates tables if missing.

## Open TODOs

- `TODO(L3)` in `agent/routes.py::decide_proposal`: restrict approve/reject to
  owner/admin roles.
- `TODO(L3)` in `agent/routes.py::kill_provider`: restrict the demo switch to
  owner/admin roles.
- Re-enable the DeepSeek provider in `ai/chain.py` for a live failover demo.
- Fix `create_access_token` for python-jose 3.5 (`claims=`/positional) and wire a
  real login route; mount and fix `middleware/security.py`.
- optionally add mypy to CI for `backend/app/engine` and `backend/app/agent`.
- Optional hardening: rate-limit `/api/agent/run`, add proposal pagination.
