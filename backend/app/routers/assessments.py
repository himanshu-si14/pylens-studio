"""Authoritative summative exam grading router."""
from __future__ import annotations

import uuid
from typing import Any

from fastapi import APIRouter, Depends, HTTPException

from ..core.security import require_current_user, sign_receipt
from ..db.connection import get_conn, now_ms
from ..schemas.api import ExamSubmitPayload
from ..services.grader import grade_submission

router = APIRouter(prefix="/api/assessments", tags=["assessments"])


@router.post("/{exam_id}/submit")
def submit_exam(exam_id: str, payload: ExamSubmitPayload, user: dict[str, Any] = Depends(require_current_user)):
    result = grade_submission(
        exam_id,
        payload.code,
        payload.mcqAnswers,
        client_stdout=payload.clientStdout,
        client_ok=payload.clientOk,
    )
    if not result.get("ok"):
        raise HTTPException(status_code=400, detail=result.get("error", "Invalid submission"))

    receipt_id = str(uuid.uuid4())
    ts = now_ms()
    execution_mode = result.get("executionMode", "server-ast-only")
    sig_payload = (
        f"{receipt_id}:{user['id']}:{exam_id}:"
        f"{result['mcqCorrect']}/{result['mcqTotal']}:{result['codePassed']}:{result['astPassed']}:{execution_mode}:{ts}"
    )
    signature = sign_receipt(sig_payload)

    with get_conn() as conn:
        conn.execute(
            """
            INSERT INTO exam_receipts
            (id, user_id, exam_id, mcq_correct, mcq_total, code_passed, ast_passed, stdout_preview, signature, execution_mode, created_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                receipt_id, user["id"], exam_id,
                result["mcqCorrect"], result["mcqTotal"],
                1 if result["codePassed"] else 0,
                1 if result["astPassed"] else 0,
                (result["stdout"] or "")[:1000],
                signature[:24],
                execution_mode,
                ts,
            ),
        )

    return {**result, "receiptId": receipt_id, "signature": signature[:24], "gradedAt": ts}
