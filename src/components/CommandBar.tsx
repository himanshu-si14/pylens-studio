import { useEffect, useState } from 'react';
import { pyodideClient, type RuntimeStatus } from '../runtime/pyodideClient';
import { useStudioStore } from '../store/useStudioStore';
import type { RouteView } from '../types/schema';
import { BrandLensIcon, MoonIcon, SlidersIcon, SunIcon } from './Icons';

const NAV_ITEMS: Array<{ id: RouteView; label: string }> = [
  { id: 'overview', label: 'Home' },
  { id: 'workbench', label: 'Workbench' },
  { id: 'flowchart', label: 'Flowchart' },
  { id: 'visualizers', label: 'DS & Algo' },
  { id: 'curriculum', label: 'Learn' },
  { id: 'projects', label: 'Projects' },
  { id: 'assessments', label: 'Exams' },
  { id: 'mastery', label: 'Mastery' },
];

export function CommandBar() {
  const route = useStudioStore((s) => s.route);
  const setRoute = useStudioStore((s) => s.setRoute);
  const openAuth = useStudioStore((s) => s.openAuth);
  const theme = useStudioStore((s) => s.theme);
  const toggleTheme = useStudioStore((s) => s.toggleTheme);
  const setSettingsOpen = useStudioStore((s) => s.setSettingsOpen);
  const fsrsCards = useStudioStore((s) => s.fsrsCards);
  const user = useStudioStore((s) => s.user);
  const syncState = useStudioStore((s) => s.syncState);
  const backendHealth = useStudioStore((s) => s.backendHealth);

  const [runtime, setRuntime] = useState<RuntimeStatus>(() => pyodideClient.getStatus());

  useEffect(() => pyodideClient.subscribe(setRuntime), []);

  const dueCount = Object.values(fsrsCards).filter((c) => c.dueAt <= Date.now()).length;

  const statusLabel =
    runtime.state === 'ready' || runtime.state === 'completed'
      ? `Py ${runtime.pythonVersion ?? '3.14'}`
      : runtime.state === 'loading'
        ? 'Booting'
        : runtime.state === 'running'
          ? 'Running'
          : runtime.state === 'error' || runtime.state === 'failed'
            ? 'Error'
            : 'Pyodide';

  const initials = user
    ? user.name
        .split(' ')
        .map((w) => w[0])
        .join('')
        .slice(0, 2)
        .toUpperCase()
    : '';

  return (
    <header className="command-bar">
      <div className="command-bar-left">
        <button
          type="button"
          className="brand-btn"
          onClick={() => setRoute('overview')}
          aria-label="PyLens Studio Home"
        >
          <span className="brand-mark-box" aria-hidden="true">
            <BrandLensIcon size={16} />
          </span>
          <span>PyLens</span>
          <span className="brand-suffix desktop-only">Studio</span>
        </button>

        <nav className="primary-nav" aria-label="Primary navigation">
          {NAV_ITEMS.map((item) => (
            <button
              key={item.id}
              type="button"
              className="nav-tab"
              aria-current={route === item.id ? 'page' : undefined}
              onClick={() => {
                if (item.id === 'workbench' || item.id === 'projects' || item.id === 'flowchart') {
                  pyodideClient.warmup();
                }
                setRoute(item.id);
              }}
            >
              <span>{item.label}</span>
              {item.id === 'mastery' && dueCount > 0 && (
                <span className="nav-due-dot tnum" aria-label={`${dueCount} reviews due`}>
                  {dueCount}
                </span>
              )}
            </button>
          ))}
        </nav>
      </div>

      <div className="command-bar-right">
        <div
          className="runtime-pill desktop-only"
          title={`${runtime.detail} · DB: ${syncState}`}
        >
          <span className="status-dot" data-state={runtime.state} aria-hidden="true" />
          <span className="mono">{statusLabel}</span>
        </div>

        <button
          type="button"
          className="runtime-pill desktop-only ai-status-pill"
          data-active={backendHealth?.aiTutorConfigured ? 'true' : 'false'}
          onClick={() => {
            useStudioStore.getState().setProseMode('tutor');
            setRoute('workbench');
          }}
          title={
            backendHealth?.aiTutorConfigured
              ? 'Live Gemini AI Tutor connected — click to open in Workbench'
              : 'AI Tutor not configured'
          }
        >
          <span className="ai-dot" aria-hidden="true" />
          <span>{backendHealth?.aiTutorConfigured ? 'AI Live' : 'AI'}</span>
        </button>

        {user ? (
          <button
            type="button"
            className="avatar-pill"
            onClick={() => setRoute('account')}
            aria-label={`Open account profile for ${user.name}`}
          >
            <span className="avatar-circle" aria-hidden="true">{initials}</span>
            <span className="desktop-only">{user.name.split(' ')[0]}</span>
          </button>
        ) : (
          <div className="flex-row" style={{ gap: 6 }}>
            <button
              type="button"
              className="btn btn-sm btn-ghost desktop-only"
              onClick={() => openAuth('signin')}
            >
              Sign In
            </button>
            <button
              type="button"
              className="btn btn-sm btn-primary"
              onClick={() => openAuth('signup')}
            >
              Sign Up
            </button>
          </div>
        )}

        <button
          type="button"
          className="btn btn-icon"
          onClick={toggleTheme}
          aria-label={theme === 'dark' ? 'Switch to light Mineral Paper theme' : 'Switch to dark Instrument Slate theme'}
          title={theme === 'dark' ? 'Light theme' : 'Dark theme'}
        >
          {theme === 'dark' ? <SunIcon size={15} /> : <MoonIcon size={15} />}
        </button>

        <button
          type="button"
          className="btn btn-icon"
          onClick={() => setSettingsOpen(true)}
          aria-label="Open reading, typography, and workspace settings"
          title="Settings"
        >
          <SlidersIcon size={15} />
        </button>
      </div>
    </header>
  );
}
