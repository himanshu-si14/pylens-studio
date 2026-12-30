import { useState } from 'react';
import { CHAPTERS } from '../../data/chapters';
import { previewIntervals, type FsrsRating } from '../../services/fsrs';
import { ALL_ERROR_FAMILIES, getUnscaffoldingStage, recommendRung } from '../../services/pfa';
import { useStudioStore } from '../../store/useStudioStore';

/**
 * Calm Mastery & FSRS Telemetry Dashboard (PRD §4.3 Component #9 & §6.2).
 * Deliberately omits streak-loss guilt, XP confetti, and competitive leaderboards.
 */
export function MasteryView() {
  const kcMastery = useStudioStore((s) => s.kcMastery);
  const fsrsCards = useStudioStore((s) => s.fsrsCards);
  const fsrsTarget = useStudioStore((s) => s.fsrsTargetRetention);
  const rateFsrsCard = useStudioStore((s) => s.rateFsrsCard);
  const errorMastery = useStudioStore((s) => s.errorMastery);
  const recordErrorOutcome = useStudioStore((s) => s.recordErrorOutcome);
  const openChapter = useStudioStore((s) => s.openChapter);
  const setActiveRung = useStudioStore((s) => s.setActiveRung);

  const [revealed, setRevealed] = useState<Record<string, boolean>>({});

  const allCardDefs = CHAPTERS.flatMap((ch) =>
    ch.mnemonicCards.map((mc) => ({ ch, mc, state: fsrsCards[mc.id] }))
  );
  const dueCards = allCardDefs.filter((x) => x.state && x.state.dueAt <= Date.now());

  const allKcs = CHAPTERS.flatMap((c) => c.kcs);
  const weakest = [...allKcs].sort(
    (a, b) => (kcMastery[a.kcId]?.pfaProb ?? 0.5) - (kcMastery[b.kcId]?.pfaProb ?? 0.5)
  )[0];

  return (
    <div className="scroll-page">
      <div className="page-container">
        <div className="page-header">
          <div>
            <span className="eyebrow">PFA + FSRS Adaptive Engine</span>
            <h1 className="display-title" style={{ marginTop: 4 }}>
              Mastery &amp; Review Queue
            </h1>
            <p className="small secondary" style={{ margin: '6px 0 0', maxWidth: '64ch' }}>
              Calm competency telemetry powered by Performance Factors Analysis (PFA) and Free Spaced Repetition Scheduler (FSRS · {Math.round(fsrsTarget * 100)}% target retention). No streak guilt, no XP confetti, no leaderboards.
            </p>
          </div>
          {weakest && (
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => {
                setActiveRung(recommendRung(kcMastery[weakest.kcId]?.pfaProb ?? 0.4));
                openChapter(weakest.chapterId);
              }}
            >
              Jump to Weakest Prerequisite (Ch {weakest.chapterId})
            </button>
          )}
        </div>

        {/* Due FSRS Parameterized Review Queue */}
        <section style={{ marginBottom: 32 }}>
          <div className="flex-between" style={{ marginBottom: 12 }}>
            <h2 className="section-title">Due FSRS Review Cards</h2>
            <span className="badge badge-cobalt tnum">{dueCards.length} due now</span>
          </div>

          {dueCards.length === 0 ? (
            <div className="lab-callout lab-callout-success" style={{ margin: 0 }}>
              <span className="small">All scheduled margin cards are currently caught up! Next intervals appear inside each chapter as retrievability decays.</span>
            </div>
          ) : (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(260px, 100%), 1fr))', gap: 12 }}>
              {dueCards.map(({ ch, mc, state }) => {
                const variant = mc.variants[(state.paramSeed - 1) % mc.variants.length];
                const isOpen = Boolean(revealed[mc.id]);
                const ints = previewIntervals(state, fsrsTarget);
                return (
                  <div key={mc.id} className="mnemonic-card" style={{ margin: 0 }}>
                    <div className="flex-between" style={{ marginBottom: 6 }}>
                      <span className="eyebrow">Ch {ch.chapterId} · {mc.title}</span>
                      <span className="mono xs muted tnum">
                        D={state.difficulty.toFixed(1)} S={state.stability.toFixed(1)}d
                      </span>
                    </div>
                    <p className="small" style={{ margin: '0 0 6px' }}>{variant.prompt}</p>
                    {variant.code && (
                      <pre className="mono xs" style={{ margin: '0 0 8px', padding: '6px 8px', background: 'var(--bg-sunken)', border: '1px solid var(--hairline)' }}>
                        {variant.code}
                      </pre>
                    )}
                    {!isOpen ? (
                      <button type="button" className="btn btn-sm" onClick={() => setRevealed((p) => ({ ...p, [mc.id]: true }))}>
                        Show Answer
                      </button>
                    ) : (
                      <div className="stack-sm">
                        <div className="small" style={{ fontWeight: 600, color: 'var(--status-success)' }}>
                          {variant.answer}
                        </div>
                        <p className="xs secondary" style={{ margin: 0 }}>{variant.explanation}</p>
                        <div className="flex-row flex-wrap">
                          {([[1, 'Again'], [2, 'Hard'], [3, 'Good'], [4, 'Easy']] as Array<[FsrsRating, string]>).map(([r, label]) => (
                            <button
                              key={r}
                              type="button"
                              className="btn btn-sm"
                              onClick={() => {
                                rateFsrsCard(mc.id, r);
                                setRevealed((p) => ({ ...p, [mc.id]: false }));
                              }}
                            >
                              {label} ({ints[r]})
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Chapter 1–12 PFA Mastery Bars */}
        <section style={{ marginBottom: 32 }}>
          <h2 className="section-title" style={{ marginBottom: 12 }}>
            Chapter Mastery (PFA Logistic Probabilities)
          </h2>
          <div style={{ borderTop: '1px solid var(--hairline)' }}>
            {CHAPTERS.map((ch) => {
              const avg =
                ch.kcs.reduce((acc, kc) => acc + (kcMastery[kc.kcId]?.pfaProb ?? 0.35), 0) /
                Math.max(1, ch.kcs.length);
              const pct = Math.round(avg * 100);
              const rung = recommendRung(avg);
              const band = avg >= 0.8 ? 'high' : avg < 0.45 ? 'low' : 'mid';
              return (
                <div key={ch.chapterId} className="mastery-row">
                  <span className="mono xs muted tnum">CH {String(ch.chapterId).padStart(2, '0')}</span>
                  <span className="small" style={{ fontWeight: 500 }}>{ch.shortTitle}</span>
                  <div className="mastery-bar-track">
                    <div className="mastery-bar-fill" data-band={band} style={{ width: `${pct}%` }} />
                  </div>
                  <span className="mono xs tnum" style={{ textAlign: 'right', fontWeight: 600 }}>{pct}%</span>
                  <button
                    type="button"
                    className="btn btn-sm"
                    onClick={() => {
                      setActiveRung(rung);
                      openChapter(ch.chapterId);
                    }}
                  >
                    Rung {rung} →
                  </button>
                </div>
              );
            })}
          </div>
        </section>

        {/* Progressive Error Unscaffolding Stages 1-3 */}
        <section>
          <div className="flex-between flex-wrap" style={{ marginBottom: 12 }}>
            <h2 className="section-title">Progressive Error Unscaffolding (Stages 1 → 3)</h2>
            <span className="xs muted">&lt;40% Stage 1 (shown) · 40–75% Stage 2 (collapsed) · &gt;75% Stage 3 (raw only)</span>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(240px, 100%), 1fr))', gap: 10 }}>
            {ALL_ERROR_FAMILIES.map((fam) => {
              const val = errorMastery[fam] ?? 0.25;
              const stage = getUnscaffoldingStage(val);
              return (
                <div key={fam} style={{ border: '1px solid var(--hairline)', background: 'var(--bg-surface)', padding: 12 }} className="stack-sm">
                  <div className="flex-between">
                    <code className="small" style={{ fontWeight: 600 }}>{fam}</code>
                    <span className={`badge ${stage === 3 ? 'badge-pass' : stage === 2 ? 'badge-cobalt' : ''}`}>
                      Stage {stage}
                    </span>
                  </div>
                  <div className="mastery-bar-track">
                    <div className="mastery-bar-fill" data-band={stage === 3 ? 'high' : stage === 1 ? 'low' : 'mid'} style={{ width: `${Math.round(val * 100)}%` }} />
                  </div>
                  <div className="flex-between xs muted">
                    <span className="mono tnum">{Math.round(val * 100)}% mastery</span>
                    <button
                      type="button"
                      className="btn btn-sm btn-ghost"
                      style={{ height: 22, padding: '0 6px', fontSize: 11 }}
                      onClick={() => recordErrorOutcome(fam, true)}
                    >
                      Mark resolved +
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
}
