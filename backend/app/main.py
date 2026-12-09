"""OpsPilot FastAPI application."""

from __future__ import annotations

import sys
from pathlib import Path

# Allow both ``uvicorn backend.app.main:app`` (repo root) and
# ``python -c "from app.main import app"`` (from backend/).
_PROJECT_ROOT = Path(__file__).resolve().parents[2]
if str(_PROJECT_ROOT) not in sys.path:
    sys.path.insert(0, str(_PROJECT_ROOT))

from fastapi import FastAPI

from .agent.routes import router as opspilot_router

app = FastAPI(title="OpsPilot", version="0.1.0")
app.include_router(opspilot_router)
