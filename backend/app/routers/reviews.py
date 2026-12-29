"""FSRS spaced-repetition review router."""
from __future__ import annotations

import uuid
from typing import Any

from fastapi import APIRouter, Depends, HTTPException

from ..core.security import require_current_user
from ..db.connection import get_conn, now_ms
from ..schemas.api import FsrsRatePayload
from ..services.mastery import compute_fsrs_next

router = APIRouter(prefix="/api/reviews", tags=["reviews"])


@router.get("/due")
def get_due_reviews(user: dict[str, Any] = Depends(require_current_user)):
    with get_conn() as conn:
        rows = conn.execute(
            "SELECT * FROM fsrs_cards WHERE user_id = ? AND due_at <= ? ORDER BY due_at ASC",
            (user["id"], now_ms()),
        ).fetchall()
    return {"due": [dict(r) for r in rows]}


@router.post("/{card_id}/rate")
def rate_review_card(card_id: str, payload: FsrsRatePayload, user: dict[str, Any] = Depends(require_current_user)):
    uid = user["id"]
    ts = now_ms()
    target = float(user.get("fsrs_target_retention", 0.90))

    with get_conn() as conn:
        card = conn.execute(
            "SELECT * FROM fsrs_cards WHERE user_id = ? AND card_id = ?",
            (uid, card_id),
        ).fetchone()
        if not card:
            raise HTTPException(status_code=404, detail="FSRS card not found.")

        old_d = float(card["difficulty"])
        old_s = float(card["stability"])
        nxt = compute_fsrs_next(
            old_d=old_d,
            old_s=old_s,
            reps=int(card["reps"]),
            lapses=int(card["lapses"]),
            last_reviewed_at=card["last_reviewed_at"],
            rating=payload.rating,
            target_retention=target,
            now_ts=ts,
        )
        new_seed = int(card["param_seed"]) + 1
        conn.execute(
            """
            UPDATE fsrs_cards
            SET difficulty = ?, stability = ?, retrievability = ?, reps = ?, lapses = ?,
                state = ?, due_at = ?, last_reviewed_at = ?, param_seed = ?
            WHERE user_id = ? AND card_id = ?
            """,
            (
                nxt["difficulty"], nxt["stability"], nxt["retrievability"], nxt["reps"],
                nxt["lapses"], nxt["state"], nxt["dueAt"], nxt["lastReviewedAt"],
                new_seed, uid, card_id,
            ),
        )
        conn.execute(
            """
            INSERT INTO fsrs_review_logs
            (id, user_id, card_id, rating, prev_stability, new_stability, prev_difficulty, new_difficulty, reviewed_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (str(uuid.uuid4()), uid, card_id, payload.rating, old_s, nxt["stability"], old_d, nxt["difficulty"], ts),
        )

    return {
        "cardId": card_id,
        "kcId": card["kc_id"],
        "chapterId": card["chapter_id"],
        "paramSeed": new_seed,
        **nxt,
    }
