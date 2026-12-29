import type { StateCreator } from 'zustand';
import { apiClient } from '../../services/apiClient';
import type { AuthSlice, StudioState } from '../types';

export const createAuthSlice: StateCreator<StudioState, [], [], AuthSlice> = (set, get) => ({
  user: null,
  backendHealth: null,
  syncState: 'guest',
  recentSubmissions: [],
  examReceipts: [],

  hydrateFromBackend: async () => {
    const health = await apiClient.health();
    if (!health) {
      set({ backendHealth: null, syncState: 'offline' });
      return;
    }
    set({ backendHealth: health });
    try {
      const auth = await apiClient.me();
      if (!auth.authenticated || !auth.user) {
        set({ user: null, syncState: 'guest' });
        return;
      }
      const remote = await apiClient.getState();
      set((s) => ({
        user: remote.user,
        syncState: 'synced',
        theme: remote.user.preferences.theme,
        fontMode: remote.user.preferences.fontMode,
        codeSize: remote.user.preferences.codeSize,
        keywordMode: remote.user.preferences.keywordMode,
        fastTrack: remote.user.preferences.fastTrack,
        fsrsTargetRetention: remote.user.preferences.fsrsTargetRetention,
        kcMastery: { ...s.kcMastery, ...remote.kcMastery },
        errorMastery: { ...s.errorMastery, ...remote.errorMastery },
        fsrsCards: { ...s.fsrsCards, ...remote.fsrsCards },
        solvedExercises: { ...s.solvedExercises, ...remote.solvedExercises },
        quizAnswers: { ...s.quizAnswers, ...remote.quizAnswers },
        snapshots: remote.snapshots.length > 0 ? remote.snapshots : s.snapshots,
        draftCodeByKey: { ...s.draftCodeByKey, ...remote.draftCodeByKey },
        stdinByKey: { ...s.stdinByKey, ...remote.stdinByKey },
        recentSubmissions: remote.recentSubmissions,
        examReceipts: remote.examReceipts,
      }));
    } catch {
      set({ user: null, syncState: 'guest' });
    }
  },

  signInUser: async (email, password) => {
    set({ syncState: 'syncing' });
    const { user } = await apiClient.signin(email, password);
    const cur = get();
    try {
      await apiClient.syncBatch({
        solvedExercises: Object.keys(cur.solvedExercises),
        quizAnswers: [],
        drafts: cur.draftCodeByKey,
      });
    } catch {
      // non-fatal merge
    }
    const remote = await apiClient.getState();
    const health = await apiClient.health();
    set({
      user,
      backendHealth: health,
      syncState: 'synced',
      theme: user.preferences.theme,
      fontMode: user.preferences.fontMode,
      codeSize: user.preferences.codeSize,
      keywordMode: user.preferences.keywordMode,
      fastTrack: user.preferences.fastTrack,
      fsrsTargetRetention: user.preferences.fsrsTargetRetention,
      kcMastery: { ...cur.kcMastery, ...remote.kcMastery },
      errorMastery: { ...cur.errorMastery, ...remote.errorMastery },
      fsrsCards: { ...cur.fsrsCards, ...remote.fsrsCards },
      solvedExercises: remote.solvedExercises,
      quizAnswers: remote.quizAnswers,
      snapshots: remote.snapshots,
      draftCodeByKey: { ...cur.draftCodeByKey, ...remote.draftCodeByKey },
      stdinByKey: { ...cur.stdinByKey, ...remote.stdinByKey },
      recentSubmissions: remote.recentSubmissions,
      examReceipts: remote.examReceipts,
      route: 'workbench',
    });
    get().pushToast(`Signed in as ${user.name}. Progress synced to SQLite.`, 'success');
  },

  signUpUser: async (name, email, password) => {
    set({ syncState: 'syncing' });
    const { user } = await apiClient.signup(name, email, password);
    const cur = get();
    try {
      await apiClient.syncBatch({
        solvedExercises: Object.keys(cur.solvedExercises),
        quizAnswers: [],
        drafts: cur.draftCodeByKey,
      });
    } catch {
      // non-fatal merge
    }
    const remote = await apiClient.getState();
    const health = await apiClient.health();
    set({
      user,
      backendHealth: health,
      syncState: 'synced',
      kcMastery: { ...cur.kcMastery, ...remote.kcMastery },
      errorMastery: { ...cur.errorMastery, ...remote.errorMastery },
      fsrsCards: { ...cur.fsrsCards, ...remote.fsrsCards },
      solvedExercises: remote.solvedExercises,
      quizAnswers: remote.quizAnswers,
      recentSubmissions: remote.recentSubmissions,
      examReceipts: remote.examReceipts,
      route: 'workbench',
    });
    get().pushToast(`Welcome, ${user.name}! Your account is ready and synced.`, 'success');
  },

  signOutUser: async () => {
    await apiClient.signout();
    set({
      user: null,
      syncState: get().backendHealth ? 'guest' : 'offline',
      recentSubmissions: [],
      examReceipts: [],
      route: 'overview',
    });
    get().pushToast('Signed out. Local guest practice remains available.', 'info');
  },
});
