"""Health & database diagnostics router."""
from __future__ import annotations

import sqlite3
from fastapi import APIRouter

from ..core.config import DB_PATH
from ..db.connection import get_conn

router = APIRouter(prefix="/api", tags=["health"])


@router.get("/health")
def health():
    with get_conn() as conn:
        user_count = conn.execute("SELECT COUNT(*) FROM users").fetchone()[0]
        sub_count = conn.execute("SELECT COUNT(*) FROM submissions").fetchone()[0]
        receipt_count = conn.execute("SELECT COUNT(*) FROM exam_receipts").fetchone()[0]
    return {
        "ok": True,
        "engine": "FastAPI + SQLite",
        "sqliteVersion": sqlite3.sqlite_version,
        "dbFile": DB_PATH.name,
        "stats": {
            "users": user_count,
            "submissions": sub_count,
            "examReceipts": receipt_count,
        },
    }
