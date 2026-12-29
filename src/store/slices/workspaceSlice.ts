import type { StateCreator } from 'zustand';
import { CHAPTERS } from '../../data/chapters';
import { apiClient } from '../../services/apiClient';
import type { RetreatSnapshot } from '../../types/schema';
import type { RecentFailEntry, StudioState, WorkspaceSlice } from '../types';

const draftTimers = new Map<string, number>();

function editDistanceApprox(a: string, b: string): number {
  if (a === b) return 0;
  const lenDiff = Math.abs(a.length - b.length);
  if (lenDiff > 6) return lenDiff;
  let diffs = lenDiff;
  const minLen = Math.min(a.length, b.length);
  for (let i = 0; i < minLen; i++) {
    if (a[i] !== b[i]) diffs++;
    if (diffs > 6) return diffs;
  }
  return diffs;
}

export const createWorkspaceSlice: StateCreator<StudioState, [], [], WorkspaceSlice> = (set, get) => ({
  chapterId: 3,
  exerciseId: null,
  activeLens: 'A',
  proseMode: 'lesson',
  activeRung: 1,
  activeProjectSlug: 'pagerank-visualizer',
  draftCodeByKey: {},
  stdinByKey: {},
  snapshots: [],
  recentFails: [],
  ruminatePrompt: null,

  openChapter: (chapterId, exerciseId = null) => {
    const ch = CHAPTERS.find((c) => c.chapterId === chapterId) ?? CHAPTERS[0];
    set({
      route: 'workbench',
      chapterId: ch.chapterId,
      exerciseId,
      activeLens: ch.defaultLens,
      proseMode: exerciseId ? 'practice' : 'lesson',
      ruminatePrompt: null,
    });
  },
  setActiveExercise: (exerciseId) => set({ exerciseId, ruminatePrompt: null }),
  setActiveLens: (activeLens) => set({ activeLens }),
  setProseMode: (proseMode) => set({ proseMode }),
  setActiveRung: (activeRung) => set({ activeRung }),
  setActiveProjectSlug: (activeProjectSlug) => set({ activeProjectSlug }),

  setDraftCode: (key, code) => {
    set((s) => ({ draftCodeByKey: { ...s.draftCodeByKey, [key]: code } }));
    if (get().user) {
      const prev = draftTimers.get(key);
      if (prev) window.clearTimeout(prev);
      const tid = window.setTimeout(() => {
        apiClient.saveDraft(key, code, get().stdinByKey[key] ?? '').catch(() => {});
      }, 900);
      draftTimers.set(key, tid);
    }
  },

  setStdin: (key, stdin) => {
    set((s) => ({ stdinByKey: { ...s.stdinByKey, [key]: stdin } }));
    if (get().user) {
      apiClient.saveDraft(key, get().draftCodeByKey[key] ?? '', stdin).catch(() => {});
    }
  },

  addSnapshot: (snap) => {
    const entry: RetreatSnapshot = {
      ...snap,
      id: `snap-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      createdAt: Date.now(),
    };
    set((s) => {
      const sameKey = s.snapshots.filter((x) => x.workspaceKey === snap.workspaceKey).slice(-14);
      const others = s.snapshots.filter((x) => x.workspaceKey !== snap.workspaceKey);
      return { snapshots: [...others, ...sameKey, entry] };
    });
    if (get().user) apiClient.saveSnapshot(snap).catch(() => {});
  },

  recordRunAttempt: (code, errorType) => {
    const now = Date.now();
    const state = get();
    if (!errorType) {
      set({ recentFails: [], ruminatePrompt: null });
      return;
    }
    const windowed = state.recentFails.filter((f) => now - f.ts < 60_000);
    const entry: RecentFailEntry = {
      ts: now,
      errorType,
      codeLen: code.length,
      codeSample: code.slice(0, 600),
    };
    const updated = [...windowed, entry].slice(-8);
    const matching = updated.filter((f) => f.errorType === errorType);
    const tinyEdits =
      matching.length >= 4 &&
      matching.slice(-3).every((f, idx, arr) => {
        if (idx === 0) return true;
        return editDistanceApprox(f.codeSample, arr[idx - 1].codeSample) <= 3;
      });
    set({
      recentFails: updated,
      ruminatePrompt: tinyEdits
        ? `Ruminate Prompt: ${errorType} fired ${matching.length} times in 60s with minimal edits. Step back in the Glass Interpreter or apply Chapter 5 debugging by bisection.`
        : state.ruminatePrompt,
    });
  },

  dismissRuminatePrompt: () => set({ ruminatePrompt: null }),
});
