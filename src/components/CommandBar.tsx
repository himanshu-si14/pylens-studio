import { useEffect, useState } from 'react';
import { pyodideClient, type RuntimeStatus } from '../runtime/pyodideClient';
import { useStudioStore } from '../store/useStudioStore';
import type { RouteView } from '../types/schema';
import { BrandLensIcon, DatabaseIcon, MoonIcon, SlidersIcon, SunIcon } from './Icons';

const NAV_ITEMS: Array<{ id: RouteView; label: string }> = [
  { id: 'overview', label: 'Home' },
  { id: 'workbench', label: 'Workbench' },
  { id: 'flowchart', label: 'Flowchart' },
  { id: 'visualizers', label: 'DS & Algo' },
  { id: 'curriculum', label: 'Curriculum' },
  { id: 'projects', label: 'Projects' },
  { id: 'assessments', label: 'Assessments' },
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

  const [runtime, setRuntime] = useState<RuntimeStatus>(() => pyodideClient.getStatus());

  useEffect(() => pyodideClient.subscribe(setRuntime), []);

  const dueCount = Object.values(fsrsCards).filter((c) => c.dueAt <= Date.now()).length;

  const statusLabel =
    runtime.state === 'ready'
      ? `CPython ${runtime.pythonVersion ?? '3.14'}`
      : runtime.state === 'loading'
        ? 'Booting…'
        : runtime.state === 'running'
          ? 'Tracing…'
          : runtime.state === 'error'
            ? 'Error'
            : 'Pyodide 314';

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
          <BrandLensIcon size={20} />
          <span>PyLens Studio</span>
        </button>

        <span className="nav-divider desktop-only" aria-hidden="true" />

        <nav className="primary-nav" aria-label="Primary navigation">
          {NAV_ITEMS.map((item) => (
            <button
              key={item.id}
              type="button"
              className="nav-tab"
              aria-current={route === item.id ? 'page' : undefined}
              onClick={() => {
                if (item.id === 'workbench' || item.id === 'projects') {
                  pyodideClient.warmup();
                }
                setRoute(item.id);
              }}
            >
              <span>{item.label}</span>
              {item.id === 'mastery' && dueCount > 0 && (
                <span className="badge badge-cobalt tnum" aria-label={`${dueCount} reviews due`}>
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

        <div
          className="runtime-pill desktop-only"
          title={
            syncState === 'synced'
              ? 'Synced to FastAPI + SQLite database'
              : syncState === 'offline'
                ? 'Backend API offline — practicing in local browser storage'
                : 'Guest mode — sign in to sync across devices'
          }
        >
          <DatabaseIcon
            size={13}
            style={{
              color:
                syncState === 'synced'
                  ? 'var(--status-success)'
                  : syncState === 'offline'
                    ? 'var(--status-warn)'
                    : 'var(--ink-muted)',
            }}
          />
          <span>
            {syncState === 'synced'
              ? 'DB Synced'
              : syncState === 'syncing'
                ? 'Syncing…'
                : syncState === 'offline'
                  ? 'Local'
                  : 'Guest'}
          </span>
        </div>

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
          aria-label={theme === 'light' ? 'Switch to dark Instrument Slate theme' : 'Switch to light Mineral Paper theme'}
          title={theme === 'light' ? 'Instrument Slate (Dark)' : 'Mineral Paper (Light)'}
        >
          {theme === 'light' ? <MoonIcon size={16} /> : <SunIcon size={16} />}
        </button>

        <button
          type="button"
          className="btn btn-icon"
          onClick={() => setSettingsOpen(true)}
          aria-label="Open reading, typography, and workspace settings"
          title="Lab Preferences"
        >
          <SlidersIcon size={16} />
        </button>
      </div>
    </header>
  );
}
