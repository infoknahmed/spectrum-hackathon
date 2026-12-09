"""Shared test bootstrap: make both ``backend.*`` and ``app.*`` importable."""

from __future__ import annotations

import os
import sys
from pathlib import Path

PROJECT_ROOT = Path(__file__).resolve().parents[2]
BACKEND_ROOT = PROJECT_ROOT / "backend"

for path in (str(PROJECT_ROOT), str(BACKEND_ROOT)):
    if path not in sys.path:
        sys.path.insert(0, path)

# ``app.core.config`` builds Settings at import time, so the environment has to
# be complete before any test module imports the app.
os.environ.setdefault(
    "DATABASE_URL", f"sqlite:///{(PROJECT_ROOT / '.pytest_opspilot.db').as_posix()}"
)
os.environ.setdefault("JWT_SECRET", "test-secret-key")
