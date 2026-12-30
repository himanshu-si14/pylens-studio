"""Authentication & user preferences router."""
from __future__ import annotations

import os
import uuid
from typing import Any, Optional

from fastapi import APIRouter, Cookie, Depends, Header, HTTPException, Request, Response, status

from ..core.config import SESSION_COOKIE_NAME
from ..core.rate_limit import check_rate_limit, client_key
from ..core.security import (
    create_session,
    delete_session,
    extract_raw_token,
    get_current_user_optional,
    hash_password,
    require_current_user,
    serialize_user,
    verify_password,
)
from ..db.connection import get_conn, now_ms
from ..repositories import learning_repo, users_repo
from ..schemas.api import PreferencesPayload, SigninPayload, SignupPayload

router = APIRouter(prefix="/api/auth", tags=["auth"])


def _set_session_cookie(response: Response, token: str) -> None:
    response.set_cookie(
        key=SESSION_COOKIE_NAME,
        value=token,
        httponly=True,
        samesite="lax",
        secure=bool(os.environ.get("VERCEL")),
        max_age=60 * 60 * 24 * 14,
        path="/",
    )


@router.post("/signup", status_code=status.HTTP_201_CREATED)
def signup(payload: SignupPayload, request: Request, response: Response):
    check_rate_limit(client_key(request, "signup"), max_requests=15, window_seconds=60.0)
    email = payload.email.strip().lower()
    if "@" not in email or "." not in email.split("@", 1)[-1]:
        raise HTTPException(status_code=400, detail="Please enter a valid email address.")
    name = payload.name.strip()
    if len(name) < 2:
        raise HTTPException(status_code=400, detail="Name must be at least 2 characters.")

    user_id = str(uuid.uuid4())
    pw_hash = hash_password(payload.password)

    with get_conn() as conn:
        if users_repo.get_user_by_email(conn, email):
            raise HTTPException(status_code=409, detail="An account with this email already exists.")
        users_repo.create_user(conn, user_id=user_id, name=name, email=email, password_hash=pw_hash, created_at=now_ms())
        learning_repo.seed_new_user_state(conn, user_id)
        raw_token, _exp = create_session(conn, user_id)
        row = users_repo.get_user_by_id(conn, user_id)

    _set_session_cookie(response, raw_token)
    return {"user": serialize_user(row), "token": raw_token}


@router.post("/signin")
def signin(payload: SigninPayload, request: Request, response: Response):
    check_rate_limit(client_key(request, "signin"), max_requests=20, window_seconds=60.0)
    email = payload.email.strip().lower()
    with get_conn() as conn:
        row = users_repo.get_user_by_email(conn, email)
        if not row or not verify_password(payload.password, row["password_hash"]):
            raise HTTPException(status_code=401, detail="Invalid email or password.")
        raw_token, _exp = create_session(conn, row["id"])

    _set_session_cookie(response, raw_token)
    return {"user": serialize_user(row), "token": raw_token}


@router.post("/signout")
def signout(
    response: Response,
    authorization: Optional[str] = Header(default=None),
    pylens_session: Optional[str] = Cookie(default=None),
):
    raw = extract_raw_token(authorization, pylens_session)
    if raw:
        with get_conn() as conn:
            delete_session(conn, raw)
    response.delete_cookie(SESSION_COOKIE_NAME, path="/")
    return {"ok": True}


@router.get("/me")
def me(user: Optional[dict[str, Any]] = Depends(get_current_user_optional)):
    if not user:
        return {"authenticated": False, "user": None}
    return {"authenticated": True, "user": serialize_user(user)}


@router.patch("/preferences")
def update_preferences(payload: PreferencesPayload, user: dict[str, Any] = Depends(require_current_user)):
    updates: dict[str, Any] = {}
    if payload.theme in ("light", "dark"):
        updates["theme_pref"] = payload.theme
    if payload.fontMode in ("plex", "lexend", "opendyslexic"):
        updates["font_pref"] = payload.fontMode
    if payload.codeSize is not None:
        updates["code_size"] = payload.codeSize
    if payload.keywordMode is not None:
        updates["keyword_mode"] = 1 if payload.keywordMode else 0
    if payload.fastTrack is not None:
        updates["fast_track"] = 1 if payload.fastTrack else 0
    if payload.fsrsTargetRetention is not None:
        updates["fsrs_target_retention"] = round(payload.fsrsTargetRetention, 2)

    with get_conn() as conn:
        users_repo.update_user_preferences(conn, user["id"], updates)
        row = users_repo.get_user_by_id(conn, user["id"])
    return {"user": serialize_user(row)}
