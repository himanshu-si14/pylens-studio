import { useState } from 'react';
import { pyodideClient } from '../../runtime/pyodideClient';
import { useStudioStore } from '../../store/useStudioStore';
import type { ExerciseData, QaRunResult, QaTestCase } from '../../types/schema';
import { AlertIcon, BugIcon, CheckIcon, CrossIcon, PlayIcon } from '../../components/Icons';

interface Props {
  exercise: ExerciseData;
}

/**
 * Examplar "QA Engineer" Bug Board (PRD §2.4 & §4.3 Component #7).
 * Tests learner-authored assertions against hidden Wheat (reference) and
 * Chaffs (3–5 conceptual mutants) inside Pyodide 314.
 */
export function QaEngineerBoard({ exercise }: Props) {
  const examplar = exercise.examplar;
  const recordEffort = useStudioStore((s) => s.recordEffort);
  const recordKcAttempt = useStudioStore((s) => s.recordKcAttempt);

  const [tests, setTests] = useState<QaTestCase[]>(() =>
    examplar?.sampleAssertions ?? [
      { id: 'qa-1', inputExpr: '45, 10', expectedOutput: '475.0' },
    ]
  );
  const [running, setRunning] = useState(false);
  const [result, setResult] = useState<QaRunResult | null>(null);

  if (!examplar) {
    return (
      <div style={{ padding: 14 }} className="stack-sm">
        <div className="eyebrow">Examplar QA Engineer Gate</div>
        <p className="small secondary" style={{ margin: 0 }}>
          No mutant suite is attached to this quick drill. Open flagship exercises — <strong>Ch 3 Ex 3 (computegrade)</strong>, <strong>Ch 4 Ex 6 (computepay)</strong>, <strong>Ch 8 Ex 1 (middle)</strong>, or <strong>Ch 9 Ex 5 (extract_domain)</strong> — to test your assertions against real Wheat &amp; Chaff mutants!
        </p>
      </div>
    );
  }

  const runSuite = async () => {
    setRunning(true);
    try {
      const res = await pyodideClient.runQaSuite(
        tests.filter((t) => t.inputExpr.trim().length > 0),
        examplar.functionName,
        examplar.wheatSource,
        examplar.chaffs
      );
      setResult(res);
      recordEffort(exercise.id, { ranQa: true });
      const allCaught = res.ok && res.wheatPassed && res.mutants.every((m) => m.caught);
      if (exercise.kcIds[0]) {
        recordKcAttempt(exercise.kcIds[0], allCaught);
      }
    } catch (err) {
      setResult({
        ok: false,
        error: err instanceof Error ? err.message : String(err),
        wheatPassed: false,
        testOutcomes: [],
        mutants: [],
      });
    } finally {
      setRunning(false);
    }
  };

  const caughtCount = result?.mutants.filter((m) => m.caught).length ?? 0;

  return (
    <div style={{ padding: 14 }} className="stack-md">
      <div>
        <div className="flex-between">
          <span className="eyebrow" style={{ color: 'var(--accent-cobalt)' }}>
            Examplar QA Gate · {examplar.functionName}
          </span>
          <span className={`badge tnum ${caughtCount === examplar.chaffs.length && examplar.chaffs.length > 0 ? 'badge-pass' : ''}`}>
            {caughtCount}/{examplar.chaffs.length} Bugs Caught
          </span>
        </div>
        <p className="xs muted" style={{ margin: '4px 0 0' }}>
          Signature: <code>{examplar.signatureHint}</code>. Write 3–5 input/expected-output pairs to pass the Wheat (reference) and catch every buggy Chaff mutant!
        </p>
      </div>

      {/* Mutant Status Strip */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
        {examplar.chaffs.map((c) => {
          const outcome = result?.mutants.find((m) => m.id === c.id);
          const caught = Boolean(outcome?.caught);
          return (
            <div
              key={c.id}
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 8,
                padding: '7px 10px',
                border: `1px solid ${caught ? 'var(--status-success)' : 'var(--hairline)'}`,
                background: caught ? 'var(--status-success-soft)' : 'var(--bg-surface)',
              }}
            >
              <div className="flex-row" style={{ minWidth: 0 }}>
                <BugIcon size={14} style={{ color: caught ? 'var(--status-success)' : 'var(--ink-muted)', flexShrink: 0 }} />
                <div>
                  <div className="xs" style={{ fontWeight: 600 }}>{c.name}</div>
                  <div className="xs muted">{c.description}</div>
                </div>
              </div>
              <span className={`badge ${caught ? 'badge-pass' : ''}`}>
                {caught ? 'Caught' : 'Uncaught'}
              </span>
            </div>
          );
        })}
      </div>

      {/* Assertion Grid */}
      <div className="stack-sm">
        <div className="flex-between">
          <span className="eyebrow">Your QA Assertions</span>
          <button
            type="button"
            className="btn btn-sm"
            onClick={() =>
              setTests((prev) => [
                ...prev,
                { id: `qa-${Date.now()}`, inputExpr: '', expectedOutput: '' },
              ])
            }
          >
            + Add Case
          </button>
        </div>

        <table className="lab-table">
          <thead>
            <tr>
              <th>Args (comma-sep)</th>
              <th>Expected</th>
              <th>Status</th>
              <th aria-label="Delete" />
            </tr>
          </thead>
          <tbody>
            {tests.map((tc, idx) => {
              const out = result?.testOutcomes.find((o) => o.id === tc.id);
              return (
                <tr key={tc.id}>
                  <td>
                    <input
                      aria-label={`Arguments for test ${idx + 1}`}
                      className="field-input field-input-mono"
                      style={{ padding: '4px 6px', fontSize: 12 }}
                      value={tc.inputExpr}
                      placeholder="45, 10"
                      onChange={(e) =>
                        setTests((prev) =>
                          prev.map((x) => (x.id === tc.id ? { ...x, inputExpr: e.target.value } : x))
                        )
                      }
                    />
                  </td>
                  <td>
                    <input
                      aria-label={`Expected output for test ${idx + 1}`}
                      className="field-input field-input-mono"
                      style={{ padding: '4px 6px', fontSize: 12 }}
                      value={tc.expectedOutput}
                      placeholder="475.0"
                      onChange={(e) =>
                        setTests((prev) =>
                          prev.map((x) => (x.id === tc.id ? { ...x, expectedOutput: e.target.value } : x))
                        )
                      }
                    />
                  </td>
                  <td>
                    {!out ? (
                      <span className="xs muted">Pending</span>
                    ) : out.valid ? (
                      <span className="badge badge-pass">
                        <CheckIcon size={11} /> Valid
                      </span>
                    ) : (
                      <span className="badge badge-fail" title={`Wheat returned: ${out.wheatActual}`}>
                        <AlertIcon size={11} /> Spec Mismatch ({out.wheatActual})
                      </span>
                    )}
                  </td>
                  <td>
                    <button
                      type="button"
                      className="btn btn-icon-sm btn-ghost"
                      disabled={tests.length <= 1}
                      onClick={() => setTests((prev) => prev.filter((x) => x.id !== tc.id))}
                      aria-label="Remove test row"
                    >
                      <CrossIcon size={12} />
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <button
        type="button"
        className="btn btn-primary btn-sm"
        disabled={running}
        onClick={runSuite}
      >
        <PlayIcon size={12} />
        <span>{running ? 'Running QA Suite…' : 'Run QA Suite'}</span>
      </button>

      {result?.error && (
        <div className="lab-callout lab-callout-error" style={{ margin: 0 }}>
          <span className="xs">{result.error}</span>
        </div>
      )}
    </div>
  );
}
