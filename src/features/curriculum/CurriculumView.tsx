import { useMemo, useState } from 'react';
import { RichText } from '../../components/RichText';
import { CHAPTERS } from '../../data/chapters';
import { EXERCISES } from '../../data/exercises';
import { GLOSSARY } from '../../data/glossary';
import { useStudioStore } from '../../store/useStudioStore';

export function CurriculumView() {
  const openChapter = useStudioStore((s) => s.openChapter);
  const solvedExercises = useStudioStore((s) => s.solvedExercises);
  const completedLessons = useStudioStore((s) => s.completedLessons);
  const kcMastery = useStudioStore((s) => s.kcMastery);

  const [tab, setTab] = useState<'matrix' | 'glossary' | 'exercises' | 'dag'>('matrix');
  const [search, setSearch] = useState('');
  const [chFilter, setChFilter] = useState<number>(0);

  const filteredGlossary = useMemo(() => {
    const q = search.trim().toLowerCase();
    return GLOSSARY.filter((g) => {
      if (chFilter > 0 && g.chapterId !== chFilter) return false;
      if (!q) return true;
      return g.term.toLowerCase().includes(q) || g.definition.toLowerCase().includes(q);
    });
  }, [search, chFilter]);

  const filteredExercises = useMemo(() => {
    const q = search.trim().toLowerCase();
    return EXERCISES.filter((e) => {
      if (chFilter > 0 && e.chapterId !== chFilter) return false;
      if (!q) return true;
      return (
        e.title.toLowerCase().includes(q) ||
        e.prompt.toLowerCase().includes(q) ||
        e.code.toLowerCase().includes(q)
      );
    });
  }, [search, chFilter]);

  const allKcs = CHAPTERS.flatMap((c) => c.kcs);

  return (
    <div className="scroll-page">
      <div className="page-container">
        <div className="page-header">
          <div>
            <span className="eyebrow">Learning Path &amp; Reference</span>
            <h1 className="display-title" style={{ marginTop: 4 }}>
              Curriculum Catalog
            </h1>
            <p className="small secondary" style={{ margin: '6px 0 0', maxWidth: '64ch' }}>
              Explore all 12 interactive chapters, {GLOSSARY.length} glossary definitions, {EXERCISES.length} hands-on labs, and the prerequisite skill graph.
            </p>
          </div>
          <div className="seg-group" role="tablist" aria-label="Curriculum views">
            {(
              [
                ['matrix', 'Chapters (12)'],
                ['glossary', `Glossary (${GLOSSARY.length})`],
                ['exercises', `Labs (${EXERCISES.length})`],
                ['dag', 'Skill Graph'],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                role="tab"
                className="seg-btn"
                aria-selected={tab === id}
                onClick={() => setTab(id)}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        {(tab === 'glossary' || tab === 'exercises') && (
          <div className="flex-row flex-wrap" style={{ marginBottom: 16 }}>
            <input
              aria-label={`Search ${tab}`}
              className="field-input"
              style={{ width: 'min(320px, 100%)' }}
              placeholder={tab === 'glossary' ? 'Filter terms or definitions…' : 'Filter exercises or labs…'}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            <select
              aria-label="Filter by chapter"
              className="select-compact"
              value={chFilter}
              onChange={(e) => setChFilter(Number(e.target.value))}
            >
              <option value={0}>All Chapters (1–12)</option>
              {CHAPTERS.map((c) => (
                <option key={c.chapterId} value={c.chapterId}>
                  Ch {c.chapterId}: {c.shortTitle}
                </option>
              ))}
            </select>
          </div>
        )}

        {tab === 'matrix' && (
          <div className="stack-lg">
            <div style={{ overflowX: 'auto' }}>
              <table className="lab-table">
                <thead>
                  <tr>
                    <th>Ch</th>
                    <th>Title</th>
                    <th>Terms / Labs / Figs</th>
                    <th>Interactive Visualizer</th>
                    <th>Open</th>
                  </tr>
                </thead>
                <tbody>
                  {CHAPTERS.map((ch) => (
                    <tr key={ch.chapterId}>
                      <td className="mono tnum" style={{ fontWeight: 600, color: 'var(--accent-cobalt)' }}>
                        {String(ch.chapterId).padStart(2, '0')}
                      </td>
                      <td>
                        <strong>{ch.title}</strong>
                        {completedLessons[ch.chapterId] && (
                          <span className="badge badge-pass" style={{ marginLeft: 8 }}>Done</span>
                        )}
                        <div className="xs muted"><RichText text={ch.summary} /></div>
                      </td>
                      <td className="mono xs tnum">
                        {ch.sourceCounts.targetGlossary} / {ch.sourceCounts.targetExercises} / {ch.sourceCounts.figures}
                      </td>
                      <td className="small secondary">{ch.signatureVisualizer}</td>
                      <td>
                        <button
                          type="button"
                          className="btn btn-sm"
                          onClick={() => openChapter(ch.chapterId)}
                        >
                          Open
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {tab === 'glossary' && (
          <div style={{ overflowX: 'auto' }}>
            <table className="lab-table">
              <thead>
                <tr>
                  <th>Term</th>
                  <th>Ch</th>
                  <th>Definition</th>
                </tr>
              </thead>
              <tbody>
                {filteredGlossary.map((g) => (
                  <tr key={g.id}>
                    <td style={{ fontWeight: 600 }}>{g.term}</td>
                    <td className="mono xs tnum">Ch {g.chapterId}</td>
                    <td className="small secondary">
                      <RichText text={g.definition} />
                      {g.codeExample && (
                        <div className="mono xs muted" style={{ marginTop: 4 }}>
                          <code className="inline-code">{g.codeExample}</code>
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {tab === 'exercises' && (
          <div style={{ overflowX: 'auto' }}>
            <table className="lab-table">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Exercise / Lab</th>
                  <th>Level</th>
                  <th>Practice Modes</th>
                  <th>Status</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {filteredExercises.map((ex) => {
                  const solved = Boolean(solvedExercises[ex.id]);
                  return (
                    <tr key={ex.id}>
                      <td className="mono xs tnum" style={{ color: 'var(--accent-cobalt)', fontWeight: 600 }}>
                        {ex.code}
                      </td>
                      <td>
                        <strong className="small">{ex.title}</strong>
                        <div className="xs muted"><RichText text={ex.prompt} /></div>
                      </td>
                      <td>
                        <span className="badge">{ex.difficulty}</span>
                      </td>
                      <td className="xs muted">
                        {[
                          ex.parsons ? 'Parsons' : '',
                          ex.faded ? 'Faded' : '',
                          ex.examplar ? 'QA Gate' : '',
                          ex.transfer ? 'Transfer' : '',
                        ]
                          .filter(Boolean)
                          .join(' · ') || '4-Rung'}
                      </td>
                      <td>
                        <span className={`badge ${solved ? 'badge-pass' : ''}`}>
                          {solved ? 'Solved' : 'Ready'}
                        </span>
                      </td>
                      <td>
                        <button
                          type="button"
                          className="btn btn-sm"
                          onClick={() => openChapter(ex.chapterId, ex.id)}
                        >
                          Launch
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {tab === 'dag' && (
          <div className="stack-md">
            <p className="small secondary" style={{ margin: 0, maxWidth: '68ch' }}>
              Prerequisite skill graph connecting Chapters 1–12. Each node reflects live mastery probability computed from your practice attempts.
            </p>
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fill, minmax(min(220px, 100%), 1fr))',
                gap: 10,
              }}
            >
              {allKcs.map((kc) => {
                const prob = kcMastery[kc.kcId]?.pfaProb ?? 0.35;
                const band = prob >= 0.8 ? 'high' : prob < 0.45 ? 'low' : 'mid';
                return (
                  <div
                    key={kc.kcId}
                    style={{
                      border: '1px solid var(--hairline)',
                      borderRadius: 'var(--radius-sm)',
                      background: 'var(--bg-surface)',
                      padding: 12,
                    }}
                    className="stack-sm"
                  >
                    <div className="flex-between">
                      <span className="mono xs muted">{kc.kcId}</span>
                      <span className="mono xs tnum" style={{ fontWeight: 700 }}>
                        {Math.round(prob * 100)}%
                      </span>
                    </div>
                    <div className="small" style={{ fontWeight: 600 }}>{kc.label}</div>
                    <div className="mastery-bar-track">
                      <div className="mastery-bar-fill" data-band={band} style={{ width: `${Math.round(prob * 100)}%` }} />
                    </div>
                    <div className="xs muted">
                      Prereqs: {kc.prerequisites.length > 0 ? kc.prerequisites.join(', ') : 'None (entry root)'}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
