import { useRef, useState } from 'react';
import { CHAPTER_EXTRAS } from '../../data/chapterExtras';
import { CHAPTERS } from '../../data/chapters';
import { getExercisesForChapter } from '../../data/exercises';
import { getGlossaryForChapter } from '../../data/glossary';
import { previewIntervals, type FsrsRating } from '../../services/fsrs';
import { useStudioStore } from '../../store/useStudioStore';
import type {
  ChapterData,
  ChapterProseSection,
  ExerciseData,
  ExecutionResult,
  GlossaryEntry,
  PredictGate,
  TraceStep,
} from '../../types/schema';
import {
  AlertIcon,
  ArrowRightIcon,
  BugIcon,
  CheckIcon,
  ChevronDownIcon,
  PlayIcon,
} from '../../components/Icons';
import { RichText } from '../../components/RichText';
import { QaEngineerBoard } from '../practice/QaEngineerBoard';
import { SocraticMentorPanel } from '../practice/SocraticMentorPanel';
import { AiTutorPanel } from '../tutor';
import { ChapterFigureSlot } from './ChapterFigureSlot';
import { ChapterInteractiveWidget } from './ChapterInteractiveWidget';

interface Props {
  chapter: ChapterData;
  activeExercise: ExerciseData | null;
  code: string;
  selectedCode?: string;
  executionStatus?: string;
  currentStep?: TraceStep | null;
  lastResult: ExecutionResult | null;
  onLoadSnippet: (code: string, lens?: 'A' | 'B' | 'C' | 'D', stdin?: string) => void;
  onApplySuggestedCode?: (code: string) => void;
}

export function ProsePane({
  chapter,
  activeExercise,
  code,
  selectedCode = '',
  executionStatus = 'idle',
  currentStep = null,
  lastResult,
  onLoadSnippet,
  onApplySuggestedCode,
}: Props) {
  const openChapter = useStudioStore((s) => s.openChapter);
  const proseMode = useStudioStore((s) => s.proseMode);
  const setProseMode = useStudioStore((s) => s.setProseMode);
  const setActiveExercise = useStudioStore((s) => s.setActiveExercise);
  const solvedExercises = useStudioStore((s) => s.solvedExercises);
  const completedLessons = useStudioStore((s) => s.completedLessons);
  const toggleLessonComplete = useStudioStore((s) => s.toggleLessonComplete);
  const predictPassed = useStudioStore((s) => s.predictPassed);
  const markPredictPassed = useStudioStore((s) => s.markPredictPassed);
  const fastTrack = useStudioStore((s) => s.fastTrack);
  const fsrsCards = useStudioStore((s) => s.fsrsCards);
  const rateFsrsCard = useStudioStore((s) => s.rateFsrsCard);
  const fsrsTarget = useStudioStore((s) => s.fsrsTargetRetention);

  const [selectedGlossary, setSelectedGlossary] = useState<GlossaryEntry | null>(null);
  const [gateInput, setGateInput] = useState<Record<string, string>>({});
  const [gateFeedback, setGateFeedback] = useState<Record<string, string>>({});
  const [flippedCard, setFlippedCard] = useState<Record<string, boolean>>({});
  const [showFootnotes, setShowFootnotes] = useState(false);

  const scrollRef = useRef<HTMLDivElement | null>(null);

  const chapterExercises = getExercisesForChapter(chapter.chapterId);
  const chapterGlossary = getGlossaryForChapter(chapter.chapterId);
  const extras = CHAPTER_EXTRAS[chapter.chapterId];
  const isLessonDone = Boolean(completedLessons[chapter.chapterId]);
  const nextChapter = CHAPTERS.find((c) => c.chapterId === chapter.chapterId + 1);

  const scrollToStage = (anchorId: string) => {
    const el = scrollRef.current?.querySelector(`#${anchorId}`);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const verifyPredictGate = (gate: PredictGate, answer: string) => {
    const clean = answer.trim().replace(/\r/g, '');
    const exp = gate.expectedOutput.trim().replace(/\r/g, '');
    if (clean.toLowerCase() === exp.toLowerCase() || clean.includes(exp)) {
      markPredictPassed(gate.id);
      setGateFeedback((prev) => ({ ...prev, [gate.id]: `PASS — ${gate.explanation}` }));
      onLoadSnippet(gate.code);
    } else {
      setGateFeedback((prev) => ({
        ...prev,
        [gate.id]: `Not quite (expected \`${exp}\`). ${gate.explanation}`,
      }));
      markPredictPassed(gate.id);
    }
  };

  const renderSection = (sec: ChapterProseSection) => {
    const fig = sec.figureId ? chapter.figures.find((f) => f.id === sec.figureId) : null;
    const gate = sec.predictGate;
    const gateDone = gate ? Boolean(predictPassed[gate.id] || fastTrack) : false;

    return (
      <article key={sec.id} style={{ marginBottom: 24 }}>
        <h3 style={{ fontSize: 18, marginBottom: 8 }}>
          <RichText text={sec.heading} />
        </h3>
        {sec.paragraphs.map((p, idx) => (
          <p key={idx} style={{ fontSize: '0.97rem', lineHeight: 1.68 }}>
            <RichText text={p} />
          </p>
        ))}

        {fig && <ChapterFigureSlot figure={fig} />}

        {sec.codeSnippet && (
          <div style={{ border: '1px solid var(--hairline)', background: 'var(--bg-surface)', margin: '12px 0' }}>
            <div className="flex-between flex-wrap" style={{ padding: '7px 10px', borderBottom: '1px solid var(--hairline)', background: 'var(--bg-elevated)' }}>
              <span className="xs muted">{sec.codeSnippet.title}</span>
              <button
                type="button"
                className="btn btn-sm"
                onClick={() =>
                  onLoadSnippet(sec.codeSnippet!.code, sec.codeSnippet!.autoLens, sec.codeSnippet!.stdin)
                }
              >
                <PlayIcon size={11} />
                <span>Load in Editor</span>
              </button>
            </div>
            <pre className="mono xs" style={{ margin: 0, padding: '10px 12px', overflowX: 'auto' }}>
              {sec.codeSnippet.code}
            </pre>
          </div>
        )}

        {gate && (
          <div className="lab-callout" aria-label="PRIMM Predict-Before-Run Gate">
            <div className="flex-between" style={{ marginBottom: 6 }}>
              <span className="eyebrow" style={{ color: 'var(--accent-cobalt)' }}>
                PRIMM Predict Gate
              </span>
              {gateDone && (
                <span className="badge badge-pass">
                  <CheckIcon size={11} /> Unlocked
                </span>
              )}
            </div>
            <p className="small" style={{ margin: '0 0 8px' }}>
              <RichText text={gate.prompt} />
            </p>
            {gate.options ? (
              <div className="flex-row flex-wrap">
                {gate.options.map((opt) => (
                  <button
                    key={opt}
                    type="button"
                    className="btn btn-sm mono"
                    onClick={() => verifyPredictGate(gate, opt)}
                  >
                    {opt}
                  </button>
                ))}
              </div>
            ) : (
              <div className="flex-row">
                <input
                  aria-label="Predict output"
                  className="field-input field-input-mono"
                  style={{ padding: '6px 10px', fontSize: 13 }}
                  value={gateInput[gate.id] ?? ''}
                  placeholder="Type predicted output…"
                  onChange={(e) =>
                    setGateInput((prev) => ({ ...prev, [gate.id]: e.target.value }))
                  }
                />
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  onClick={() => verifyPredictGate(gate, gateInput[gate.id] ?? '')}
                >
                  Check
                </button>
              </div>
            )}
            {gateFeedback[gate.id] && (
              <p className="xs secondary" style={{ margin: '8px 0 0' }}>
                <RichText text={gateFeedback[gate.id]} />
              </p>
            )}
          </div>
        )}
      </article>
    );
  };

  return (
    <section className="pane pane-prose" aria-label="Chapter Prose and Active Practice">
      <div className="pane-header">
        <select
          aria-label="Select Chapter"
          className="select-compact"
          style={{ flex: '1 1 160px', maxWidth: '100%', minWidth: 0 }}
          value={chapter.chapterId}
          onChange={(e) => openChapter(Number(e.target.value))}
        >
          {CHAPTERS.map((ch) => (
            <option key={ch.chapterId} value={ch.chapterId}>
              {completedLessons[ch.chapterId] ? '✓ ' : ''}Ch {ch.chapterId}: {ch.shortTitle}
            </option>
          ))}
        </select>

        <div className="seg-group" role="tablist" aria-label="Left pane mode">
          {(
            [
              ['lesson', 'Lesson'],
              ['practice', `Labs (${chapterExercises.length})`],
              ['qa', 'QA'],
              ['mentor', 'Guide'],
              ['tutor', 'AI'],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              role="tab"
              className="seg-btn"
              aria-selected={proseMode === id}
              onClick={() => setProseMode(id)}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      <div className="pane-body" ref={scrollRef}>
        {proseMode === 'lesson' && (
          <div style={{ padding: '16px 20px 44px' }} className="prose-col">
            {/* Stage 0: Chapter Meta & 6-Stage Guided Learning Loop Bar */}
            <div className="flex-between flex-wrap" style={{ marginBottom: 8 }}>
              <div className="flex-row flex-wrap">
                <span className="eyebrow" style={{ color: 'var(--accent-cobalt)' }}>
                  Chapter {chapter.chapterId}
                </span>
                {extras && (
                  <span className="badge mono tnum">{extras.readMinutes} min read</span>
                )}
              </div>
              {isLessonDone && (
                <span className="badge badge-pass">
                  <CheckIcon size={11} /> Completed
                </span>
              )}
            </div>

            <h2 style={{ fontSize: 26, letterSpacing: '-0.02em', marginBottom: 10 }}>
              {chapter.title}
            </h2>
            <p className="secondary" style={{ marginBottom: 14, fontSize: '1rem', lineHeight: 1.66 }}>
              {chapter.summary}
            </p>

            {extras && (
              <nav className="lesson-loop-bar" aria-label="6-stage guided learning loop">
                {[
                  ['stage-objectives', '1. Objectives'],
                  ['stage-concepts', '2. Concepts'],
                  ['stage-pitfalls', '3. Pitfalls'],
                  ['stage-debug', '4. Debug'],
                  ['stage-recall', '5. Recall'],
                  ['stage-glossary', '6. Glossary'],
                ].map(([target, label]) => (
                  <button
                    key={target}
                    type="button"
                    className="lesson-loop-btn"
                    onClick={() => scrollToStage(target)}
                  >
                    {label}
                  </button>
                ))}
              </nav>
            )}

            {/* Stage 1: Story Hook + Learning Objectives */}
            {extras && (
              <section id="stage-objectives" style={{ scrollMarginTop: 12, marginBottom: 24 }}>
                <div className="story-hook">
                  <div className="eyebrow" style={{ color: 'var(--accent-cobalt)', marginBottom: 4 }}>
                    Why This Matters (Mental Model)
                  </div>
                  <p className="small" style={{ margin: 0, lineHeight: 1.64 }}>
                    <RichText text={extras.storyHook} />
                  </p>
                </div>

                <div className="objective-box">
                  <div className="eyebrow" style={{ marginBottom: 6 }}>
                    Learning Objectives — After this chapter you can:
                  </div>
                  <ul className="objective-list">
                    {extras.objectives.map((obj, idx) => (
                      <li key={idx} className="small secondary">
                        <span className="obj-num mono">{idx + 1}</span>
                        <span><RichText text={obj} /></span>
                      </li>
                    ))}
                  </ul>
                </div>
              </section>
            )}

            {/* Stage 2: Core Sections + Deep Manuscript Sections + Interactive Micro-Widget */}
            <section id="stage-concepts" style={{ scrollMarginTop: 12 }}>
              {chapter.sections.map(renderSection)}
              {extras?.specialWidget && (
                <div style={{ margin: '18px 0 24px' }}>
                  <ChapterInteractiveWidget kind={extras.specialWidget} />
                </div>
              )}
              {extras?.deepSections.map(renderSection)}
            </section>

            {/* Stage 3: Side-by-Side Right vs. Wrong Pitfall Cards */}
            {extras && extras.pitfalls.length > 0 && (
              <section id="stage-pitfalls" style={{ scrollMarginTop: 12, marginTop: 28, paddingTop: 16, borderTop: '1px solid var(--hairline)' }}>
                <div className="flex-row" style={{ marginBottom: 8 }}>
                  <AlertIcon size={15} />
                  <span className="eyebrow" style={{ color: 'var(--status-warn)' }}>
                    Common Pitfalls · Compare Buggy vs. Fixed Live
                  </span>
                </div>
                <div className="stack-md">
                  {extras.pitfalls.map((pf) => (
                    <div key={pf.id} className="pitfall-card">
                      <div className="pitfall-title small"><RichText text={pf.title} /></div>
                      <div className="pitfall-grid">
                        <div className="pitfall-side pitfall-wrong">
                          <div className="flex-between" style={{ marginBottom: 6 }}>
                            <span className="badge badge-fail xs">Wrong</span>
                            <button
                              type="button"
                              className="btn btn-sm"
                              style={{ height: 26, fontSize: 12, padding: '0 8px' }}
                              onClick={() => onLoadSnippet(pf.wrongCode, pf.lens)}
                            >
                              Run Buggy
                            </button>
                          </div>
                          <pre className="mono xs" style={{ margin: 0, overflowX: 'auto' }}>
                            {pf.wrongCode}
                          </pre>
                        </div>
                        <div className="pitfall-side pitfall-right">
                          <div className="flex-between" style={{ marginBottom: 6 }}>
                            <span className="badge badge-pass xs">Right</span>
                            <button
                              type="button"
                              className="btn btn-sm"
                              style={{ height: 26, fontSize: 12, padding: '0 8px' }}
                              onClick={() => onLoadSnippet(pf.rightCode, pf.lens)}
                            >
                              Run Fixed
                            </button>
                          </div>
                          <pre className="mono xs" style={{ margin: 0, overflowX: 'auto' }}>
                            {pf.rightCode}
                          </pre>
                        </div>
                      </div>
                      <p className="xs secondary" style={{ margin: '10px 0 0' }}>
                        <strong>Why:</strong> <RichText text={pf.whyWrong} />
                      </p>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {/* Stage 4: Debugging Field Notes + Expandable Footnotes + Key Takeaways */}
            {extras && (
              <section id="stage-debug" style={{ scrollMarginTop: 12, marginTop: 28, paddingTop: 16, borderTop: '1px solid var(--hairline)' }}>
                <div className="flex-row" style={{ marginBottom: 8 }}>
                  <BugIcon size={15} />
                  <span className="eyebrow" style={{ color: 'var(--accent-cobalt)' }}>
                    Debugging Field Notes
                  </span>
                </div>
                <div className="stack-sm">
                  {extras.debugTips.map((tip, i) => (
                    <div key={i} className="lab-callout" style={{ margin: '8px 0' }}>
                      <strong className="small"><RichText text={tip.title} /></strong>
                      <p className="xs secondary" style={{ margin: '4px 0 0', lineHeight: 1.58 }}>
                        <RichText text={tip.detail} />
                      </p>
                      {tip.exampleCode && (
                        <div style={{ marginTop: 8 }}>
                          <pre className="mono xs" style={{ margin: 0, padding: '6px 8px', background: 'var(--bg-sunken)', border: '1px solid var(--hairline)' }}>
                            {tip.exampleCode}
                          </pre>
                          <button
                            type="button"
                            className="btn btn-sm"
                            style={{ marginTop: 6, height: 26, fontSize: 12 }}
                            onClick={() => onLoadSnippet(tip.exampleCode!, 'A')}
                          >
                            Try in Editor
                          </button>
                        </div>
                      )}
                    </div>
                  ))}
                </div>

                {extras.keyTakeaways.length > 0 && (
                  <div className="takeaways-box">
                    <div className="eyebrow" style={{ color: 'var(--status-success)', marginBottom: 6 }}>
                      Key Takeaways
                    </div>
                    <ul style={{ margin: 0, paddingLeft: 18 }}>
                      {extras.keyTakeaways.map((item, idx) => (
                        <li key={idx} className="small secondary" style={{ marginBottom: 4 }}>
                          <RichText text={item} />
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {extras.footnotes.length > 0 && (
                  <div style={{ marginTop: 14 }}>
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      style={{ paddingLeft: 0 }}
                      onClick={() => setShowFootnotes((v) => !v)}
                    >
                      <ChevronDownIcon
                        size={14}
                        style={{
                          transform: showFootnotes ? 'rotate(180deg)' : 'rotate(0deg)',
                          transition: 'transform 120ms var(--ease-lab)',
                        }}
                      />
                      <span>{showFootnotes ? 'Hide' : 'Show'} Notes ({extras.footnotes.length})</span>
                    </button>
                    {showFootnotes && (
                      <ol className="xs muted" style={{ margin: '6px 0 0', paddingLeft: 20 }}>
                        {extras.footnotes.map((fn) => (
                          <li key={fn.num} style={{ marginBottom: 4 }}>
                            <RichText text={fn.text} />
                          </li>
                        ))}
                      </ol>
                    )}
                  </div>
                )}
              </section>
            )}

            {/* Stage 5: Parameterized Mnemonic Margin Cards (FSRS DSR) */}
            {chapter.mnemonicCards.length > 0 && (
              <section id="stage-recall" style={{ scrollMarginTop: 12, marginTop: 28, paddingTop: 16, borderTop: '1px solid var(--hairline)' }}>
                <div className="eyebrow" style={{ marginBottom: 6 }}>
                  Active Recall · Mnemonic Margin Check (FSRS · Parameterized)
                </div>
                {chapter.mnemonicCards.map((mc) => {
                  const cardState = fsrsCards[mc.id];
                  const variantIdx = ((cardState?.paramSeed ?? 1) - 1) % mc.variants.length;
                  const variant = mc.variants[variantIdx];
                  const isFlipped = Boolean(flippedCard[mc.id]);
                  const intervals = cardState ? previewIntervals(cardState, fsrsTarget) : null;

                  return (
                    <div key={mc.id} className="mnemonic-card">
                      <div className="flex-between" style={{ marginBottom: 6 }}>
                        <strong className="small">{mc.title}</strong>
                        <span className="mono xs muted tnum">
                          seed #{cardState?.paramSeed ?? 1}
                        </span>
                      </div>
                      <p className="small" style={{ margin: '0 0 6px' }}><RichText text={variant.prompt} /></p>
                      {variant.code && (
                        <pre className="mono xs" style={{ margin: '0 0 8px', padding: '6px 8px', background: 'var(--bg-sunken)', border: '1px solid var(--hairline)' }}>
                          {variant.code}
                        </pre>
                      )}

                      {!isFlipped ? (
                        <button
                          type="button"
                          className="btn btn-sm"
                          onClick={() => setFlippedCard((p) => ({ ...p, [mc.id]: true }))}
                        >
                          Reveal Answer
                        </button>
                      ) : (
                        <div className="stack-sm">
                          <div style={{ padding: '8px 10px', background: 'var(--bg-elevated)', border: '1px solid var(--hairline)' }}>
                            <strong className="small" style={{ color: 'var(--status-success)' }}>
                              {variant.answer}
                            </strong>
                            <p className="xs secondary" style={{ margin: '4px 0 0' }}>
                              <RichText text={variant.explanation} />
                            </p>
                          </div>
                          <div className="flex-row flex-wrap">
                            {(
                              [
                                [1, 'Again'],
                                [2, 'Hard'],
                                [3, 'Good'],
                                [4, 'Easy'],
                              ] as Array<[FsrsRating, string]>
                            ).map(([r, label]) => (
                              <button
                                key={r}
                                type="button"
                                className="btn btn-sm"
                                title={r === 2 ? 'Hard means recalled with effort' : undefined}
                                onClick={() => {
                                  rateFsrsCard(mc.id, r);
                                  setFlippedCard((p) => ({ ...p, [mc.id]: false }));
                                }}
                              >
                                {r}. {label} {intervals ? `(${intervals[r]})` : ''}
                              </button>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </section>
            )}

            {/* Stage 6: Inline Glossary Chips with Popover */}
            <section id="stage-glossary" style={{ scrollMarginTop: 12, marginTop: 22, paddingTop: 16, borderTop: '1px solid var(--hairline)' }}>
              <div className="eyebrow" style={{ marginBottom: 8 }}>
                Chapter {chapter.chapterId} Glossary ({chapterGlossary.length} terms)
              </div>
              <div className="flex-row flex-wrap" style={{ gap: '6px 10px' }}>
                {chapterGlossary.map((g) => (
                  <button
                    key={g.id}
                    type="button"
                    className="glossary-term-btn small"
                    onClick={() => setSelectedGlossary(selectedGlossary?.id === g.id ? null : g)}
                  >
                    {g.term}
                  </button>
                ))}
              </div>
              {selectedGlossary && (
                <div className="glossary-popover" role="region" aria-label={`Glossary definition: ${selectedGlossary.term}`}>
                  <div className="flex-between" style={{ marginBottom: 4 }}>
                    <strong className="small">{selectedGlossary.term}</strong>
                    <span className="mono xs muted">Ch {selectedGlossary.chapterId}</span>
                  </div>
                  <p className="xs secondary" style={{ margin: 0 }}><RichText text={selectedGlossary.definition} /></p>
                  {selectedGlossary.codeExample && (
                    <pre className="mono xs" style={{ margin: '6px 0 0', padding: '6px 8px', background: 'var(--bg-sunken)', border: '1px solid var(--hairline)' }}>
                      {selectedGlossary.codeExample}
                    </pre>
                  )}
                </div>
              )}
            </section>

            {/* Lesson Completion & Next Chapter Actions */}
            <div className="lesson-footer-actions">
              <button
                type="button"
                className={`btn ${isLessonDone ? '' : 'btn-primary'}`}
                onClick={() => toggleLessonComplete(chapter.chapterId)}
              >
                <CheckIcon size={14} />
                <span>{isLessonDone ? 'Lesson Completed (Undo)' : 'Mark Lesson Complete'}</span>
              </button>
              <button
                type="button"
                className="btn"
                onClick={() => setProseMode('practice')}
              >
                <span>Practice Labs ({chapterExercises.length})</span>
              </button>
              {nextChapter && (
                <button
                  type="button"
                  className="btn btn-ghost"
                  onClick={() => openChapter(nextChapter.chapterId)}
                >
                  <span>Next: Ch {nextChapter.chapterId}</span>
                  <ArrowRightIcon size={14} />
                </button>
              )}
            </div>
          </div>
        )}

        {proseMode === 'practice' && (
          <div style={{ padding: 14 }} className="stack-sm">
            <div className="eyebrow" style={{ marginBottom: 4 }}>
              Chapter {chapter.chapterId} Exercises &amp; Labs
            </div>
            {chapterExercises.map((ex) => {
              const selected = activeExercise?.id === ex.id;
              const solved = Boolean(solvedExercises[ex.id]);
              return (
                <button
                  key={ex.id}
                  type="button"
                  onClick={() => {
                    setActiveExercise(ex.id);
                    onLoadSnippet(ex.starterCode, ex.defaultLens, ex.stdinSample);
                  }}
                  style={{
                    width: '100%',
                    textAlign: 'left',
                    padding: '10px 12px',
                    border: `1px solid ${selected ? 'var(--accent-cobalt)' : 'var(--hairline)'}`,
                    borderLeft: `3px solid ${solved ? 'var(--status-success)' : selected ? 'var(--accent-cobalt)' : 'var(--hairline-strong)'}`,
                    background: selected ? 'var(--accent-cobalt-soft)' : 'var(--bg-surface)',
                    cursor: 'pointer',
                  }}
                >
                  <div className="flex-between" style={{ marginBottom: 2 }}>
                    <span className="mono xs" style={{ fontWeight: 600, color: 'var(--accent-cobalt)' }}>
                      {ex.code}
                    </span>
                    <span className={`badge ${solved ? 'badge-pass' : ''}`}>
                      {solved ? 'Solved' : ex.difficulty}
                    </span>
                  </div>
                  <div className="small" style={{ fontWeight: 600 }}>{ex.title}</div>
                  <p className="xs muted" style={{ margin: '3px 0 0' }}><RichText text={ex.prompt} /></p>
                </button>
              );
            })}
          </div>
        )}

        {proseMode === 'qa' && (
          <QaEngineerBoard
            exercise={
              activeExercise ??
              chapterExercises.find((e) => e.examplar) ??
              chapterExercises[0]
            }
          />
        )}

        {proseMode === 'mentor' && (
          <SocraticMentorPanel
            workspaceKey={activeExercise?.id ?? `ch-${chapter.chapterId}`}
            chapterId={chapter.chapterId}
            code={code}
            referenceSolution={activeExercise?.referenceSolution ?? chapter.defaultCode}
            lastResult={lastResult}
          />
        )}

        {proseMode === 'tutor' && (
          <AiTutorPanel
            code={code}
            selectedCode={selectedCode}
            executionStatus={executionStatus}
            lastResult={lastResult}
            currentStep={currentStep}
            onApplySuggestedCode={(next) => {
              if (onApplySuggestedCode) onApplySuggestedCode(next);
              else onLoadSnippet(next);
            }}
          />
        )}
      </div>
    </section>
  );
}
