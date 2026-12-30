import type {
  AuthUser,
  ExamReceiptRecord,
  HealthInfo,
  SubmissionRecord,
} from '../services/apiClient';
import type { FsrsRating } from '../services/fsrs';
import type {
  ErrorFamily,
  FontMode,
  FsrsCardState,
  KcMasteryState,
  LayoutPreset,
  RetreatSnapshot,
  RouteView,
  ThemeMode,
} from '../types/schema';

export const PRESET_RATIOS: Record<LayoutPreset, [number, number, number]> = {
  study: [30, 35, 35],
  code: [0, 55, 45],
  read: [60, 40, 0],
  project: [20, 40, 40],
};

export interface ToastItem {
  id: string;
  message: string;
  tone: 'info' | 'success' | 'error';
}

export interface RecentFailEntry {
  ts: number;
  errorType: string;
  codeLen: number;
  codeSample: string;
}

export interface UiSlice {
  route: RouteView;
  authMode: 'signin' | 'signup';
  layoutPreset: LayoutPreset;
  paneRatios: [number, number, number];
  mobilePane: 'learn' | 'code' | 'visualize';
  theme: ThemeMode;
  fontMode: FontMode;
  codeSize: number;
  keywordMode: boolean;
  fastTrack: boolean;
  fsrsTargetRetention: number;
  settingsOpen: boolean;
  toasts: ToastItem[];

  setRoute: (route: RouteView) => void;
  openAuth: (mode: 'signin' | 'signup') => void;
  pushToast: (message: string, tone?: 'info' | 'success' | 'error') => void;
  dismissToast: (id: string) => void;
  setMobilePane: (pane: 'learn' | 'code' | 'visualize') => void;
  applyPreset: (preset: LayoutPreset) => void;
  setPaneRatios: (ratios: [number, number, number]) => void;
  toggleTheme: () => void;
  setFontMode: (mode: FontMode) => void;
  setCodeSize: (size: number) => void;
  setKeywordMode: (on: boolean) => void;
  setFastTrack: (on: boolean) => void;
  setFsrsTargetRetention: (r: number) => void;
  setSettingsOpen: (open: boolean) => void;
}

export interface AuthSlice {
  user: AuthUser | null;
  backendHealth: HealthInfo | null;
  syncState: 'guest' | 'syncing' | 'synced' | 'offline';
  recentSubmissions: SubmissionRecord[];
  examReceipts: ExamReceiptRecord[];

  hydrateFromBackend: () => Promise<void>;
  signInUser: (email: string, password: string) => Promise<void>;
  signUpUser: (name: string, email: string, password: string) => Promise<void>;
  signOutUser: () => Promise<void>;
}

export interface WorkspaceSlice {
  chapterId: number;
  exerciseId: string | null;
  activeLens: 'A' | 'B' | 'C' | 'D' | 'F';
  proseMode: 'lesson' | 'practice' | 'qa' | 'mentor' | 'tutor';
  activeRung: 1 | 2 | 3 | 4;
  activeProjectSlug: string;
  draftCodeByKey: Record<string, string>;
  stdinByKey: Record<string, string>;
  snapshots: RetreatSnapshot[];
  recentFails: RecentFailEntry[];
  ruminatePrompt: string | null;

  openChapter: (chapterId: number, exerciseId?: string | null) => void;
  setActiveExercise: (exerciseId: string | null) => void;
  setActiveLens: (lens: 'A' | 'B' | 'C' | 'D' | 'F') => void;
  setProseMode: (mode: 'lesson' | 'practice' | 'qa' | 'mentor' | 'tutor') => void;
  setActiveRung: (rung: 1 | 2 | 3 | 4) => void;
  setActiveProjectSlug: (slug: string) => void;
  setDraftCode: (key: string, code: string) => void;
  setStdin: (key: string, stdin: string) => void;
  addSnapshot: (snap: Omit<RetreatSnapshot, 'id' | 'createdAt'>) => void;
  recordRunAttempt: (code: string, errorType: string | null) => void;
  dismissRuminatePrompt: () => void;
}

export interface MasterySlice {
  predictPassed: Record<string, boolean>;
  completedLessons: Record<number, boolean>;
  solvedExercises: Record<string, boolean>;
  kcMastery: Record<string, KcMasteryState>;
  fsrsCards: Record<string, FsrsCardState>;
  errorMastery: Record<ErrorFamily, number>;
  effortGate: Record<string, { ranCode: boolean; ranQa: boolean; hypothesis: string }>;
  quizAnswers: Record<string, string>;
  parsonsAttempts: Record<string, number>;

  markPredictPassed: (gateId: string) => void;
  toggleLessonComplete: (chapterId: number) => void;
  recordKcAttempt: (kcId: string, passed: boolean) => void;
  markExerciseSolved: (exerciseId: string, kcIds: string[]) => void;
  rateFsrsCard: (cardId: string, rating: FsrsRating) => void;
  recordErrorOutcome: (family: ErrorFamily, resolved: boolean) => void;
  recordEffort: (key: string, partial: Partial<{ ranCode: boolean; ranQa: boolean; hypothesis: string }>) => void;
  answerQuiz: (questionId: string, optionId: string, kcId: string, correct: boolean) => void;
  bumpParsonsAttempt: (exerciseId: string) => void;
  resetAllProgress: () => void;
}

export type StudioState = UiSlice & AuthSlice & WorkspaceSlice & MasterySlice;
