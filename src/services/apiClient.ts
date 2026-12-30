/**
 * PyLens Studio — Typed REST Client for FastAPI + SQLite Backend.
 * Supports HTTP-only cookies AND Bearer tokens with seamless guest-mode fallback
 * if the backend server isn't currently running.
 */
import type {
  ErrorFamily,
  FontMode,
  FsrsCardState,
  KcMasteryState,
  RetreatSnapshot,
  ThemeMode,
} from '../types/schema';

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  role: string;
  createdAt: number;
  preferences: {
    theme: ThemeMode;
    fontMode: FontMode;
    codeSize: number;
    keywordMode: boolean;
    fastTrack: boolean;
    fsrsTargetRetention: number;
  };
}

export interface SubmissionRecord {
  id: string;
  workspace_key: string;
  exercise_id: string | null;
  passed: number;
  error_class: string | null;
  duration_ms: number;
  created_at: number;
}

export interface ExamReceiptRecord {
  id: string;
  exam_id: string;
  mcq_correct: number;
  mcq_total: number;
  code_passed: number;
  ast_passed: number;
  stdout_preview: string;
  signature: string;
  execution_mode?: string;
  created_at: number;
}

export interface RemoteWorkspaceState {
  user: AuthUser;
  kcMastery: Record<string, KcMasteryState>;
  errorMastery: Record<ErrorFamily, number>;
  fsrsCards: Record<string, FsrsCardState>;
  solvedExercises: Record<string, boolean>;
  quizAnswers: Record<string, string>;
  snapshots: RetreatSnapshot[];
  draftCodeByKey: Record<string, string>;
  stdinByKey: Record<string, string>;
  recentSubmissions: SubmissionRecord[];
  examReceipts: ExamReceiptRecord[];
}

export interface HealthInfo {
  ok: boolean;
  engine: string;
  sqliteVersion: string;
  dbFile: string;
  signingSecretConfigured?: boolean;
  aiTutorConfigured?: boolean;
  stats: { users: number; submissions: number; examReceipts: number };
}

export interface TutorStatusInfo {
  configured: boolean;
  provider: string | null;
  model: string | null;
  modes: Array<{ id: string; label: string }>;
  requiredEnvVars: string[];
}

export interface TutorReply {
  ok: boolean;
  provider: string;
  model: string;
  mode: string;
  summary: string;
  explanation: string;
  steps: string[];
  suggestedCode: string | null;
}

const TOKEN_KEY = 'pylens-auth-token';

function getStoredToken(): string | null {
  try {
    return localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

export function setStoredToken(token: string | null) {
  try {
    if (token) localStorage.setItem(TOKEN_KEY, token);
    else localStorage.removeItem(TOKEN_KEY);
  } catch {
    // ignore storage errors
  }
}

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const token = getStoredToken();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...((init.headers as Record<string, string>) ?? {}),
  };
  if (token) headers.Authorization = `Bearer ${token}`;

  const res = await fetch(path, {
    ...init,
    headers,
    credentials: 'include',
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const rawDetail = (data as { detail?: unknown }).detail;
    const detail =
      typeof rawDetail === 'string'
        ? rawDetail
        : rawDetail && typeof rawDetail === 'object' && 'message' in rawDetail
          ? String((rawDetail as { message: unknown }).message)
          : `Request failed (${res.status})`;
    throw new Error(detail);
  }
  return data as T;
}

export const apiClient = {
  async health(): Promise<HealthInfo | null> {
    try {
      return await request<HealthInfo>('/api/health');
    } catch {
      return null;
    }
  },

  async signup(name: string, email: string, password: string): Promise<{ user: AuthUser; token: string }> {
    const out = await request<{ user: AuthUser; token: string }>('/api/auth/signup', {
      method: 'POST',
      body: JSON.stringify({ name, email, password }),
    });
    setStoredToken(out.token);
    return out;
  },

  async signin(email: string, password: string): Promise<{ user: AuthUser; token: string }> {
    const out = await request<{ user: AuthUser; token: string }>('/api/auth/signin', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
    setStoredToken(out.token);
    return out;
  },

  async signout(): Promise<void> {
    try {
      await request('/api/auth/signout', { method: 'POST' });
    } finally {
      setStoredToken(null);
    }
  },

  async me(): Promise<{ authenticated: boolean; user: AuthUser | null }> {
    return request('/api/auth/me');
  },

  async getState(): Promise<RemoteWorkspaceState> {
    return request('/api/state');
  },

  async syncBatch(payload: {
    solvedExercises: string[];
    quizAnswers: Array<{ questionId: string; optionId: string; kcId: string; isCorrect: boolean }>;
    drafts: Record<string, string>;
  }): Promise<void> {
    await request('/api/practice/sync-batch', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  async updatePreferences(partial: Partial<AuthUser['preferences']>): Promise<{ user: AuthUser }> {
    return request('/api/auth/preferences', {
      method: 'PATCH',
      body: JSON.stringify(partial),
    });
  },

  async logPracticeEvent(payload: {
    workspaceKey: string;
    exerciseId?: string | null;
    rung?: number | null;
    code: string;
    passed: boolean;
    errorClass?: string | null;
    durationMs?: number;
    kcIds?: string[];
    solved?: boolean;
  }): Promise<{ ok: boolean; submissionId: string; updatedKcs: KcMasteryState[] }> {
    return request('/api/practice/events', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  async updateErrorMastery(errorFamily: ErrorFamily, resolved: boolean): Promise<{ mastery: number }> {
    return request('/api/error-mastery', {
      method: 'POST',
      body: JSON.stringify({ errorFamily, resolved }),
    });
  },

  async saveSnapshot(payload: {
    workspaceKey: string;
    code: string;
    isGreen: boolean;
    label: string;
    errorType?: string;
  }): Promise<{ id: string; createdAt: number }> {
    return request('/api/snapshots', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  async saveDraft(workspaceKey: string, code: string, stdinText: string): Promise<void> {
    await request('/api/drafts', {
      method: 'PUT',
      body: JSON.stringify({ workspaceKey, code, stdinText }),
    });
  },

  async logQuizAnswer(questionId: string, optionId: string, kcId: string, isCorrect: boolean): Promise<{ updatedKc: KcMasteryState | null }> {
    return request('/api/quizzes/answer', {
      method: 'POST',
      body: JSON.stringify({ questionId, optionId, kcId, isCorrect }),
    });
  },

  async rateFsrsCard(cardId: string, rating: 1 | 2 | 3 | 4): Promise<FsrsCardState> {
    return request(`/api/reviews/${encodeURIComponent(cardId)}/rate`, {
      method: 'POST',
      body: JSON.stringify({ rating }),
    });
  },

  async submitExam(
    examId: string,
    code: string,
    mcqAnswers: Record<string, string>,
    clientProof?: { clientStdout: string; clientOk: boolean }
  ): Promise<{
    ok: boolean;
    examId: string;
    mcqCorrect: number;
    mcqTotal: number;
    codePassed: boolean;
    astPassed: boolean;
    astNotes: string[];
    stdout: string;
    serverExecuted?: boolean;
    executionMode?: string;
    receiptId: string;
    signature: string;
    gradedAt: number;
  }> {
    return request(`/api/assessments/${encodeURIComponent(examId)}/submit`, {
      method: 'POST',
      body: JSON.stringify({
        code,
        mcqAnswers,
        ...(clientProof ?? {}),
      }),
    });
  },

  async tutorStatus(): Promise<TutorStatusInfo> {
    return request<TutorStatusInfo>('/api/tutor/status');
  },

  async askTutor(payload: {
    mode: string;
    level: 'beginner' | 'intermediate' | 'advanced';
    code: string;
    selectedCode?: string;
    compareCode?: string;
    question?: string;
    executionStatus: string;
    currentLine?: number | null;
    stdout?: string;
    traceback?: string;
    variableSnapshot?: Array<Record<string, unknown>>;
    callStack?: string[];
  }): Promise<TutorReply> {
    return request<TutorReply>('/api/tutor/ask', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },
};
