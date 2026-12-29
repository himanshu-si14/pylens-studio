"""Pure PFA logistic & FSRS DSR adaptive mastery calculations."""
from __future__ import annotations

import math

DAY_MS = 24 * 60 * 60 * 1000
FSRS_FACTOR = 19.0 / 81.0
FSRS_DECAY = 0.5


def sigmoid(x: float) -> float:
    return 1.0 / (1.0 + math.exp(-x))


def compute_fsrs_next(
    *,
    old_d: float,
    old_s: float,
    reps: int,
    lapses: int,
    last_reviewed_at: int | None,
    rating: int,
    target_retention: float,
    now_ts: int,
) -> dict:
    elapsed_days = max(0.0, (now_ts - int(last_reviewed_at)) / DAY_MS) if last_reviewed_at else 0.0
    current_r = 1.0 if reps == 0 else (1.0 + FSRS_FACTOR * (elapsed_days / max(0.1, old_s))) ** (-FSRS_DECAY)

    diff_delta = {1: 1.1, 2: 0.35, 3: -0.15, 4: -0.65}[rating]
    new_d = round(min(10.0, max(1.0, old_d + diff_delta)), 2)

    if rating == 1:
        new_s = max(0.35, round(old_s * 0.45, 2))
        state = "learning" if reps == 0 else "relearning"
        next_lapses = lapses + 1
        due_at = now_ts + 60_000
        retr = 0.5
    else:
        mult = {2: 1.25, 3: 2.15, 4: 3.25}[rating]
        if reps == 0:
            new_s = {2: 1.0, 3: 2.5, 4: 5.5}[rating]
        else:
            overdue_bonus = 1.0 + 0.55 * (1.0 - current_r)
            diff_brake = 1.0 - (new_d - 1.0) / 22.0
            new_s = round(max(0.8, old_s * mult * overdue_bonus * diff_brake), 2)
        state = "review"
        next_lapses = lapses
        interval_days = max(0.25, round((new_s / FSRS_FACTOR) * (target_retention ** (-1.0 / FSRS_DECAY) - 1.0), 1))
        due_at = int(now_ts + interval_days * DAY_MS)
        retr = 1.0

    return {
        "difficulty": new_d,
        "stability": new_s,
        "retrievability": retr,
        "reps": reps + 1,
        "lapses": next_lapses,
        "state": state,
        "dueAt": due_at,
        "lastReviewedAt": now_ts,
    }
