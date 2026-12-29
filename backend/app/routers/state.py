"""Workspace hydration router."""
from __future__ import annotations

from typing import Any
from fastapi import APIRouter, Depends

from ..core.security import require_current_user, serialize_user
from ..db.connection import get_conn
from ..repositories import learning_repo

router = APIRouter(prefix="/api", tags=["state"])


@router.get("/state")
def get_state(user: dict[str, Any] = Depends(require_current_user)):
    with get_conn() as conn:
        data = learning_repo.load_full_state(conn, user["id"])
    return {"user": serialize_user(user), **data}
