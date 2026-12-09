# L1 Decisions

Autonomous choices made where the skeleton and the brief differed.

1. **DB layer added.** The skeleton had no Base/session/User model. Added a sync
   SQLAlchemy 2.0 layer in `backend/app/models/db.py` with a lazy engine and
   `get_db()`. Tests use a `StaticPool` in-memory SQLite engine.
2. **No User table.** Auth resolves a JWT payload only; no DB user lookup is
   needed, so no User model was invented.
3. **Routes under `agent/routes.py`.** File ownership did not include a routers
   directory, so the thin routes live in the allowed `agent/` package and
   `main.py` gained one `include_router` line.
4. **`main.py` was empty.** Created it and added a small `sys.path` bootstrap so
   both `uvicorn backend.app.main:app` (repo root) and
   `python -c "from app.main import app"` (from `backend/`) work.
5. **`core/config.py` one-line fix.** Pydantic Settings v2 rejected GEMINI_* env
   keys (`extra` default is forbid). Added `extra = "ignore"`; no secrets read
   or printed.
6. **`auth/deps.py` one-line fix.** `passlib` rejects the
   `use_standalone_security` CryptContext keyword, making the module unimportable.
   Removed that keyword only; hashing behaviour is unchanged.
7. **Dependencies.** pytest, ruff and `psycopg[binary]` were installed and added
   to `requirements.txt` (none had a requirements file before).
8. **Seed invoice count.** The brief asks for 2-6 paid invoices per customer
   *and* "about 60 invoices". Both cannot hold; there are ~160 historical paid
   invoices plus ~62 outstanding invoices. The story-critical counts (week-5
   negative cash, 3 customers >= 60% of overdue, 4 products at risk) are exact.
9. **Tool clock.** Tools use `date.today()`; the seed CLI seeds relative to the
   same date, so the two always agree. Tests do the same.
10. **`whatif=approved` reads approved and executed proposals**, because the
    decide route marks approvals `executed` (simulated) in the same request.
11. **`days_cover` is rounded to 9 dp** to strip float noise (otherwise 5.0
    reads as 4.999999999999999 and shifts `floor()`/deadline checks by a day).
12. **Proposal volume.** Top-3 overdue items -> 3 collection reminders; every
    recommended quote -> one purchase order (max four in the seed). Stockouts
    are the fallback source when no quotes were fetched.
13. **Kill switch.** `POST /api/debug/kill-provider` sets a module flag; the LLM
    wrapper temporarily clears the primary chain key. The skeleton's chain has
    DeepSeek commented out, so unless it is re-enabled a live demo run ends with
    `run_failed` rather than a switch. The failover path itself is unchanged.
14. **PII tokens** are `[PHONE_n]` / `[GSTIN_n]`; mapping values are never logged.
