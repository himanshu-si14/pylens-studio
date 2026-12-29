import type { StateCreator } from 'zustand';
import { apiClient } from '../../services/apiClient';
import type { ThemeMode } from '../../types/schema';
import { PRESET_RATIOS, type StudioState, type UiSlice } from '../types';

export const createUiSlice: StateCreator<StudioState, [], [], UiSlice> = (set, get) => ({
  route: 'overview',
  authMode: 'signin',
  layoutPreset: 'study',
  paneRatios: PRESET_RATIOS.study,
  mobilePane: 'learn',
  theme: 'light',
  fontMode: 'plex',
  codeSize: 15,
  keywordMode: true,
  fastTrack: false,
  fsrsTargetRetention: 0.9,
  settingsOpen: false,
  toasts: [],

  setRoute: (route) => set({ route }),
  openAuth: (authMode) => set({ route: 'auth', authMode }),

  pushToast: (message, tone = 'info') => {
    const id = `t-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    set((s) => ({ toasts: [...s.toasts.slice(-3), { id, message, tone }] }));
    window.setTimeout(() => {
      set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) }));
    }, 3800);
  },

  dismissToast: (id) => set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })),
  setMobilePane: (mobilePane) => set({ mobilePane }),
  applyPreset: (layoutPreset) => set({ layoutPreset, paneRatios: PRESET_RATIOS[layoutPreset] }),
  setPaneRatios: (paneRatios) => set({ paneRatios }),

  toggleTheme: () => {
    const next: ThemeMode = get().theme === 'light' ? 'dark' : 'light';
    set({ theme: next });
    if (get().user) apiClient.updatePreferences({ theme: next }).catch(() => {});
  },
  setFontMode: (fontMode) => {
    set({ fontMode });
    if (get().user) apiClient.updatePreferences({ fontMode }).catch(() => {});
  },
  setCodeSize: (size) => {
    const clamped = Math.min(24, Math.max(13, size));
    set({ codeSize: clamped });
    if (get().user) apiClient.updatePreferences({ codeSize: clamped }).catch(() => {});
  },
  setKeywordMode: (keywordMode) => {
    set({ keywordMode });
    if (get().user) apiClient.updatePreferences({ keywordMode }).catch(() => {});
  },
  setFastTrack: (fastTrack) => {
    set({ fastTrack });
    if (get().user) apiClient.updatePreferences({ fastTrack }).catch(() => {});
  },
  setFsrsTargetRetention: (r) => {
    const clamped = Math.min(0.93, Math.max(0.8, Number(r.toFixed(2))));
    set({ fsrsTargetRetention: clamped });
    if (get().user) apiClient.updatePreferences({ fsrsTargetRetention: clamped }).catch(() => {});
  },
  setSettingsOpen: (settingsOpen) => set({ settingsOpen }),
});
