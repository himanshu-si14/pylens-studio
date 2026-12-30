"""Lightweight thread-safe sliding-window rate limiter.

Suitable for single-worker dev/preview and per-instance serverless protection.
For multi-region distributed rate limiting, back this interface with Redis/KV.
"""
from __future__ import annotations

import threading
import time
from collections import deque

from fastapi import HTTPException, Request, status

_LOCK = threading.Lock()
_BUCKETS: dict[str, deque[float]] = {}


def reset_rate_limits() -> None:
    """Clear rate-limit buckets (used by automated tests)."""
    with _LOCK:
        _BUCKETS.clear()


def client_key(request: Request, scope: str, user_id: str | None = None) -> str:
    if user_id:
        return f"{scope}:u:{user_id}"
    forwarded = request.headers.get("x-forwarded-for", "")
    ip = forwarded.split(",")[0].strip() if forwarded else (request.client.host if request.client else "unknown")
    return f"{scope}:ip:{ip}"


def check_rate_limit(key: str, max_requests: int, window_seconds: float = 60.0) -> None:
    now = time.monotonic()
    cutoff = now - window_seconds
    with _LOCK:
        bucket = _BUCKETS.setdefault(key, deque())
        while bucket and bucket[0] <= cutoff:
            bucket.popleft()
        if len(bucket) >= max_requests:
            retry_after = max(1, int(bucket[0] + window_seconds - now) + 1)
            raise HTTPException(
                status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                detail=f"Too many requests. Please wait {retry_after}s and try again.",
                headers={"Retry-After": str(retry_after)},
            )
        bucket.append(now)
