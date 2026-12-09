# L1 Recon

- Layout: `backend/app/{ai,auth,core,middleware,routers,services}` packages; tests in `backend/tests`.
- DB: none present. No Base, session factory or User model. Decision: add a sync SQLAlchemy 2.0 layer under `backend/app/models/db.py` (sync `Session`, `get_db` generator).
- Auth: `backend.app.auth.deps.get_current_user(request)` returns the decoded JWT payload dict; no DB user lookup. Reused as-is.
- AI failover: `backend.app.ai.chain.complete(messages, cache_key=None, timeout_seconds=15) -> {"text","provider","degraded"}`; provider chain Gemini -> (DeepSeek commented out).
- Golden cache: `backend.app.ai.golden_cache.GoldenCache(folder, mode)` with `get/put`; chain builds keys from a caller-supplied `cache_key` (SHA-256 of key). Modes record/replay/auto.
- Retry/breaker: `call_with_retry` and `CircuitBreaker` live inside the chain; not modified.
- `backend/app/main.py` and `README.md` are empty; `contracts/openapi.yaml` empty. No `requirements.txt`.
- `backend/app/core/config.py` raises on import under Pydantic v2 (`extra=forbid` for GEMINI_* keys). One-line fix: `extra = "ignore"` in its Config.
- Python: 3.14 in `venv`, FastAPI 0.165, Pydantic 2.14, SQLAlchemy 2.1. pytest was missing and installed.
