import { useState } from 'react';
import { QUIZ_QUESTIONS, SUMMATIVE_EXAMS } from '../../data/assessments';
import { apiClient } from '../../services/apiClient';
import { pyodideClient } from '../../runtime/pyodideClient';
import { useStudioStore } from '../../store/useStudioStore';
import { AlertIcon, CheckIcon, LockIcon, PlayIcon } from '../../components/Icons';
import { RichText } from '../../components/RichText';

export function AssessmentsView() {
  const quizAnswers = useStudioStore((s) => s.quizAnswers);
  const answerQuiz = useStudioStore((s) => s.answerQuiz);
  const user = useStudioStore((s) => s.user);
  const openAuth = useStudioStore((s) => s.openAuth);
  const pushToast = useStudioStore((s) => s.pushToast);
  const hydrateFromBackend = useStudioStore((s) => s.hydrateFromBackend);

  const [tab, setTab] = useState<'quizzes' | 'exams'>('quizzes');
  const [activeExamId, setActiveExamId] = useState<string>(SUMMATIVE_EXAMS[0].id);
  const [examCode, setExamCode] = useState<Record<string, string>>({});
  const [examReceipts, setExamReceipts] = useState<
    Record<
      string,
      {
        score: string;
        passedCode: boolean;
        astOk: boolean;
        stdout: string;
        ts: string;
        serverSigned?: string;
        astNotes?: string[];
      }
    >
  >({});
  const [grading, setGrading] = useState(false);

  const activeExam = SUMMATIVE_EXAMS.find((e) => e.id === activeExamId) ?? SUMMATIVE_EXAMS[0];
  const code = examCode[activeExam.id] ?? activeExam.codingPrompt.starterCode;

  const submitExamCheck = async () => {
    setGrading(true);
    try {
      if (user) {
        // Execute code in browser Pyodide 314 WASM (never on untrusted API host)
        const exec = await pyodideClient.runPython(code, [], false);
        const clientStdout = exec.ok ? exec.stdout : exec.error?.traceback ?? exec.stderr;
        const res = await apiClient.submitExam(activeExam.id, code, quizAnswers, {
          clientStdout,
          clientOk: exec.ok,
        });
        setExamReceipts((prev) => ({
          ...prev,
          [activeExam.id]: {
            score: `${res.mcqCorrect}/${res.mcqTotal} MCQ · Code ${res.codePassed ? 'PASS' : 'FAIL'}`,
            passedCode: res.codePassed,
            astOk: res.astPassed,
            stdout: res.stdout,
            ts: new Date(res.gradedAt).toLocaleTimeString(),
            serverSigned: res.signature,
            astNotes: res.astNotes,
          },
        }));
        pushToast(
          `Exam validated (${res.executionMode ?? 'client-pyodide+server-ast'}) · Receipt ${res.signature.slice(0, 8)}…`,
          res.codePassed ? 'success' : 'info'
        );
        hydrateFromBackend();
      } else {
        const exec = await pyodideClient.runPython(code, [], false);
        const passedCode =
          exec.ok &&
          activeExam.codingPrompt.expectedContains.every((s) =>
            exec.stdout.toLowerCase().includes(s.toLowerCase())
          );
        const req = activeExam.codingPrompt.requiredAst ?? [];
        const astOk = req.every((r) => {
          if (r === 'hasParamSql') return Boolean(exec.astSummary?.hasParamSql);
          return Boolean(exec.astSummary?.nodeTypes.includes(r));
        });
        const correctMcqs = activeExam.questions.filter(
          (q) => quizAnswers[q.id] === q.correctOptionId
        ).length;
        setExamReceipts((prev) => ({
          ...prev,
          [activeExam.id]: {
            score: `${correctMcqs}/${activeExam.questions.length} MCQ · Code ${passedCode ? 'PASS' : 'FAIL'}`,
            passedCode,
            astOk,
            stdout: exec.ok ? exec.stdout : exec.error?.message ?? 'Error',
            ts: new Date().toLocaleTimeString(),
          },
        }));
      }
    } catch (err) {
      pushToast(err instanceof Error ? err.message : 'Grading failed', 'error');
    } finally {
      setGrading(false);
    }
  };

  return (
    <div className="scroll-page">
      <div className="page-container">
        <div className="page-header">
          <div>
            <span className="eyebrow">Formative Quizzes &amp; Summative Tests</span>
            <h1 className="display-title" style={{ marginTop: 4 }}>
              Assessments
            </h1>
            <p className="small secondary" style={{ margin: '8px 0 0', maxWidth: '66ch' }}>
              Chapter quizzes deliver per-distractor misconception rationale and update PFA Knowledge Component probabilities. Signed-in learners submit exams to the FastAPI backend for AST rubric checks and signed SQLite receipts.
            </p>
          </div>
          <div className="seg-group" role="tablist">
            <button type="button" role="tab" className="seg-btn" aria-selected={tab === 'quizzes'} onClick={() => setTab('quizzes')}>
              Chapter Quizzes ({QUIZ_QUESTIONS.length})
            </button>
            <button type="button" role="tab" className="seg-btn" aria-selected={tab === 'exams'} onClick={() => setTab('exams')}>
              Unit &amp; Final Exams (5)
            </button>
          </div>
        </div>

        {tab === 'quizzes' && (
          <div className="stack-md">
            {QUIZ_QUESTIONS.map((q) => {
              const picked = quizAnswers[q.id];
              const isCorrect = picked === q.correctOptionId;
              return (
                <article
                  key={q.id}
                  style={{
                    border: '1px solid var(--hairline)',
                    borderLeft: `3px solid ${!picked ? 'var(--hairline-strong)' : isCorrect ? 'var(--status-success)' : 'var(--status-error)'}`,
                    borderRadius: 'var(--radius-sm)',
                    background: 'var(--bg-surface)',
                    padding: 20,
                  }}
                  className="stack-sm"
                >
                  <div className="flex-between flex-wrap">
                    <span className="eyebrow" style={{ color: 'var(--accent-cobalt)' }}>
                      Chapter {q.chapterId} · {q.type.toUpperCase()}
                    </span>
                    <span className="mono xs muted">{q.kcId}</span>
                  </div>
                  <p style={{ fontWeight: 600, margin: 0, fontSize: '1rem' }}>
                    <RichText text={q.prompt} />
                  </p>
                  {q.code && (
                    <pre className="mono xs" style={{ margin: 0, padding: '10px 12px', background: 'var(--bg-sunken)', border: '1px solid var(--hairline)', borderRadius: 'var(--radius-xs)' }}>
                      {q.code}
                    </pre>
                  )}
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(240px, 100%), 1fr))', gap: 10 }}>
                    {q.options.map((opt) => {
                      const active = picked === opt.id;
                      const right = opt.id === q.correctOptionId;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => answerQuiz(q.id, opt.id, q.kcId, right)}
                          style={{
                            textAlign: 'left',
                            padding: '11px 14px',
                            borderRadius: 'var(--radius-xs)',
                            border: `1px solid ${active ? (right ? 'var(--status-success)' : 'var(--status-error)') : 'var(--hairline-strong)'}`,
                            background: active ? (right ? 'var(--status-success-soft)' : 'var(--status-error-soft)') : 'var(--bg-canvas)',
                            cursor: 'pointer',
                          }}
                        >
                          <div className="small" style={{ fontWeight: 500 }}>
                            <strong className="mono">{opt.id.toUpperCase()}.</strong> <RichText text={opt.label} />
                          </div>
                          {picked && active && (
                            <div className="xs secondary" style={{ marginTop: 6 }}>
                              <RichText text={opt.rationale} />
                            </div>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </article>
              );
            })}
          </div>
        )}

        {tab === 'exams' && (
          <div className="stack-lg">
            {user ? (
              <div className="lab-callout lab-callout-success" style={{ margin: 0 }}>
                <strong className="small">Safe Hybrid Grading Active (Pyodide 314 + Server AST)</strong>
                <p className="xs secondary" style={{ margin: '3px 0 0' }}>
                  Code runs safely inside your browser&apos;s Pyodide 314 WASM runtime — never in an unrestricted backend process. The FastAPI backend privately grades MCQs, runs AST rubric &amp; safety checks, and stores an HMAC-SHA256 signed receipt.
                </p>
              </div>
            ) : (
              <div className="lab-callout lab-callout-warn flex-between flex-wrap" style={{ margin: 0 }}>
                <div>
                  <strong className="small">Guest Practice Mode</strong>
                  <p className="xs secondary" style={{ margin: '3px 0 0' }}>
                    Sign in to submit exams to the authoritative backend grader and save signed receipts.
                  </p>
                </div>
                <button type="button" className="btn btn-sm btn-primary" onClick={() => openAuth('signin')}>
                  <LockIcon size={13} />
                  <span>Sign In to Grade</span>
                </button>
              </div>
            )}

            <div className="flex-row flex-wrap">
              {SUMMATIVE_EXAMS.map((ex) => (
                <button
                  key={ex.id}
                  type="button"
                  className={`btn btn-sm ${activeExam.id === ex.id ? 'btn-primary' : ''}`}
                  onClick={() => setActiveExamId(ex.id)}
                >
                  {ex.chaptersCovered}
                </button>
              ))}
            </div>

            <div style={{ border: '1px solid var(--hairline-strong)', borderRadius: 'var(--radius-sm)', background: 'var(--bg-surface)', padding: 22 }} className="stack-md">
              <div className="flex-between flex-wrap">
                <div>
                  <h2 style={{ fontSize: 20 }}>{activeExam.title}</h2>
                  <p className="small secondary" style={{ margin: '4px 0 0' }}>{activeExam.description}</p>
                </div>
                <span className="badge mono tnum">{activeExam.durationMinutes} min · Mentor disabled</span>
              </div>

              <div>
                <label htmlFor="exam-code-area" className="field-label">
                  Coding Task: {activeExam.codingPrompt.title}
                </label>
                <p className="xs muted" style={{ margin: '0 0 8px' }}>
                  <RichText text={activeExam.codingPrompt.prompt} />
                </p>
                <textarea
                  id="exam-code-area"
                  rows={8}
                  className="field-textarea field-textarea-mono"
                  value={code}
                  onChange={(e) => setExamCode((prev) => ({ ...prev, [activeExam.id]: e.target.value }))}
                />
              </div>

              <div className="flex-row">
                <button type="button" className="btn btn-primary" disabled={grading} onClick={submitExamCheck}>
                  <PlayIcon size={14} />
                  <span>{grading ? 'Grading…' : user ? 'Submit to Server Grader' : 'Run Practice Check (Pyodide)'}</span>
                </button>
              </div>

              {examReceipts[activeExam.id] && (
                <div className={`lab-callout ${examReceipts[activeExam.id].passedCode && examReceipts[activeExam.id].astOk ? 'lab-callout-success' : 'lab-callout-warn'}`} style={{ margin: 0 }}>
                  <div className="flex-between flex-wrap">
                    <span className="small flex-row" style={{ fontWeight: 600 }}>
                      {examReceipts[activeExam.id].passedCode ? <CheckIcon size={14} /> : <AlertIcon size={14} />}
                      <span>{examReceipts[activeExam.id].score}</span>
                    </span>
                    <span className="mono xs muted">
                      AST: {examReceipts[activeExam.id].astOk ? 'PASS' : 'CHECK'} · {examReceipts[activeExam.id].ts}
                      {examReceipts[activeExam.id].serverSigned ? ` · Sig: ${examReceipts[activeExam.id].serverSigned}` : ''}
                    </span>
                  </div>
                  {examReceipts[activeExam.id].astNotes && examReceipts[activeExam.id].astNotes!.length > 0 && (
                    <p className="xs muted" style={{ margin: '6px 0 0' }}>
                      {examReceipts[activeExam.id].astNotes!.join(' · ')}
                    </p>
                  )}
                  <pre className="stdout-pre xs" style={{ marginTop: 8 }}>{examReceipts[activeExam.id].stdout}</pre>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
