import { useEffect, useState } from 'react';
import { pyodideClient } from '../runtime/pyodideClient';
import { useStudioStore } from '../store/useStudioStore';
import type { FontMode } from '../types/schema';
import { CrossIcon, RotateIcon } from './Icons';

export function SettingsDrawer() {
  const open = useStudioStore((s) => s.settingsOpen);
  const setOpen = useStudioStore((s) => s.setSettingsOpen);
  const fontMode = useStudioStore((s) => s.fontMode);
  const setFontMode = useStudioStore((s) => s.setFontMode);
  const codeSize = useStudioStore((s) => s.codeSize);
  const setCodeSize = useStudioStore((s) => s.setCodeSize);
  const keywordMode = useStudioStore((s) => s.keywordMode);
  const setKeywordMode = useStudioStore((s) => s.setKeywordMode);
  const fastTrack = useStudioStore((s) => s.fastTrack);
  const setFastTrack = useStudioStore((s) => s.setFastTrack);
  const fsrsRetention = useStudioStore((s) => s.fsrsTargetRetention);
  const setFsrsRetention = useStudioStore((s) => s.setFsrsTargetRetention);
  const resetAllProgress = useStudioStore((s) => s.resetAllProgress);
  const [confirmReset, setConfirmReset] = useState(false);

  useEffect(() => {
    if (!open) {
      setConfirmReset(false);
      return;
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, setOpen]);

  if (!open) return null;

  return (
    <div
      className="settings-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="settings-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) setOpen(false);
      }}
    >
      <div className="settings-drawer">
        <div className="pane-header">
          <span id="settings-title" className="eyebrow">
            Lab Preferences
          </span>
          <button
            type="button"
            className="btn btn-icon-sm btn-ghost"
            onClick={() => setOpen(false)}
            aria-label="Close settings drawer"
          >
            <CrossIcon size={15} />
          </button>
        </div>

        <div className="pane-body stack-lg" style={{ padding: 18 }}>
          <section className="stack-sm">
            <h3 className="eyebrow">Typography &amp; Accessibility</h3>
            <div>
              <label htmlFor="font-mode-select" className="field-label">
                Reading Typeface (Zero External CDNs)
              </label>
              <select
                id="font-mode-select"
                className="field-select"
                value={fontMode}
                onChange={(e) => setFontMode(e.target.value as FontMode)}
              >
                <option value="plex">IBM Plex Sans (Editorial Default)</option>
                <option value="lexend">Lexend (High-Legibility Self-Hosted)</option>
                <option value="opendyslexic">OpenDyslexic / Wide-Spacing Preset</option>
              </select>
            </div>

            <div>
              <label htmlFor="code-size-range" className="field-label flex-between">
                <span>CodeMirror 6 Size</span>
                <span className="mono tnum">{codeSize}px</span>
              </label>
              <input
                id="code-size-range"
                type="range"
                min={13}
                max={24}
                step={1}
                value={codeSize}
                onChange={(e) => setCodeSize(Number(e.target.value))}
                className="scrubber-range"
                style={{ width: '100%' }}
              />
              <p className="xs muted" style={{ margin: '4px 0 0' }}>
                Coding ligatures remain OFF so <code>==</code>, <code>!=</code>, <code>&lt;=</code>, and <code>&gt;=</code> always render as distinct two-character tokens.
              </p>
            </div>
          </section>

          <section className="stack-sm" style={{ borderTop: '1px solid var(--hairline)', paddingTop: 14 }}>
            <h3 className="eyebrow">Pedagogy Controls</h3>
            <label className="flex-row small" style={{ cursor: 'pointer' }}>
              <input
                type="checkbox"
                checked={keywordMode}
                onChange={(e) => setKeywordMode(e.target.checked)}
              />
              <span>Novice Keyword-vs-Variable Highlight Mode</span>
            </label>

            <label className="flex-row small" style={{ cursor: 'pointer' }}>
              <input
                type="checkbox"
                checked={fastTrack}
                onChange={(e) => setFastTrack(e.target.checked)}
              />
              <span>Fast-Track Mode (skip PRIMM Predict-Before-Run gates)</span>
            </label>

            <div>
              <label htmlFor="fsrs-ret-range" className="field-label flex-between">
                <span>FSRS Target Retention</span>
                <span className="mono tnum">{Math.round(fsrsRetention * 100)}%</span>
              </label>
              <input
                id="fsrs-ret-range"
                type="range"
                min={0.8}
                max={0.93}
                step={0.01}
                value={fsrsRetention}
                onChange={(e) => setFsrsRetention(Number(e.target.value))}
                className="scrubber-range"
                style={{ width: '100%' }}
              />
              <p className="xs muted" style={{ margin: '4px 0 0' }}>
                Recommended range: 80%–93% (default 90%). Values ≥ 95% nearly double review volume.
              </p>
            </div>
          </section>

          <section className="stack-sm" style={{ borderTop: '1px solid var(--hairline)', paddingTop: 14 }}>
            <h3 className="eyebrow">Workspace &amp; Runtime</h3>
            <div className="flex-row flex-wrap">
              <button
                type="button"
                className="btn btn-sm"
                onClick={() => pyodideClient.resetWorker()}
              >
                <RotateIcon size={13} />
                <span>Reset Pyodide Worker</span>
              </button>
              {!confirmReset ? (
                <button
                  type="button"
                  className="btn btn-sm btn-danger"
                  onClick={() => setConfirmReset(true)}
                >
                  Reset Local Progress
                </button>
              ) : (
                <div className="flex-row" role="alertdialog" aria-label="Confirm local progress reset">
                  <span className="xs" style={{ color: 'var(--status-error)', fontWeight: 600 }}>
                    Clear all local data?
                  </span>
                  <button
                    type="button"
                    className="btn btn-sm btn-danger"
                    onClick={() => {
                      resetAllProgress();
                      pyodideClient.resetWorker();
                      setConfirmReset(false);
                    }}
                  >
                    Confirm
                  </button>
                  <button
                    type="button"
                    className="btn btn-sm btn-ghost"
                    onClick={() => setConfirmReset(false)}
                  >
                    Cancel
                  </button>
                </div>
              )}
            </div>
          </section>

          <section className="stack-sm" style={{ borderTop: '1px solid var(--hairline)', paddingTop: 14 }}>
            <h3 className="eyebrow">About PyLens Studio</h3>
            <p className="xs secondary" style={{ margin: 0, lineHeight: 1.55 }}>
              © 2026 PyLens Studio. All lessons, interactive visualizers, synthetic datasets, exercises, projects, and assessments in this workspace are original PyLens Studio content powered by CPython 3.14 WebAssembly (Pyodide), FastAPI, and SQLite.
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}
