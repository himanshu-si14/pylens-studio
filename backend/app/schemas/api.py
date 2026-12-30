"""Pydantic v2 request DTO schemas."""
from __future__ import annotations

from typing import Optional
from pydantic import BaseModel, Field


class SignupPayload(BaseModel):
    name: str = Field(min_length=2, max_length=80)
    email: str = Field(min_length=5, max_length=160)
    password: str = Field(min_length=8, max_length=128)


class SigninPayload(BaseModel):
    email: str = Field(min_length=5, max_length=160)
    password: str = Field(min_length=1, max_length=128)


class PreferencesPayload(BaseModel):
    theme: Optional[str] = None
    fontMode: Optional[str] = None
    codeSize: Optional[int] = Field(default=None, ge=13, le=24)
    keywordMode: Optional[bool] = None
    fastTrack: Optional[bool] = None
    fsrsTargetRetention: Optional[float] = Field(default=None, ge=0.75, le=0.95)


class PracticeEventPayload(BaseModel):
    workspaceKey: str = Field(min_length=1, max_length=120)
    exerciseId: Optional[str] = Field(default=None, max_length=120)
    rung: Optional[int] = Field(default=None, ge=1, le=4)
    code: str = Field(max_length=50_000)
    passed: bool
    errorClass: Optional[str] = Field(default=None, max_length=80)
    durationMs: Optional[float] = Field(default=0.0, ge=0.0, le=300_000.0)
    kcIds: list[str] = Field(default_factory=list, max_length=20)
    solved: bool = False


class SnapshotPayload(BaseModel):
    workspaceKey: str = Field(min_length=1, max_length=120)
    code: str = Field(max_length=50_000)
    isGreen: bool
    label: str = Field(max_length=120)
    errorType: Optional[str] = Field(default=None, max_length=80)


class DraftPayload(BaseModel):
    workspaceKey: str = Field(min_length=1, max_length=120)
    code: str = Field(max_length=50_000)
    stdinText: str = Field(default="", max_length=4_000)


class QuizAnswerPayload(BaseModel):
    questionId: str = Field(min_length=1, max_length=80)
    optionId: str = Field(min_length=1, max_length=20)
    kcId: str = Field(min_length=1, max_length=80)
    isCorrect: bool


class FsrsRatePayload(BaseModel):
    rating: int = Field(ge=1, le=4)


class ExamSubmitPayload(BaseModel):
    code: str = Field(max_length=50_000)
    mcqAnswers: dict[str, str] = Field(default_factory=dict)
    clientStdout: Optional[str] = Field(default=None, max_length=10_000)
    clientOk: Optional[bool] = None


class WfePayload(BaseModel):
    exerciseId: str = Field(min_length=1, max_length=120)
    assertionJson: str = Field(max_length=4_000)


class ErrorOutcomePayload(BaseModel):
    errorFamily: str = Field(min_length=1, max_length=80)
    resolved: bool


class SyncBatchPayload(BaseModel):
    solvedExercises: list[str] = Field(default_factory=list, max_length=200)
    quizAnswers: list[QuizAnswerPayload] = Field(default_factory=list, max_length=200)
    drafts: dict[str, str] = Field(default_factory=dict)


class TutorAskPayload(BaseModel):
    mode: str = Field(default="explain-code", max_length=40)
    level: str = Field(default="beginner", max_length=20)
    code: str = Field(default="", max_length=20_000)
    selectedCode: Optional[str] = Field(default=None, max_length=4_000)
    compareCode: Optional[str] = Field(default=None, max_length=8_000)
    question: Optional[str] = Field(default=None, max_length=1_200)
    executionStatus: str = Field(default="idle", max_length=24)
    currentLine: Optional[int] = Field(default=None, ge=1, le=5000)
    stdout: Optional[str] = Field(default=None, max_length=4_000)
    traceback: Optional[str] = Field(default=None, max_length=4_000)
    variableSnapshot: Optional[list[dict]] = Field(default=None, max_length=40)
    callStack: Optional[list[str]] = Field(default=None, max_length=20)
