"""Security primitives: scrypt password hashing, token hashing, HMAC receipts, auth dependencies."""
from __future__ import annotations

import base64
import hashlib
import hmac
import secrets
import sqlite3
from typing import Any, Optional

from fastapi import Cookie, Header, HTTPException, status

from ..db.connection import get_conn, now_ms
from .config import SESSION_TTL_MS, SIGNING_SECRET


def hash_password(password: str) -> str:
    salt = secrets.token_bytes(16)
    dk = hashlib.scrypt(password.encode("utf-8"), salt=salt, n=16384, r=8, p=1, dklen=32)
    return f"scrypt${base64.b64encode(salt).decode()}${base64.b64encode(dk).decode()}"


def verify_password(password: str, stored_hash: str) -> bool:
    try:
        algo, salt_b64, dk_b64 = stored_hash.split("$", 2)
        if algo != "scrypt":
            return False
        salt = base64.b64decode(salt_b64.encode())
        expected = base64.b64decode(dk_b64.encode())
        actual = hashlib.scrypt(password.encode("utf-8"), salt=salt, n=16384, r=8, p=1, dklen=len(expected))
        return hmac.compare_digest(actual, expected)
    except Exception:
        return False


def hash_token(raw_token: str) -> str:
    return hashlib.sha256(raw_token.encode("utf-8")).hexdigest()


def hash_user_id_anonymized(user_id: str) -> str:
    return hashlib.sha256(f"pylens-wfe:{user_id}".encode("utf-8")).hexdigest()[:16]


def sign_receipt(payload: str) -> str:
    return hmac.new(SIGNING_SECRET.encode("utf-8"), payload.encode("utf-8"), hashlib.sha256).hexdigest()


def create_session(conn: sqlite3.Connection, user_id: str) -> tuple[str, int]:
    raw_token = secrets.token_urlsafe(32)
    created = now_ms()
    expires = created + SESSION_TTL_MS
    conn.execute(
        "INSERT INTO sessions (token_hash, user_id, created_at, expires_at) VALUES (?, ?, ?, ?)",
        (hash_token(raw_token), user_id, created, expires),
    )
    return raw_token, expires


def delete_session(conn: sqlite3.Connection, raw_token: Optional[str]) -> None:
    if raw_token:
        conn.execute("DELETE FROM sessions WHERE token_hash = ?", (hash_token(raw_token),))


def extract_raw_token(authorization: Optional[str], cookie_token: Optional[str]) -> Optional[str]:
    if authorization and authorization.lower().startswith("bearer "):
        return authorization.split(" ", 1)[1].strip()
    if cookie_token:
        return cookie_token.strip()
    return None


def get_current_user_optional(
    authorization: Optional[str] = Header(default=None),
    pylens_session: Optional[str] = Cookie(default=None),
) -> Optional[dict[str, Any]]:
    raw = extract_raw_token(authorization, pylens_session)
    if not raw:
        return None
    t_hash = hash_token(raw)
    with get_conn() as conn:
        row = conn.execute(
            """
            SELECT u.id, u.name, u.email, u.role, u.theme_pref, u.font_pref,
                   u.code_size, u.keyword_mode, u.fast_track, u.fsrs_target_retention,
                   u.created_at, s.expires_at
            FROM sessions s
            JOIN users u ON u.id = s.user_id
            WHERE s.token_hash = ?
            """,
            (t_hash,),
        ).fetchone()
        if not row:
            return None
        if int(row["expires_at"]) < now_ms():
            conn.execute("DELETE FROM sessions WHERE token_hash = ?", (t_hash,))
            return None
        return dict(row)


def require_current_user(
    authorization: Optional[str] = Header(default=None),
    pylens_session: Optional[str] = Cookie(default=None),
) -> dict[str, Any]:
    user = get_current_user_optional(authorization, pylens_session)
    if not user:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Authentication required. Please sign in to sync or submit exams.",
        )
    return user


def serialize_user(row: dict[str, Any]) -> dict[str, Any]:
    return {
        "id": row["id"],
        "name": row["name"],
        "email": row["email"],
        "role": row["role"],
        "createdAt": row["created_at"],
        "preferences": {
            "theme": row["theme_pref"],
            "fontMode": row["font_pref"],
            "codeSize": row["code_size"],
            "keywordMode": bool(row["keyword_mode"]),
            "fastTrack": bool(row["fast_track"]),
            "fsrsTargetRetention": float(row["fsrs_target_retention"]),
        },
    }
