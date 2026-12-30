import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { createAuthSlice } from './slices/authSlice';
import { createMasterySlice } from './slices/masterySlice';
import { createUiSlice } from './slices/uiSlice';
import { createWorkspaceSlice } from './slices/workspaceSlice';
import type { StudioState } from './types';

export type { StudioState, ToastItem } from './types';
export { PRESET_RATIOS } from './types';

/**
 * Unified Zustand Store composed from four domain slices (ui, auth, workspace, mastery).
 * Persists only durable user/learning state; transient UI (toasts, syncState, recentFails) stays in memory.
 */
export const useStudioStore = create<StudioState>()(
  persist(
    (...a) => ({
      ...createUiSlice(...a),
      ...createAuthSlice(...a),
      ...createWorkspaceSlice(...a),
      ...createMasterySlice(...a),
    }),
    {
      name: 'pylens-studio-v2',
      version: 3,
      migrate: (persistedState: unknown, version: number) => {
        const st = (persistedState ?? {}) as Record<string, unknown>;
        // One-time visual upgrade migration: adopt the new dark-first developer tool theme
        if (version < 3) {
          return { ...st, theme: 'dark' };
        }
        return st;
      },
      partialize: (s) => ({
        chapterId: s.chapterId,
        layoutPreset: s.layoutPreset,
        paneRatios: s.paneRatios,
        theme: s.theme,
        fontMode: s.fontMode,
        codeSize: s.codeSize,
        keywordMode: s.keywordMode,
        fastTrack: s.fastTrack,
        fsrsTargetRetention: s.fsrsTargetRetention,
        predictPassed: s.predictPassed,
        completedLessons: s.completedLessons,
        solvedExercises: s.solvedExercises,
        kcMastery: s.kcMastery,
        fsrsCards: s.fsrsCards,
        errorMastery: s.errorMastery,
        snapshots: s.snapshots,
        quizAnswers: s.quizAnswers,
        parsonsAttempts: s.parsonsAttempts,
        draftCodeByKey: s.draftCodeByKey,
        stdinByKey: s.stdinByKey,
        effortGate: s.effortGate,
      }),
    }
  )
);
