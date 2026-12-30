import { useState } from 'react';
import { CHAPTERS } from '../../data/chapters';
import { useStudioStore } from '../../store/useStudioStore';
import { AlertIcon, BrandLensIcon, CheckIcon, DatabaseIcon, LockIcon } from '../../components/Icons';

export function AuthView() {
  const authMode = useStudioStore((s) => s.authMode);
  const openAuth = useStudioStore((s) => s.openAuth);
  const signInUser = useStudioStore((s) => s.signInUser);
  const signUpUser = useStudioStore((s) => s.signUpUser);
  const setRoute = useStudioStore((s) => s.setRoute);
  const backendHealth = useStudioStore((s) => s.backendHealth);

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isSignup = authMode === 'signup';

  const pwStrength =
    password.length === 0
      ? 0
      : password.length < 8
        ? 1
        : /[A-Z]/.test(password) && /[0-9]/.test(password) && password.length >= 10
          ? 3
          : 2;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (isSignup && name.trim().length < 2) {
      setError('Please enter your full name (at least 2 characters).');
      return;
    }
    if (!email.includes('@')) {
      setError('Please enter a valid email address.');
      return;
    }
    if (password.length < 8 && isSignup) {
      setError('Password must be at least 8 characters long.');
      return;
    }
    setSubmitting(true);
    try {
      if (isSignup) {
        await signUpUser(name.trim(), email.trim(), password);
      } else {
        await signInUser(email.trim(), password);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to reach authentication server.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="scroll-page">
      <div className="auth-shell">
        {/* Left Architectural Showcase Column */}
        <aside className="auth-showcase">
          <div className="stack-lg">
            <div className="flex-row" style={{ gap: 10 }}>
              <BrandLensIcon size={24} />
              <strong style={{ fontSize: 18, letterSpacing: '-0.02em' }}>PyLens Studio</strong>
            </div>

            <div className="stack-sm">
              <span className="eyebrow" style={{ color: 'var(--accent-cobalt)' }}>
                Optional Sync Account
              </span>
              <h1 className="display-title" style={{ fontSize: 'clamp(1.9rem, 2.8vw, 2.6rem)' }}>
                Sync every trace, review card, and exam receipt.
              </h1>
              <p className="prose-col secondary" style={{ margin: 0, fontSize: '1rem' }}>
                Chapters 1–12 run anonymously in your browser via Pyodide 314. Create a free account backed by FastAPI and SQLite to save progress across sessions, schedule FSRS spaced reviews, and earn server-graded exam receipts.
              </p>
            </div>

            <ul className="stack-sm" style={{ listStyle: 'none', margin: 0, padding: 0 }}>
              {[
                `Automatic PFA Knowledge Component mastery tracking across ${CHAPTERS.reduce((n, c) => n + c.kcs.length, 0)} skills`,
                'Persistent FSRS review schedules with per-repetition seed rotation',
                'Retreat Snapshot Rail code checkpoints & editor drafts saved in SQLite',
                'Hybrid exam grading (Pyodide 314 WASM + AST rubrics & signed receipts)',
                'Passwords hashed with scrypt + random salt; HttpOnly session cookies',
              ].map((item) => (
                <li key={item} className="flex-row" style={{ alignItems: 'flex-start', gap: 10 }}>
                  <CheckIcon size={16} style={{ color: 'var(--status-success)', marginTop: 4, flexShrink: 0 }} />
                  <span className="small secondary">{item}</span>
                </li>
              ))}
            </ul>
          </div>

          <div
            style={{
              border: '1px solid var(--hairline)',
              borderRadius: 'var(--radius-sm)',
              background: 'var(--bg-canvas)',
              padding: '14px 16px',
            }}
            className="flex-between flex-wrap"
          >
            <div className="flex-row" style={{ gap: 8 }}>
              <DatabaseIcon size={16} style={{ color: backendHealth ? 'var(--status-success)' : 'var(--status-warn)' }} />
              <span className="small">
                <strong>Backend:</strong>{' '}
                {backendHealth ? `${backendHealth.engine} ${backendHealth.sqliteVersion}` : 'Offline (Guest Mode Ready)'}
              </span>
            </div>
            {backendHealth && (
              <span className="mono xs muted tnum">
                {backendHealth.stats.users} users · {backendHealth.stats.submissions} runs
              </span>
            )}
          </div>
        </aside>

        {/* Right Sign In / Sign Up Form */}
        <section className="auth-panel-wrap" aria-label={isSignup ? 'Create Account Form' : 'Sign In Form'}>
          <div className="auth-card stack-lg">
            <div className="seg-group" role="tablist" style={{ width: '100%' }}>
              <button
                type="button"
                role="tab"
                className="seg-btn"
                style={{ flex: 1, height: 34 }}
                aria-selected={!isSignup}
                onClick={() => {
                  setError(null);
                  openAuth('signin');
                }}
              >
                Sign In
              </button>
              <button
                type="button"
                role="tab"
                className="seg-btn"
                style={{ flex: 1, height: 34 }}
                aria-selected={isSignup}
                onClick={() => {
                  setError(null);
                  openAuth('signup');
                }}
              >
                Create Account
              </button>
            </div>

            <div>
              <h2 style={{ fontSize: 22, letterSpacing: '-0.02em', marginBottom: 6 }}>
                {isSignup ? 'Create your learner profile' : 'Welcome back'}
              </h2>
              <p className="small muted" style={{ margin: 0 }}>
                {isSignup
                  ? 'Any guest progress stored in this browser will merge automatically.'
                  : 'Sign in to restore your saved drafts, FSRS cards, and exam receipts.'}
              </p>
            </div>

            {!backendHealth && (
              <div className="lab-callout lab-callout-warn" style={{ margin: 0 }}>
                <div className="flex-row small" style={{ fontWeight: 600 }}>
                  <AlertIcon size={15} />
                  <span>API Server Offline</span>
                </div>
                <p className="xs secondary" style={{ margin: '4px 0 0' }}>
                  Cloud sync is currently unavailable. Continue practicing in local guest mode — all chapters and the browser Python runtime work offline.
                </p>
              </div>
            )}

            {error && (
              <div className="lab-callout lab-callout-error" role="alert" style={{ margin: 0 }}>
                <span className="small">{error}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="stack-md" noValidate>
              {isSignup && (
                <div>
                  <label htmlFor="auth-name" className="field-label">
                    Full Name
                  </label>
                  <input
                    id="auth-name"
                    type="text"
                    autoComplete="name"
                    className="field-input"
                    placeholder="Ada Lovelace"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    required
                  />
                </div>
              )}

              <div>
                <label htmlFor="auth-email" className="field-label">
                  Email Address
                </label>
                <input
                  id="auth-email"
                  type="email"
                  autoComplete="email"
                  className="field-input"
                  placeholder="learner@example.edu"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </div>

              <div>
                <div className="flex-between" style={{ marginBottom: 6 }}>
                  <label htmlFor="auth-password" className="field-label" style={{ margin: 0 }}>
                    Password
                  </label>
                  <button
                    type="button"
                    className="btn btn-sm btn-ghost"
                    style={{ height: 24, padding: '0 6px', fontSize: 12 }}
                    onClick={() => setShowPw((v) => !v)}
                  >
                    {showPw ? 'Hide' : 'Show'}
                  </button>
                </div>
                <input
                  id="auth-password"
                  type={showPw ? 'text' : 'password'}
                  autoComplete={isSignup ? 'new-password' : 'current-password'}
                  className="field-input"
                  placeholder={isSignup ? 'Minimum 8 characters' : 'Enter your password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
                {isSignup && password.length > 0 && (
                  <div style={{ marginTop: 8 }}>
                    <div className="mastery-bar-track" style={{ height: 5 }}>
                      <div
                        className="mastery-bar-fill"
                        data-band={pwStrength === 3 ? 'high' : pwStrength === 1 ? 'low' : 'mid'}
                        style={{ width: `${pwStrength * 33.3}%` }}
                      />
                    </div>
                    <span className="xs muted">
                      Strength: {pwStrength === 3 ? 'Strong' : pwStrength === 2 ? 'Good' : 'Too short (need 8+ chars)'}
                    </span>
                  </div>
                )}
              </div>

              <button
                type="submit"
                className="btn btn-primary btn-lg"
                style={{ width: '100%' }}
                disabled={submitting}
              >
                <LockIcon size={15} />
                <span>
                  {submitting
                    ? isSignup
                      ? 'Creating account…'
                      : 'Signing in…'
                    : isSignup
                      ? 'Create Free Account'
                      : 'Sign In'}
                </span>
              </button>
            </form>

            <div style={{ borderTop: '1px solid var(--hairline)', paddingTop: 16, textAlign: 'center' }} className="stack-sm">
              <button
                type="button"
                className="btn"
                style={{ width: '100%' }}
                onClick={() => setRoute('workbench')}
              >
                Continue as Guest (No Account Required)
              </button>
              <p className="xs muted" style={{ margin: 0 }}>
                Free, private Python practice — zero tracking ads.
              </p>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
