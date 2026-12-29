"""Practice telemetry, snapshots, drafts, quizzes, and error mastery router."""
from __future__ import annotations

import uuid
from typing import Any, Optional

from fastapi import APIRouter, Depends

from ..core.security import get_current_user_optional, hash_user_id_anonymized, require_current_user
from ..db.connection import get_conn, now_ms
from ..repositories import learning_repo
from ..schemas.api import (
    DraftPayload,
    ErrorOutcomePayload,
    PracticeEventPayload,
    QuizAnswerPayload,
    SnapshotPayload,
    SyncBatchPayload,
    WfePayload,
)
from ..services.constants import DEFAULT_ERROR_MASTERY

router = APIRouter(prefix="/api", tags=["practice"])


@router.post("/practice/sync-batch")
def sync_batch(payload: SyncBatchPayload, user: dict[str, Any] = Depends(require_current_user)):
    uid = user["id"]
    ts = now_ms()
    with get_conn() as conn:
        for ex_id in payload.solvedExercises:
            conn.execute(
                "INSERT OR IGNORE INTO solved_exercises (user_id, exercise_id, solved_at) VALUES (?, ?, ?)",
                (uid, ex_id, ts),
            )
        for q in payload.quizAnswers:
            exists = conn.execute(
                "SELECT 1 FROM quiz_attempts WHERE user_id = ? AND question_id = ?",
                (uid, q.questionId),
            ).fetchone()
            if not exists:
                conn.execute(
                    "INSERT INTO quiz_attempts (user_id, question_id, option_id, kc_id, is_correct, answered_at) VALUES (?, ?, ?, ?, ?, ?)",
                    (uid, q.questionId, q.optionId, q.kcId, 1 if q.isCorrect else 0, ts),
                )
                learning_repo.upsert_kc_mastery(conn, uid, q.kcId, q.isCorrect)
        for ws_key, code in payload.drafts.items():
            conn.execute(
                "INSERT INTO draft_files (user_id, workspace_key, code, stdin_text, updated_at) VALUES (?, ?, ?, '', ?) ON CONFLICT(user_id, workspace_key) DO NOTHING",
                (uid, ws_key, code, ts),
            )
    return {"ok": True}


@router.post("/practice/events")
def log_practice_event(payload: PracticeEventPayload, user: dict[str, Any] = Depends(require_current_user)):
    uid = user["id"]
    ts = now_ms()
    sub_id = str(uuid.uuid4())
    updated_kcs = []
    with get_conn() as conn:
        conn.execute(
            """
            INSERT INTO submissions
            (id, user_id, workspace_key, exercise_id, rung, exec_tier, code, passed, error_class, duration_ms, created_at)
            VALUES (?, ?, ?, ?, ?, 'wasm', ?, ?, ?, ?, ?)
            """,
            (sub_id, uid, payload.workspaceKey, payload.exerciseId, payload.rung, payload.code[:50_000], 1 if payload.passed else 0, payload.errorClass, payload.durationMs or 0.0, ts),
        )
        if payload.solved and payload.exerciseId:
            conn.execute(
                "INSERT OR IGNORE INTO solved_exercises (user_id, exercise_id, solved_at) VALUES (?, ?, ?)",
                (uid, payload.exerciseId, ts),
            )
        for kc_id in payload.kcIds:
            updated_kcs.append(learning_repo.upsert_kc_mastery(conn, uid, kc_id, payload.passed))
        if payload.errorClass and payload.errorClass in DEFAULT_ERROR_MASTERY:
            row = conn.execute(
                "SELECT mastery FROM user_error_mastery WHERE user_id = ? AND error_family = ?",
                (uid, payload.errorClass),
            ).fetchone()
            cur = float(row["mastery"]) if row else 0.25
            nxt = round(max(0.05, min(0.98, cur - 0.04)), 2)
            conn.execute(
                "INSERT INTO user_error_mastery (user_id, error_family, mastery, updated_at) VALUES (?, ?, ?, ?) ON CONFLICT(user_id, error_family) DO UPDATE SET mastery = excluded.mastery, updated_at = excluded.updated_at",
                (uid, payload.errorClass, nxt, ts),
            )
    return {"ok": True, "submissionId": sub_id, "updatedKcs": updated_kcs}


@router.post("/error-mastery")
def update_error_mastery(payload: ErrorOutcomePayload, user: dict[str, Any] = Depends(require_current_user)):
    uid = user["id"]
    with get_conn() as conn:
        row = conn.execute(
            "SELECT mastery FROM user_error_mastery WHERE user_id = ? AND error_family = ?",
            (uid, payload.errorFamily),
        ).fetchone()
        cur = float(row["mastery"]) if row else 0.25
        nxt = round(max(0.05, min(0.98, cur + (0.14 if payload.resolved else -0.04))), 2)
        conn.execute(
            "INSERT INTO user_error_mastery (user_id, error_family, mastery, updated_at) VALUES (?, ?, ?, ?) ON CONFLICT(user_id, error_family) DO UPDATE SET mastery = excluded.mastery, updated_at = excluded.updated_at",
            (uid, payload.errorFamily, nxt, now_ms()),
        )
    return {"ok": True, "errorFamily": payload.errorFamily, "mastery": nxt}


@router.post("/snapshots")
def save_snapshot(payload: SnapshotPayload, user: dict[str, Any] = Depends(require_current_user)):
    snap_id = str(uuid.uuid4())
    ts = now_ms()
    with get_conn() as conn:
        conn.execute(
            "INSERT INTO code_snapshots (id, user_id, workspace_key, code, is_green, label, error_type, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
            (snap_id, user["id"], payload.workspaceKey, payload.code[:50_000], 1 if payload.isGreen else 0, payload.label, payload.errorType, ts),
        )
    return {"ok": True, "id": snap_id, "createdAt": ts}


@router.put("/drafts")
def save_draft(payload: DraftPayload, user: dict[str, Any] = Depends(require_current_user)):
    with get_conn() as conn:
        conn.execute(
            "INSERT INTO draft_files (user_id, workspace_key, code, stdin_text, updated_at) VALUES (?, ?, ?, ?, ?) ON CONFLICT(user_id, workspace_key) DO UPDATE SET code = excluded.code, stdin_text = excluded.stdin_text, updated_at = excluded.updated_at",
            (user["id"], payload.workspaceKey, payload.code[:50_000], payload.stdinText[:4000], now_ms()),
        )
    return {"ok": True}


@router.post("/quizzes/answer")
def log_quiz_answer(payload: QuizAnswerPayload, user: dict[str, Any] = Depends(require_current_user)):
    uid = user["id"]
    with get_conn() as conn:
        exists = conn.execute(
            "SELECT 1 FROM quiz_attempts WHERE user_id = ? AND question_id = ?",
            (uid, payload.questionId),
        ).fetchone()
        conn.execute(
            "INSERT INTO quiz_attempts (user_id, question_id, option_id, kc_id, is_correct, answered_at) VALUES (?, ?, ?, ?, ?, ?) ON CONFLICT(user_id, question_id) DO UPDATE SET option_id = excluded.option_id, is_correct = excluded.is_correct, answered_at = excluded.answered_at",
            (uid, payload.questionId, payload.optionId, payload.kcId, 1 if payload.isCorrect else 0, now_ms()),
        )
        kc = learning_repo.upsert_kc_mastery(conn, uid, payload.kcId, payload.isCorrect) if not exists else None
    return {"ok": True, "updatedKc": kc}


@router.post("/qa/wfe")
def log_wheat_failing_example(payload: WfePayload, user: Optional[dict[str, Any]] = Depends(get_current_user_optional)):
    uid_hash = hash_user_id_anonymized(user["id"]) if user else "anon"
    with get_conn() as conn:
        conn.execute(
            "INSERT INTO wheat_failing_examples (id, exercise_id, user_id_hash, assertion_json, created_at) VALUES (?, ?, ?, ?, ?)",
            (str(uuid.uuid4()), payload.exerciseId, uid_hash, payload.assertionJson[:2000], now_ms()),
        )
    return {"ok": True}
