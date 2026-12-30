import { useState } from 'react';
import { CHAPTERS } from '../../data/chapters';
import { EXERCISES } from '../../data/exercises';
import { GLOSSARY } from '../../data/glossary';
import { pyodideClient } from '../../runtime/pyodideClient';
import { useStudioStore } from '../../store/useStudioStore';
import { ArrowRightIcon, PlayIcon, StepBackIcon, StepForwardIcon } from '../../components/Icons';

const DEMO_STEPS = [
  {
    line: 1,
    chip: '(5 + 9) * (15 - 7)',
    out: 'waiting…',
    note: 'Parse expression tree respecting parentheses before multiplication.',
    skipped: false,
  },
  {
    line: 1,
    chip: '14 * 8 → 112',
    out: 'waiting…',
    note: 'Sub-expressions collapse inline step-by-step directly inside CodeMirror.',
    skipped: false,
  },
  {
    line: 2,
    chip: 'SKIPPED (short-circuit)',
    out: 'waiting…',
    note: 'y != 0 is False, so CPython skips x / y entirely — zero ZeroDivisionError.',
    skipped: true,
  },
  {
    line: 3,
    chip: 'stdout: 112 False',
    out: '112 False',
    note: 'Every step, variable, loop iteration, and SQL row stays tied to one real clock.',
    skipped: false,
  },
];

export function LandingView() {
  const openChapter = useStudioStore((s) => s.openChapter);
  const setRoute = useStudioStore((s) => s.setRoute);
  const setProseMode = useStudioStore((s) => s.setProseMode);
  const setActiveLens = useStudioStore((s) => s.setActiveLens);
  const openAuth = useStudioStore((s) => s.openAuth);
  const solvedExercises = useStudioStore((s) => s.solvedExercises);
  const user = useStudioStore((s) => s.user);
  const backendHealth = useStudioStore((s) => s.backendHealth);

  const [demoIdx, setDemoIdx] = useState(1);
  const cur = DEMO_STEPS[demoIdx];
  const solvedCount = Object.keys(solvedExercises).length;
  const totalKcs = CHAPTERS.reduce((n, c) => n + c.kcs.length, 0);

  const workflow = [
    { num: '01', label: 'Write', hint: 'CM6 editor', action: () => openChapter(3) },
    { num: '02', label: 'Execute', hint: 'Pyodide 314', action: () => openChapter(3) },
    { num: '03', label: 'Inspect', hint: 'Heap & loops', action: () => { setActiveLens('C'); openChapter(8); } },
    { num: '04', label: 'Debug', hint: 'Whyline + step', action: () => { setActiveLens('A'); openChapter(5); } },
    { num: '05', label: 'Visualize', hint: 'AST Flowchart', action: () => setRoute('flowchart') },
    { num: '06', label: 'Understand', hint: 'Gemini Tutor', action: () => { setProseMode('tutor'); openChapter(3); } },
    { num: '07', label: 'Improve', hint: '57 labs & QA', action: () => setRoute('assessments') },
  ];

  const featuredChapters = [CHAPTERS[0], CHAPTERS[2], CHAPTERS[4], CHAPTERS[7], CHAPTERS[10]];

  return (
    <div className="scroll-page">
      <div className="page-container" style={{ paddingTop: 22 }}>
        {/* Focused Developer-Tool Studio Hero */}
        <section className="studio-hero">
          <div className="stack-lg">
            <div className="flex-row flex-wrap">
              <span className="badge badge-cobalt mono">CPython 3.14 WASM</span>
              <span className={`badge mono ${backendHealth?.aiTutorConfigured ? 'badge-pass' : ''}`}>
                {backendHealth?.aiTutorConfigured ? 'Gemini AI Tutor Live' : 'AI Tutor Ready'}
              </span>
              <span className="badge mono">
                {backendHealth ? `SQLite ${backendHealth.sqliteVersion}` : 'Offline Ready'}
              </span>
            </div>

            <div className="stack-sm">
              <h1 className="display-title" style={{ fontSize: 'clamp(1.9rem, 3.2vw, 2.85rem)', maxWidth: '18ch' }}>
                See Python think while you code.
              </h1>
              <p className="secondary prose-col" style={{ margin: 0, fontSize: '1rem', maxWidth: '50ch' }}>
                Write real Python in the browser, step through actual AST execution traces, generate live control-flow diagrams, visualize data structures, and ask the Gemini-powered AI Tutor — zero installs.
              </p>
            </div>

            <div className="flex-row flex-wrap" style={{ gap: 10 }}>
              <button
                type="button"
                className="btn btn-primary btn-lg"
                onClick={() => {
                  pyodideClient.warmup();
                  openChapter(3);
                }}
              >
                <PlayIcon size={14} />
                <span>Open Workbench</span>
              </button>
              <button
                type="button"
                className="btn btn-lg"
                onClick={() => {
                  pyodideClient.warmup();
                  setRoute('flowchart');
                }}
              >
                Flowchart Lab
              </button>
              <button
                type="button"
                className="btn btn-lg"
                onClick={() => {
                  setProseMode('tutor');
                  openChapter(3);
                }}
              >
                Ask AI Tutor
              </button>
            </div>

            <div className="flex-row flex-wrap xs mono muted" style={{ gap: '8px 18px' }}>
              <span>12 chapters</span>
              <span>{EXERCISES.length} labs</span>
              <span>{GLOSSARY.length} glossary terms</span>
              <span>{totalKcs} tracked skills</span>
              <span>{solvedCount} solved</span>
            </div>
          </div>

          {/* Embedded Realistic IDE Window Preview */}
          <div className="ide-frame" aria-label="Interactive Python trace window preview">
            <div className="ide-frame-bar">
              <div className="flex-row">
                <span className="ide-frame-tab">main.py</span>
                <span className="xs muted mono">Lens A · Trace</span>
              </div>
              <span className="mono xs tnum muted">
                Step {demoIdx + 1}/{DEMO_STEPS.length}
              </span>
            </div>

            <div className="lab-dot-grid" style={{ padding: '16px 14px' }}>
              <div
                className="mono"
                style={{
                  border: '1px solid var(--hairline)',
                  borderRadius: 'var(--radius-sm)',
                  background: 'var(--bg-surface)',
                  padding: '12px 10px',
                  fontSize: 13.5,
                  lineHeight: 1.9,
                }}
              >
                <div style={{ padding: '1px 8px', background: cur.line === 1 ? 'var(--bg-active-line)' : 'transparent', borderLeft: cur.line === 1 ? '3px solid var(--accent-cobalt)' : '3px solid transparent' }}>
                  <span className="muted" style={{ marginRight: 10 }}>1</span>
                  <span>total = (5 + 9) * (15 - 7)</span>
                  {cur.line === 1 && <span className="cm-inline-chip">{cur.chip}</span>}
                </div>
                <div style={{ padding: '1px 8px', background: cur.line === 2 ? 'var(--bg-active-line)' : 'transparent', borderLeft: cur.line === 2 ? '3px solid var(--accent-cobalt)' : '3px solid transparent' }}>
                  <span className="muted" style={{ marginRight: 10 }}>2</span>
                  <span>safe = (y != 0) and </span>
                  <span className={cur.skipped ? 'cm-shortcircuit-dim' : ''}>(x / y &gt; 2)</span>
                  {cur.line === 2 && <span className="cm-inline-chip cm-inline-chip-none">{cur.chip}</span>}
                </div>
                <div style={{ padding: '1px 8px', background: cur.line === 3 ? 'var(--bg-active-line)' : 'transparent', borderLeft: cur.line === 3 ? '3px solid var(--accent-cobalt)' : '3px solid transparent' }}>
                  <span className="muted" style={{ marginRight: 10 }}>3</span>
                  <span>print(total, safe)</span>
                  {cur.line === 3 && <span className="cm-inline-chip">{cur.chip}</span>}
                </div>
              </div>

              <div className="flex-between" style={{ marginTop: 12, gap: 10 }}>
                <p className="xs secondary" style={{ margin: 0, flex: 1 }}>
                  {cur.note}
                </p>
                <div className="flex-row" style={{ flexShrink: 0 }}>
                  <button
                    type="button"
                    className="btn btn-sm btn-icon-sm"
                    disabled={demoIdx === 0}
                    onClick={() => setDemoIdx((i) => Math.max(0, i - 1))}
                    aria-label="Previous step"
                  >
                    <StepBackIcon size={13} />
                  </button>
                  <button
                    type="button"
                    className="btn btn-sm btn-icon-sm"
                    disabled={demoIdx === DEMO_STEPS.length - 1}
                    onClick={() => setDemoIdx((i) => Math.min(DEMO_STEPS.length - 1, i + 1))}
                    aria-label="Next step"
                  >
                    <StepForwardIcon size={13} />
                  </button>
                </div>
              </div>
            </div>

            <div className="ide-frame-console flex-between">
              <span>stdout &gt; {cur.out}</span>
              <button
                type="button"
                className="btn btn-sm btn-ghost"
                style={{ height: 24, padding: '0 8px', fontSize: 11.5 }}
                onClick={() => {
                  pyodideClient.warmup();
                  setActiveLens('A');
                  openChapter(3);
                }}
              >
                Run live →
              </button>
            </div>
          </div>
        </section>

        {/* Core Workflow Strip */}
        <section aria-label="PyLens Studio core workflow">
          <div className="workflow-strip">
            {workflow.map((w) => (
              <button key={w.num} type="button" className="workflow-step-btn" onClick={w.action}>
                <span className="workflow-step-num">{w.num}</span>
                <span className="workflow-step-label">{w.label}</span>
                <span className="workflow-step-hint">{w.hint}</span>
              </button>
            ))}
          </div>
        </section>

        {/* Focused 3-Column Studio Bento */}
        <section className="studio-bento" aria-label="Workspace quick launch">
          <div className="bento-panel">
            <div className="flex-between">
              <span className="eyebrow" style={{ color: 'var(--accent-cobalt)' }}>Jump Into a Lesson</span>
              <button type="button" className="btn btn-sm btn-ghost" onClick={() => setRoute('curriculum')}>
                All 12 →
              </button>
            </div>
            <div className="stack-sm">
              {featuredChapters.map((ch) => (
                <button
                  key={ch.chapterId}
                  type="button"
                  className="bento-row-btn"
                  onClick={() => {
                    pyodideClient.warmup();
                    openChapter(ch.chapterId);
                  }}
                >
                  <div className="flex-row" style={{ minWidth: 0 }}>
                    <span className="mono xs" style={{ color: 'var(--accent-cobalt)', fontWeight: 700 }}>
                      {String(ch.chapterId).padStart(2, '0')}
                    </span>
                    <span className="small" style={{ fontWeight: 500 }}>{ch.shortTitle}</span>
                  </div>
                  <span className="badge mono">Lens {ch.defaultLens}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="bento-panel">
            <div className="flex-between">
              <span className="eyebrow" style={{ color: 'var(--accent-cobalt)' }}>Interactive Labs</span>
              <span className="badge mono">Real Ops</span>
            </div>
            <div className="stack-sm">
              <button type="button" className="bento-row-btn" onClick={() => setRoute('flowchart')}>
                <div>
                  <div className="small" style={{ fontWeight: 600 }}>AST Flowchart Lab</div>
                  <div className="xs muted">Branches, loops, functions &amp; run highlight</div>
                </div>
                <ArrowRightIcon size={14} />
              </button>
              <button type="button" className="bento-row-btn" onClick={() => setRoute('visualizers')}>
                <div>
                  <div className="small" style={{ fontWeight: 600 }}>DS &amp; Algorithm Visualizer</div>
                  <div className="xs muted">Stack, Queue, BST, Hash, 5 Sorts, 2 Searches</div>
                </div>
                <ArrowRightIcon size={14} />
              </button>
              <button type="button" className="bento-row-btn" onClick={() => setRoute('projects')}>
                <div>
                  <div className="small" style={{ fontWeight: 600 }}>Projects Studio &amp; My Files</div>
                  <div className="xs muted">7 capstones + custom local .py CRUD</div>
                </div>
                <ArrowRightIcon size={14} />
              </button>
              <button type="button" className="bento-row-btn" onClick={() => setRoute('assessments')}>
                <div>
                  <div className="small" style={{ fontWeight: 600 }}>Quizzes &amp; Signed Exams</div>
                  <div className="xs muted">24 quizzes · 5 exams · AST rubrics</div>
                </div>
                <ArrowRightIcon size={14} />
              </button>
            </div>
          </div>

          <div className="bento-panel">
            <span className="eyebrow" style={{ color: 'var(--accent-cobalt)' }}>Live Stack Status</span>
            <div className="stack-sm" style={{ flex: 1 }}>
              <div className="flex-between small" style={{ padding: '7px 0', borderBottom: '1px solid var(--hairline)' }}>
                <span className="muted">Python Runtime</span>
                <span className="mono xs badge badge-pass">Pyodide 314</span>
              </div>
              <div className="flex-between small" style={{ padding: '7px 0', borderBottom: '1px solid var(--hairline)' }}>
                <span className="muted">AI Tutor API</span>
                <span className={`mono xs badge ${backendHealth?.aiTutorConfigured ? 'badge-pass' : 'badge-warn'}`}>
                  {backendHealth?.aiTutorConfigured ? 'Gemini Live' : 'Unconfigured'}
                </span>
              </div>
              <div className="flex-between small" style={{ padding: '7px 0', borderBottom: '1px solid var(--hairline)' }}>
                <span className="muted">Database</span>
                <span className={`mono xs badge ${backendHealth ? 'badge-pass' : ''}`}>
                  {backendHealth ? `SQLite ${backendHealth.sqliteVersion}` : 'Guest Local'}
                </span>
              </div>
              <div className="flex-between small" style={{ padding: '7px 0' }}>
                <span className="muted">Progress</span>
                <span className="mono xs tnum">{solvedCount} / {EXERCISES.length} labs</span>
              </div>
            </div>

            {user ? (
              <button type="button" className="btn" onClick={() => setRoute('account')}>
                Account: {user.name.split(' ')[0]}
              </button>
            ) : (
              <button type="button" className="btn btn-primary" onClick={() => openAuth('signup')}>
                Create Free Sync Account
              </button>
            )}
          </div>
        </section>

        <footer className="site-footer" style={{ marginTop: 36 }}>
          <span>
            <strong>© 2026 PyLens Studio</strong> · Visual Python workbench, tracer, flowchart lab &amp; AI tutor.
          </span>
          <span className="mono tnum">
            Dark &amp; Light themes available in top bar
          </span>
        </footer>
      </div>
    </div>
  );
}
