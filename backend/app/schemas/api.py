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
    workspaceKey: str
    exerciseId: Optional[str] = None
    rung: Optional[int] = Field(default=None, ge=1, le=4)
    code: str
    passed: bool
    errorClass: Optional[str] = None
    durationMs: Optional[float] = 0.0
    kcIds: list[str] = Field(default_factory=list)
    solved: bool = False


class SnapshotPayload(BaseModel):
    workspaceKey: str
    code: str
    isGreen: bool
    label: str
    errorType: Optional[str] = None


class DraftPayload(BaseModel):
    workspaceKey: str
    code: str
    stdinText: str = ""


class QuizAnswerPayload(BaseModel):
    questionId: str
    optionId: str
    kcId: str
    isCorrect: bool


class FsrsRatePayload(BaseModel):
    rating: int = Field(ge=1, le=4)


class ExamSubmitPayload(BaseModel):
    code: str
    mcqAnswers: dict[str, str] = Field(default_factory=dict)


class WfePayload(BaseModel):
    exerciseId: str
    assertionJson: str


class ErrorOutcomePayload(BaseModel):
    errorFamily: str
    resolved: bool


class SyncBatchPayload(BaseModel):
    solvedExercises: list[str] = Field(default_factory=list)
    quizAnswers: list[QuizAnswerPayload] = Field(default_factory=list)
    drafts: dict[str, str] = Field(default_factory=dict)
