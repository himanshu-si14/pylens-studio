"""Application configuration & environment constants."""
from __future__ import annotations

import os
import secrets
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parents[2]
_DEFAULT_DB = Path("/tmp/pylens.db") if os.environ.get("VERCEL") else (BASE_DIR / "pylens.db")
DB_PATH = Path(os.environ.get("PYLENS_DB_PATH", _DEFAULT_DB))

SESSION_COOKIE_NAME = "pylens_session"
SESSION_TTL_MS = 1000 * 60 * 60 * 24 * 14  # 14 days
SIGNING_SECRET = os.environ.get("PYLENS_SECRET_KEY") or secrets.token_hex(32)

CORS_ORIGINS = [
    "http://localhost:5173",
    "http://127.0.0.1:5173",
    "http://localhost:4173",
    "http://127.0.0.1:4173",
]
if os.environ.get("FRONTEND_ORIGIN"):
    CORS_ORIGINS.append(os.environ["FRONTEND_ORIGIN"])
