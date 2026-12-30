import { useState } from 'react';
import { CHAPTERS } from '../../data/chapters';
import { EXERCISES } from '../../data/exercises';
import { GLOSSARY } from '../../data/glossary';
import { PROJECTS } from '../../data/projects';
import { pyodideClient } from '../../runtime/pyodideClient';
import { useStudioStore } from '../../store/useStudioStore';
import { ArrowRightIcon, DatabaseIcon, LockIcon, PlayIcon, StepBackIcon, StepForwardIcon } from '../../components/Icons';

const DEMO_STEPS = [
  {
    step: 0,
    line: 1,
    collapsed: '(5 + 9) * (15 - 7)',
    note: 'Parse expression tree respecting parentheses before multiplication.',
    skipped: false,
  },
  {
    step: 1,
    line: 1,
    collapsed: '14 * (15 - 7)',
    note: 'Left sub-expression collapses first: 5 + 9 evaluates to int 14.',
    skipped: false,
  },
  {
    step: 2,
    line: 1,
    collapsed: '14 * 8',
    note: 'Right sub-expression collapses next: 15 - 7 evaluates to int 8.',
    skipped: false,
  },
  {
    step: 3,
    line: 1,
    collapsed: '112',
    note: 'Final binary multiplication yields int 112 (tabular, slashed zero active).',
    skipped: false,
  },
  {
    step: 4,
    line: 2,
    collapsed: 'False and [SKIPPED: x / y > 2]',
    note: 'Short-Circuit X-Ray: y != 0 is False, so CPython skips x / y entirely — zero crash.',
    skipped: true,
  },
];

const LENSES = [
  { id: 'A' as const, code: 'Lens A', title: 'Inline Expression Collapse', detail: 'Substitutes sub-expressions step-by-step inline, dims short-circuited operands, and flags void None returns like t = t.sort().' },
  { id: 'B' as const, code: 'Lens B', title: 'Projection Box Loop Matrix', detail: 'Displays iterations as columns and variables as rows so accumulation trajectories and off-by-one defects appear at a glance.' },
  { id: 'C' as const, code: 'Lens C', title: 'Heap, Aliasing & File Tape', detail: 'Draws stack frames, id() pointers, Aliasing Pulses on shared mutation, O(1) File Tape streaming, and \\n glyphs.' },
  { id: 'D' as const, code: 'Lens D', title: 'SQLite Crow’s Foot ER', detail: 'Intercepts sqlite3 queries to render live tables, PK/FK/UNIQUE rules, PRAGMA foreign_keys status, and row-level diffs.' },
];

const MECHANISMS = [
  { num: '01', title: 'Four-Lens Glass Interpreter', desc: 'Synchronized notional machine driven by one AST + PEP 669 sys.monitoring execution clock.' },
  { num: '02', title: 'PRIMM & FSRS Margin Prose', desc: '5-second Predict-Before-Run gates paired with parameterized code-trace cards (90% default retention).' },
  { num: '03', title: 'Four-Rung Practice Ladder', desc: 'Accessible 2D Adaptive Parsons → Faded Worked Example → Guided Write-Code → Contextual Transfer.' },
  { num: '04', title: 'Examplar QA & Whyline', desc: 'Pre-coding Wheat/Chaff mutant testing plus deterministic causal “Why didn’t line N run?” queries.' },
  { num: '05', title: 'Progressive Error Fading', desc: 'Raw CPython 3.14 traceback always first; concise 2-sentence translation fades across Stages 1→3.' },
  { num: '06', title: 'Effort-Gated Socratic Guide', desc: 'Unlocks after a run, QA pass, or hypothesis — chapter-scoped with AST solution-leak firewall.' },
];

export function LandingView() {
  const openChapter = useStudioStore((s) => s.openChapter);
  const setRoute = useStudioStore((s) => s.setRoute);
  const openAuth = useStudioStore((s) => s.openAuth);
  const setActiveLens = useStudioStore((s) => s.setActiveLens);
  const setActiveProjectSlug = useStudioStore((s) => s.setActiveProjectSlug);
  const solvedExercises = useStudioStore((s) => s.solvedExercises);
  const user = useStudioStore((s) => s.user);
  const backendHealth = useStudioStore((s) => s.backendHealth);

  const [demoIdx, setDemoIdx] = useState(1);
  const cur = DEMO_STEPS[demoIdx];

  return (
    <div className="scroll-page">
      <div className="page-container">
        {/* Modern Swiss-Editorial Hero */}
        <section className="overview-hero" style={{ paddingTop: 28, paddingBottom: 48 }}>
          <div className="stack-lg">
            <div className="flex-row flex-wrap">
              <span className="badge badge-cobalt">Pyodide 314.0.8 · CPython 3.14</span>
              <span className={`badge ${backendHealth ? 'badge-pass' : ''}`}>
                <DatabaseIcon size={12} />
                {backendHealth ? `SQLite ${backendHealth.sqliteVersion} Connected` : 'Guest Mode Ready'}
              </span>
            </div>

            <div className="stack-sm">
              <h1 className="display-title">
                See every expression, loop, alias, and SQLite row as Python runs.
              </h1>
              <p className="prose-col secondary" style={{ margin: 0, fontSize: '1.08rem' }}>
                PyLens Studio unifies a 12-chapter interactive Python curriculum, live in-browser WebAssembly execution, four synchronized runtime lenses, accessible 2D Parsons puzzles, and a FastAPI + SQLite mastery backend inside one calm workspace.
              </p>
            </div>

            <div className="flex-row flex-wrap" style={{ gap: 12 }}>
              <button
                type="button"
                className="btn btn-primary btn-lg"
                onClick={() => {
                  pyodideClient.warmup();
                  openChapter(3);
                }}
              >
                <PlayIcon size={15} />
                <span>Launch Workbench</span>
              </button>

              {!user ? (
                <>
                  <button
                    type="button"
                    className="btn btn-lg"
                    onClick={() => openAuth('signup')}
                  >
                    <LockIcon size={15} />
                    <span>Create Free Account</span>
                  </button>
                  <button
                    type="button"
                    className="btn btn-ghost"
                    onClick={() => openAuth('signin')}
                  >
                    Sign In →
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  className="btn btn-lg"
                  onClick={() => setRoute('account')}
                >
                  <span>My DB Profile ({user.name})</span>
                  <ArrowRightIcon size={15} />
                </button>
              )}
            </div>
          </div>

          {/* Interactive Live Preview Card */}
          <div className="demo-shell" style={{ borderRadius: 'var(--radius-md)', overflow: 'hidden' }} aria-label="Interactive Inline Expression Collapse preview">
            <div className="demo-header" style={{ padding: '12px 16px' }}>
              <span className="eyebrow" style={{ color: 'var(--accent-cobalt)' }}>Live Preview · Lens A</span>
              <span className="mono xs tnum muted">
                Step {demoIdx + 1} / {DEMO_STEPS.length}
              </span>
            </div>

            <div style={{ padding: 18 }} className="stack-md">
              <div
                className="mono"
                style={{
                  background: 'var(--bg-sunken)',
                  border: '1px solid var(--hairline)',
                  borderRadius: 'var(--radius-xs)',
                  padding: '16px 16px',
                  fontSize: 14.5,
                  lineHeight: 1.85,
                }}
              >
                <div
                  style={{
                    background: cur.line === 1 ? 'var(--bg-active-line)' : 'transparent',
                    padding: '3px 8px',
                    borderLeft: cur.line === 1 ? '3px solid var(--accent-cobalt)' : '3px solid transparent',
                  }}
                >
                  <span className="muted" style={{ marginRight: 12 }}>1</span>
                  <span>total = (5 + 9) * (15 - 7)</span>
                  {cur.line === 1 && (
                    <span className="cm-inline-chip" style={{ fontSize: 12.5, height: 22 }}>→ {cur.collapsed}</span>
                  )}
                </div>
                <div
                  style={{
                    background: cur.line === 2 ? 'var(--bg-active-line)' : 'transparent',
                    padding: '3px 8px',
                    borderLeft: cur.line === 2 ? '3px solid var(--accent-cobalt)' : '3px solid transparent',
                    marginTop: 4,
                  }}
                >
                  <span className="muted" style={{ marginRight: 12 }}>2</span>
                  <span>safe = (y != 0) and </span>
                  <span className={cur.skipped ? 'cm-shortcircuit-dim' : ''}>
                    (x / y &gt; 2)
                  </span>
                  {cur.skipped && (
                    <span className="cm-inline-chip cm-inline-chip-none" style={{ fontSize: 12.5, height: 22 }}>SKIPPED</span>
                  )}
                </div>
              </div>

              <p className="small secondary" style={{ margin: 0, minHeight: 42 }}>
                {cur.note}
              </p>

              <div className="flex-between" style={{ borderTop: '1px solid var(--hairline)', paddingTop: 12 }}>
                <div className="flex-row">
                  <button
                    type="button"
                    className="btn btn-sm btn-icon-sm"
                    onClick={() => setDemoIdx((i) => Math.max(0, i - 1))}
                    disabled={demoIdx === 0}
                    aria-label="Previous demo step"
                  >
                    <StepBackIcon size={14} />
                  </button>
                  <button
                    type="button"
                    className="btn btn-sm btn-icon-sm"
                    onClick={() => setDemoIdx((i) => Math.min(DEMO_STEPS.length - 1, i + 1))}
                    disabled={demoIdx === DEMO_STEPS.length - 1}
                    aria-label="Next demo step"
                  >
                    <StepForwardIcon size={14} />
                  </button>
                </div>

                <div className="flex-row">
                  <span className="type-chip" data-type="int"># int</span>
                  <span className="type-chip" data-type="bool">⊤⊥ bool</span>
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    onClick={() => {
                      pyodideClient.warmup();
                      setActiveLens('A');
                      openChapter(3);
                    }}
                  >
                    Run Live
                  </button>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Corpus & Backend Telemetry Strip */}
        <section className="metric-strip" aria-label="Curriculum scope metrics">
          <div className="metric-cell">
            <div className="eyebrow">Core Chapters</div>
            <div className="metric-value tnum">12 <span className="small muted">interactive</span></div>
          </div>
          <div className="metric-cell">
            <div className="eyebrow">Glossary Terms</div>
            <div className="metric-value tnum">{GLOSSARY.length} <span className="small muted">indexed</span></div>
          </div>
          <div className="metric-cell">
            <div className="eyebrow">Exercises &amp; Labs</div>
            <div className="metric-value tnum">{EXERCISES.length} <span className="small muted">{Object.keys(solvedExercises).length} solved</span></div>
          </div>
          <div className="metric-cell">
            <div className="eyebrow">Database &amp; Projects</div>
            <div className="metric-value tnum">7 <span className="small muted">projects · SQLite</span></div>
          </div>
        </section>

        {/* Dual-Tier Architecture Highlight */}
        <section className="landing-band">
          <div className="flex-between flex-wrap" style={{ marginBottom: 20 }}>
            <div>
              <span className="eyebrow" style={{ color: 'var(--accent-cobalt)' }}>System Architecture</span>
              <h2 className="section-title" style={{ marginTop: 4 }}>Zero-latency WASM meets persistent SQLite</h2>
            </div>
          </div>
          <div className="arch-grid">
            <div className="arch-card stack-sm">
              <span className="eyebrow" style={{ color: 'var(--accent-cobalt)' }}>Tier 1 · Browser WASM</span>
              <strong style={{ fontSize: 16 }}>Pyodide 314.0.8 Worker</strong>
              <p className="small secondary" style={{ margin: 0 }}>
                Every chapter script, AST expression trace, file tape, and SQLite query runs locally in WebAssembly with mounted <code>/data</code> files and instant interruption.
              </p>
            </div>
            <div className="arch-card stack-sm">
              <span className="eyebrow" style={{ color: 'var(--accent-cobalt)' }}>Tier 2 · Backend API</span>
              <strong style={{ fontSize: 16 }}>FastAPI + SQLite 3.50</strong>
              <p className="small secondary" style={{ margin: 0 }}>
                Authenticated learners sync drafts, Retreat checkpoints, PFA Knowledge Component probabilities, FSRS review logs, and preferences across sessions.
              </p>
            </div>
            <div className="arch-card stack-sm">
              <span className="eyebrow" style={{ color: 'var(--accent-cobalt)' }}>Tier 3 · Grading</span>
              <strong style={{ fontSize: 16 }}>AST Rubrics &amp; Signed Receipts</strong>
              <p className="small secondary" style={{ margin: 0 }}>
                Unit &amp; Final Exams run in isolated subprocesses with wall-clock timeouts, AST structure verification, and HMAC-SHA256 signed exam receipts.
              </p>
            </div>
          </div>
        </section>

        {/* Four Synchronized Lenses */}
        <section className="landing-band">
          <div className="flex-between flex-wrap" style={{ marginBottom: 20 }}>
            <div>
              <span className="eyebrow" style={{ color: 'var(--accent-cobalt)' }}>Glass Interpreter</span>
              <h2 className="section-title" style={{ marginTop: 4 }}>Four synchronized runtime lenses</h2>
            </div>
            <span className="badge">One execution clock</span>
          </div>
          <div className="project-preview-grid">
            {LENSES.map((lens) => (
              <button
                key={lens.id}
                type="button"
                className="project-preview-card"
                onClick={() => {
                  pyodideClient.warmup();
                  setActiveLens(lens.id);
                  openChapter(lens.id === 'D' ? 11 : lens.id === 'B' ? 5 : lens.id === 'C' ? 8 : 3);
                }}
              >
                <span className="eyebrow" style={{ color: 'var(--accent-cobalt)' }}>{lens.code}</span>
                <strong style={{ fontSize: 16 }}>{lens.title}</strong>
                <span className="small secondary">{lens.detail}</span>
              </button>
            ))}
          </div>
        </section>

        {/* 7 Explained Projects Showcase */}
        <section className="landing-band">
          <div className="flex-between flex-wrap" style={{ marginBottom: 20 }}>
            <div>
              <span className="eyebrow" style={{ color: 'var(--accent-cobalt)' }}>End-to-End Studio</span>
              <h2 className="section-title" style={{ marginTop: 4 }}>Seven guided real-world projects</h2>
            </div>
            <button type="button" className="btn btn-sm" onClick={() => setRoute('projects')}>
              Open Projects Studio →
            </button>
          </div>
          <div className="project-preview-grid">
            {PROJECTS.map((p) => (
              <button
                key={p.slug}
                type="button"
                className="project-preview-card"
                onClick={() => {
                  pyodideClient.warmup();
                  setActiveProjectSlug(p.slug);
                  setRoute('projects');
                }}
              >
                <div className="flex-between">
                  <span className="eyebrow" style={{ color: 'var(--accent-cobalt)' }}>Project 0{p.number}</span>
                  <span className="badge">{p.chaptersSpan}</span>
                </div>
                <strong style={{ fontSize: 16 }}>{p.title}</strong>
                <span className="small secondary">{p.summary}</span>
              </button>
            ))}
          </div>
        </section>

        {/* 12-Chapter Interactive Syllabus Ledger */}
        <section className="landing-band">
          <div className="flex-between flex-wrap" style={{ marginBottom: 16 }}>
            <div>
              <span className="eyebrow" style={{ color: 'var(--accent-cobalt)' }}>Full Curriculum</span>
              <h2 className="section-title" style={{ marginTop: 4 }}>12-Chapter Interactive Syllabus</h2>
            </div>
            <button type="button" className="btn btn-sm" onClick={() => setRoute('curriculum')}>
              View Glossary &amp; KC DAG →
            </button>
          </div>
          <div style={{ borderTop: '1px solid var(--hairline-strong)' }}>
            {CHAPTERS.map((ch) => (
              <button
                key={ch.chapterId}
                type="button"
                className="chapter-ledger-row"
                onClick={() => {
                  pyodideClient.warmup();
                  openChapter(ch.chapterId);
                }}
              >
                <span className="mono tnum eyebrow" style={{ color: 'var(--accent-cobalt)' }}>
                  CH {String(ch.chapterId).padStart(2, '0')}
                </span>
                <span style={{ fontWeight: 600, fontSize: 15.5 }}>{ch.title}</span>
                <span className="small muted chapter-ledger-hide-sm truncate">
                  {ch.signatureVisualizer}
                </span>
                <span className="mono xs muted tnum chapter-ledger-hide-sm">
                  {ch.sourceCounts.targetGlossary}g · {ch.sourceCounts.targetExercises}ex · {ch.sourceCounts.figures}f
                </span>
                <span className="badge" style={{ justifySelf: 'end' }}>
                  Lens {ch.defaultLens}
                </span>
              </button>
            ))}
          </div>
        </section>

        {/* Six Research-Backed Mechanisms */}
        <section style={{ paddingTop: 44 }}>
          <h2 className="section-title" style={{ marginBottom: 18 }}>
            Six Research-Backed Learning Mechanisms
          </h2>
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(min(260px, 100%), 1fr))',
              gap: '0 32px',
              borderTop: '1px solid var(--hairline)',
            }}
          >
            {MECHANISMS.map((m) => (
              <div key={m.num} style={{ padding: '18px 0', borderBottom: '1px solid var(--hairline)' }}>
                <div className="flex-row" style={{ marginBottom: 6 }}>
                  <span className="mono xs tnum" style={{ color: 'var(--accent-cobalt)', fontWeight: 700 }}>
                    {m.num}
                  </span>
                  <strong style={{ fontSize: 15 }}>{m.title}</strong>
                </div>
                <p className="small secondary" style={{ margin: 0 }}>{m.desc}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Bottom Conversion Band */}
        <section className="landing-cta-band">
          <div className="stack-sm">
            <h2 className="section-title" style={{ fontSize: '1.55rem' }}>
              Start learning visually — free, private, and open.
            </h2>
            <p className="small secondary" style={{ margin: 0 }}>
              Jump straight into the browser workbench as a guest, or create a free account to sync mastery and earn signed exam receipts.
            </p>
          </div>
          <div className="flex-row flex-wrap">
            {!user && (
              <button type="button" className="btn btn-primary btn-lg" onClick={() => openAuth('signup')}>
                Create Free Account
              </button>
            )}
            <button type="button" className="btn btn-lg" onClick={() => openChapter(1)}>
              Open Chapter 1
            </button>
          </div>
        </section>

        <footer className="site-footer">
          <span>
            <strong>© 2026 PyLens Studio</strong> · Original interactive Python learning platform &amp; four-lens runtime.
          </span>
          <span className="mono tnum">
            Pyodide 314.0.8 · FastAPI · SQLite {backendHealth?.sqliteVersion ?? '3.50'}
          </span>
        </footer>
      </div>
    </div>
  );
}
