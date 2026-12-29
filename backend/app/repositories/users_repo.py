"""User persistence repository."""
from __future__ import annotations

import sqlite3
from typing import Any, Optional


def get_user_by_email(conn: sqlite3.Connection, email: str) -> Optional[dict[str, Any]]:
    row = conn.execute("SELECT * FROM users WHERE email = ?", (email,)).fetchone()
    return dict(row) if row else None


def get_user_by_id(conn: sqlite3.Connection, user_id: str) -> Optional[dict[str, Any]]:
    row = conn.execute("SELECT * FROM users WHERE id = ?", (user_id,)).fetchone()
    return dict(row) if row else None


def create_user(
    conn: sqlite3.Connection,
    *,
    user_id: str,
    name: str,
    email: str,
    password_hash: str,
    created_at: int,
) -> None:
    conn.execute(
        "INSERT INTO users (id, name, email, password_hash, role, created_at) VALUES (?, ?, ?, ?, 'learner', ?)",
        (user_id, name, email, password_hash, created_at),
    )


def update_user_preferences(
    conn: sqlite3.Connection,
    user_id: str,
    updates: dict[str, Any],
) -> None:
    if not updates:
        return
    cols = ", ".join(f"{k} = ?" for k in updates.keys())
    vals = [*updates.values(), user_id]
    conn.execute(f"UPDATE users SET {cols} WHERE id = ?", vals)
