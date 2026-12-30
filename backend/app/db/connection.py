"""SQLite connection management with WAL mode & PRAGMA foreign_keys = ON."""
from __future__ import annotations

import sqlite3
import time
from contextlib import contextmanager
from pathlib import Path
from typing import Iterator

from ..core.config import DB_PATH

SCHEMA_PATH = Path(__file__).parent / "schema.sql"


def now_ms() -> int:
    return int(time.time() * 1000)


def init_db() -> None:
    DB_PATH.parent.mkdir(parents=True, exist_ok=True)
    schema_sql = SCHEMA_PATH.read_text(encoding="utf-8")
    # Remove any accidental `--` comment before CREATE if needed (SQLite handles it natively)
    conn = sqlite3.connect(str(DB_PATH))
    try:
        conn.execute("PRAGMA journal_mode = WAL")
        conn.execute("PRAGMA foreign_keys = ON")
        conn.executescript(schema_sql)
        # Idempotent non-destructive migration for existing SQLite files
        cols = {row[1] for row in conn.execute("PRAGMA table_info(exam_receipts)").fetchall()}
        if "execution_mode" not in cols:
            conn.execute(
                "ALTER TABLE exam_receipts ADD COLUMN execution_mode TEXT NOT NULL DEFAULT 'server-ast-only'"
            )
        conn.commit()
    finally:
        conn.close()


@contextmanager
def get_conn() -> Iterator[sqlite3.Connection]:
    if not DB_PATH.exists():
        init_db()
    conn = sqlite3.connect(str(DB_PATH), timeout=10.0)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA foreign_keys = ON")
    conn.execute("PRAGMA busy_timeout = 5000")
    try:
        yield conn
        conn.commit()
    except Exception:
        conn.rollback()
        raise
    finally:
        conn.close()
