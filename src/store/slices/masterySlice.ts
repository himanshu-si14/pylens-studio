import type { StateCreator } from 'zustand';
import { CHAPTERS } from '../../data/chapters';
import { apiClient } from '../../services/apiClient';
import { createInitialFsrsCard, reviewFsrsCard } from '../../services/fsrs';
import { initialErrorFamilyMastery, updateSingleKcMastery } from '../../services/pfa';
import type { FsrsCardState, KcMasteryState } from '../../types/schema';
import type { MasterySlice, StudioState } from '../types';

const ALL_KCS = CHAPTERS.flatMap((c) => c.kcs);
const KC_MAP = new Map(ALL_KCS.map((k) => [k.kcId, k]));

export function buildInitialCards(): Record<string, FsrsCardState> {
  const out: Record<string, FsrsCardState> = {};
  for (const ch of CHAPTERS) {
    for (const card of ch.mnemonicCards) {
      out[card.id] = createInitialFsrsCard(card.id, card.kcId, ch.chapterId, -60_000);
    }
  }
  return out;
}

export function buildInitialKcMastery(): Record<string, KcMasteryState> {
  const out: Record<string, KcMasteryState> = {};
  for (const kc of ALL_KCS) {
    out[kc.kcId] = {
      kcId: kc.kcId,
      successCount: 0,
      failureCount: 0,
      pfaLogit: kc.beta,
      pfaProb: Number((1 / (1 + Math.exp(-kc.beta))).toFixed(3)),
    };
  }
  return out;
}

export const createMasterySlice: StateCreator<StudioState, [], [], MasterySlice> = (set, get) => ({
  predictPassed: {},
  completedLessons: {},
  solvedExercises: {},
  kcMastery: buildInitialKcMastery(),
  fsrsCards: buildInitialCards(),
  errorMastery: initialErrorFamilyMastery(),
  effortGate: {},
  quizAnswers: {},
  parsonsAttempts: {},

  markPredictPassed: (gateId) =>
    set((s) => ({ predictPassed: { ...s.predictPassed, [gateId]: true } })),

  toggleLessonComplete: (chapterId) =>
    set((s) => ({
      completedLessons: {
        ...s.completedLessons,
        [chapterId]: !s.completedLessons[chapterId],
      },
    })),

  recordKcAttempt: (kcId, passed) =>
    set((s) => {
      const kc = KC_MAP.get(kcId);
      if (!kc) return s;
      return { kcMastery: { ...s.kcMastery, [kcId]: updateSingleKcMastery(kc, s.kcMastery[kcId], passed) } };
    }),

  markExerciseSolved: (exerciseId, kcIds) => {
    set((s) => {
      const nextKc = { ...s.kcMastery };
      for (const kcId of kcIds) {
        const kc = KC_MAP.get(kcId);
        if (kc) nextKc[kcId] = updateSingleKcMastery(kc, nextKc[kcId], true);
      }
      return { solvedExercises: { ...s.solvedExercises, [exerciseId]: true }, kcMastery: nextKc };
    });
    if (get().user) {
      apiClient
        .logPracticeEvent({
          workspaceKey: exerciseId,
          exerciseId,
          rung: get().activeRung,
          code: get().draftCodeByKey[`${exerciseId}-r${get().activeRung}`] ?? '',
          passed: true,
          kcIds,
          solved: true,
        })
        .then((res) => {
          set((s) => {
            const merged = { ...s.kcMastery };
            for (const u of res.updatedKcs) merged[u.kcId] = u;
            return { kcMastery: merged, syncState: 'synced' };
          });
        })
        .catch(() => {});
    }
  },

  rateFsrsCard: (cardId, rating) => {
    set((s) => {
      const existing = s.fsrsCards[cardId];
      if (!existing) return s;
      return { fsrsCards: { ...s.fsrsCards, [cardId]: reviewFsrsCard(existing, rating, s.fsrsTargetRetention) } };
    });
    if (get().user) {
      apiClient
        .rateFsrsCard(cardId, rating)
        .then((serverCard) => {
          set((s) => ({ fsrsCards: { ...s.fsrsCards, [cardId]: serverCard }, syncState: 'synced' }));
        })
        .catch(() => {});
    }
  },

  recordErrorOutcome: (family, resolved) => {
    set((s) => {
      const cur = s.errorMastery[family] ?? 0.25;
      const next = Math.min(0.98, Math.max(0.05, Number((cur + (resolved ? 0.14 : -0.04)).toFixed(2))));
      return { errorMastery: { ...s.errorMastery, [family]: next } };
    });
    if (get().user) {
      apiClient
        .updateErrorMastery(family, resolved)
        .then((res) => {
          set((s) => ({ errorMastery: { ...s.errorMastery, [family]: res.mastery } }));
        })
        .catch(() => {});
    }
  },

  recordEffort: (key, partial) =>
    set((s) => {
      const prev = s.effortGate[key] ?? { ranCode: false, ranQa: false, hypothesis: '' };
      return { effortGate: { ...s.effortGate, [key]: { ...prev, ...partial } } };
    }),

  answerQuiz: (questionId, optionId, kcId, correct) => {
    set((s) => {
      const kc = KC_MAP.get(kcId);
      const nextMastery = { ...s.kcMastery };
      if (kc && !s.quizAnswers[questionId]) {
        nextMastery[kcId] = updateSingleKcMastery(kc, nextMastery[kcId], correct);
      }
      return { quizAnswers: { ...s.quizAnswers, [questionId]: optionId }, kcMastery: nextMastery };
    });
    if (get().user) {
      apiClient
        .logQuizAnswer(questionId, optionId, kcId, correct)
        .then((res) => {
          if (res.updatedKc) set((s) => ({ kcMastery: { ...s.kcMastery, [kcId]: res.updatedKc! } }));
        })
        .catch(() => {});
    }
  },

  bumpParsonsAttempt: (exerciseId) =>
    set((s) => ({ parsonsAttempts: { ...s.parsonsAttempts, [exerciseId]: (s.parsonsAttempts[exerciseId] ?? 0) + 1 } })),

  resetAllProgress: () =>
    set({
      predictPassed: {},
      completedLessons: {},
      solvedExercises: {},
      kcMastery: buildInitialKcMastery(),
      fsrsCards: buildInitialCards(),
      errorMastery: initialErrorFamilyMastery(),
      snapshots: [],
      recentFails: [],
      ruminatePrompt: null,
      effortGate: {},
      quizAnswers: {},
      parsonsAttempts: {},
      draftCodeByKey: {},
      stdinByKey: {},
    }),
});
