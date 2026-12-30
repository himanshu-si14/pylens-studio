"""Server-backed AI Python Tutor API router."""
from __future__ import annotations

from typing import Any, Optional

from fastapi import APIRouter, Depends, HTTPException, Request, status

from ..core.rate_limit import check_rate_limit, client_key
from ..core.security import get_current_user_optional
from ..schemas.api import TutorAskPayload
from ..services.ai_tutor import (
    VALID_MODE_IDS,
    TutorNotConfiguredError,
    TutorProviderError,
    ask_ai_tutor,
    get_tutor_public_status,
)

router = APIRouter(prefix="/api/tutor", tags=["tutor"])


@router.get("/status")
def tutor_status():
    return get_tutor_public_status()


@router.post("/ask")
def tutor_ask(
    payload: TutorAskPayload,
    request: Request,
    user: Optional[dict[str, Any]] = Depends(get_current_user_optional),
):
    if payload.mode not in VALID_MODE_IDS:
        raise HTTPException(status_code=400, detail=f"Unsupported tutor mode: {payload.mode}")

    # Rate limit: 20 requests/minute per signed-in user or IP
    key = client_key(request, "tutor", user["id"] if user else None)
    check_rate_limit(key, max_requests=20, window_seconds=60.0)

    try:
        return ask_ai_tutor(payload.model_dump())
    except TutorNotConfiguredError as exc:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail={
                "code": "AI_NOT_CONFIGURED",
                "message": str(exc),
                "requiredEnvVars": ["GEMINI_API_KEY", "OPENAI_API_KEY", "ANTHROPIC_API_KEY"],
            },
        ) from exc
    except TutorProviderError as exc:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail={"code": "AI_PROVIDER_ERROR", "message": str(exc)},
        ) from exc
