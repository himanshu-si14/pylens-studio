"""Learning state, mastery, FSRS, submissions, and receipts repository."""
from __future__ import annotations

import sqlite3
from typing import Any

from ..db.connection import now_ms
from ..services.constants import DEFAULT_ERROR_MASTERY, INITIAL_CARDS, KC_PARAMS
from ..services.mastery import sigmoid


def seed_new_user_state(conn: sqlite3.Connection, user_id: str) -> None:
    ts = now_ms()
    for kc_id, (beta, _gamma, _rho) in KC_PARAMS.items():
        conn.execute(
            """
            INSERT OR IGNORE INTO user_kc_mastery
            (user_id, kc_id, success_count, failure_count, pfa_logit, pfa_prob, updated_at)
            VALUES (?, ?, 0, 0, ?, ?, ?)
            """,
            (user_id, kc_id, beta, round(sigmoid(beta), 3), ts),
        )
    for fam, val in DEFAULT_ERROR_MASTERY.items():
        conn.execute(
            "INSERT OR IGNORE INTO user_error_mastery (user_id, error_family, mastery, updated_at) VALUES (?, ?, ?, ?)",
            (user_id, fam, val, ts),
        )
    for card_id, kc_id, ch_id in INITIAL_CARDS:
        conn.execute(
            """
            INSERT OR IGNORE INTO fsrs_cards
            (user_id, card_id, kc_id, chapter_id, difficulty, stability, retrievability, reps, lapses, state, due_at, param_seed)
            VALUES (?, ?, ?, ?, 5.0, 1.0, 1.0, 0, 0, 'new', ?, 1)
            """,
            (user_id, card_id, kc_id, ch_id, ts - 60_000),
        )


def upsert_kc_mastery(conn: sqlite3.Connection, user_id: str, kc_id: str, passed: bool) -> dict[str, Any]:
    beta, gamma, rho = KC_PARAMS.get(kc_id, (-0.4, 0.72, -0.18))
    row = conn.execute(
        "SELECT success_count, failure_count FROM user_kc_mastery WHERE user_id = ? AND kc_id = ?",
        (user_id, kc_id),
    ).fetchone()
    s = (int(row["success_count"]) if row else 0) + (1 if passed else 0)
    f = (int(row["failure_count"]) if row else 0) + (0 if passed else 1)
    logit = round(beta + gamma * s + rho * f, 3)
    prob = round(sigmoid(logit), 3)
    conn.execute(
        """
        INSERT INTO user_kc_mastery (user_id, kc_id, success_count, failure_count, pfa_logit, pfa_prob, updated_at)
        VALUES (?, ?, ?, ?, ?, ?, ?)
        ON CONFLICT(user_id, kc_id) DO UPDATE SET
            success_count = excluded.success_count,
            failure_count = excluded.failure_count,
            pfa_logit = excluded.pfa_logit,
            pfa_prob = excluded.pfa_prob,
            updated_at = excluded.updated_at
        """,
        (user_id, kc_id, s, f, logit, prob, now_ms()),
    )
    return {"kcId": kc_id, "successCount": s, "failureCount": f, "pfaLogit": logit, "pfaProb": prob}


def load_full_state(conn: sqlite3.Connection, uid: str) -> dict[str, Any]:
    kc_rows = conn.execute("SELECT * FROM user_kc_mastery WHERE user_id = ?", (uid,)).fetchall()
    err_rows = conn.execute("SELECT * FROM user_error_mastery WHERE user_id = ?", (uid,)).fetchall()
    card_rows = conn.execute("SELECT * FROM fsrs_cards WHERE user_id = ?", (uid,)).fetchall()
    solved_rows = conn.execute("SELECT exercise_id FROM solved_exercises WHERE user_id = ?", (uid,)).fetchall()
    quiz_rows = conn.execute("SELECT question_id, option_id FROM quiz_attempts WHERE user_id = ?", (uid,)).fetchall()
    snap_rows = conn.execute(
        "SELECT * FROM code_snapshots WHERE user_id = ? ORDER BY created_at DESC LIMIT 80", (uid,)
    ).fetchall()
    draft_rows = conn.execute("SELECT * FROM draft_files WHERE user_id = ?", (uid,)).fetchall()
    sub_rows = conn.execute(
        "SELECT id, workspace_key, exercise_id, passed, error_class, duration_ms, created_at FROM submissions WHERE user_id = ? ORDER BY created_at DESC LIMIT 25",
        (uid,),
    ).fetchall()
    receipt_rows = conn.execute(
        "SELECT * FROM exam_receipts WHERE user_id = ? ORDER BY created_at DESC LIMIT 15", (uid,)
    ).fetchall()

    return {
        "kcMastery": {
            r["kc_id"]: {
                "kcId": r["kc_id"],
                "successCount": r["success_count"],
                "failureCount": r["failure_count"],
                "pfaLogit": r["pfa_logit"],
                "pfaProb": r["pfa_prob"],
            }
            for r in kc_rows
        },
        "errorMastery": {r["error_family"]: r["mastery"] for r in err_rows},
        "fsrsCards": {
            r["card_id"]: {
                "cardId": r["card_id"],
                "kcId": r["kc_id"],
                "chapterId": r["chapter_id"],
                "difficulty": r["difficulty"],
                "stability": r["stability"],
                "retrievability": r["retrievability"],
                "reps": r["reps"],
                "lapses": r["lapses"],
                "state": r["state"],
                "dueAt": r["due_at"],
                "lastReviewedAt": r["last_reviewed_at"],
                "paramSeed": r["param_seed"],
            }
            for r in card_rows
        },
        "solvedExercises": {r["exercise_id"]: True for r in solved_rows},
        "quizAnswers": {r["question_id"]: r["option_id"] for r in quiz_rows},
        "snapshots": [
            {
                "id": r["id"],
                "workspaceKey": r["workspace_key"],
                "code": r["code"],
                "isGreen": bool(r["is_green"]),
                "label": r["label"],
                "errorType": r["error_type"],
                "createdAt": r["created_at"],
            }
            for r in reversed(snap_rows)
        ],
        "draftCodeByKey": {r["workspace_key"]: r["code"] for r in draft_rows},
        "stdinByKey": {r["workspace_key"]: r["stdin_text"] for r in draft_rows if r["stdin_text"]},
        "recentSubmissions": [dict(r) for r in sub_rows],
        "examReceipts": [dict(r) for r in receipt_rows],
    }
