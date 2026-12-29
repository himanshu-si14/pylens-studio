import { useState } from 'react';
import type { ExerciseData } from '../../types/schema';
import { CheckIcon } from '../../components/Icons';

interface Props {
  exercise: ExerciseData;
  onSolved: () => void;
}

/**
 * Rung 2: Faded Worked Example (PRD §2.3).
 * Replaces 30–50% of core expressions with inline active-recall fill-in blanks.
 */
export function FadedEditor({ exercise, onSolved }: Props) {
  const faded = exercise.faded;
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [checked, setChecked] = useState<{ ok: boolean; msg: string } | null>(null);

  if (!faded) {
    return (
      <div style={{ padding: 14 }} className="stack-sm">
        <div className="eyebrow">Rung 2 · Subgoal Checklist (Faded View)</div>
        <ol className="small secondary" style={{ margin: 0, paddingLeft: 18 }}>
          {exercise.subgoals.map((sg, i) => (
            <li key={i} style={{ marginBottom: 4 }}>{sg}</li>
          ))}
        </ol>
        <p className="xs muted" style={{ margin: 0 }}>
          Complete this exercise directly in the Rung 3 CodeMirror editor using the subgoals above as read-only anchors.
        </p>
      </div>
    );
  }

  const checkBlanks = () => {
    for (const blank of faded.blanks) {
      const val = (answers[blank.token] ?? '').trim();
      const validSet = [blank.expected, ...(blank.acceptAlternatives ?? [])];
      if (!validSet.includes(val)) {
        setChecked({
          ok: false,
          msg: `Blank ${blank.token}: hint — ${blank.hint}`,
        });
        return;
      }
    }
    setChecked({ ok: true, msg: 'PASS — All faded blanks recalled accurately! Ready for Rung 3 independent coding.' });
    onSolved();
  };

  return (
    <div style={{ padding: 14 }} className="stack-md">
      <div>
        <div className="eyebrow" style={{ marginBottom: 4 }}>Rung 2 · Faded Worked Example</div>
        <p className="xs muted" style={{ margin: 0 }}>
          Fill in the missing expressions anchored inside the scaffolded template.
        </p>
      </div>

      <pre
        className="mono"
        style={{
          margin: 0,
          padding: 12,
          background: 'var(--bg-sunken)',
          border: '1px solid var(--hairline)',
          fontSize: 12.5,
          lineHeight: 1.7,
          overflowX: 'auto',
        }}
      >
        {faded.template}
      </pre>

      <div className="stack-sm">
        {faded.blanks.map((b) => (
          <div key={b.token} style={{ display: 'grid', gridTemplateColumns: '84px minmax(0, 1fr)', gap: 8, alignItems: 'center' }}>
            <label htmlFor={`blank-${b.token}`} className="mono xs" style={{ fontWeight: 600 }}>
              {b.token}
            </label>
            <input
              id={`blank-${b.token}`}
              className="field-input field-input-mono"
              value={answers[b.token] ?? ''}
              placeholder={b.hint}
              onChange={(e) => {
                setAnswers((prev) => ({ ...prev, [b.token]: e.target.value }));
                setChecked(null);
              }}
            />
          </div>
        ))}
      </div>

      <div>
        <button type="button" className="btn btn-primary btn-sm" onClick={checkBlanks}>
          <CheckIcon size={13} />
          <span>Verify Blanks</span>
        </button>
      </div>

      {checked && (
        <div className={`lab-callout ${checked.ok ? 'lab-callout-success' : 'lab-callout-warn'}`} role="status" style={{ margin: 0 }}>
          <span className="small">{checked.msg}</span>
        </div>
      )}
    </div>
  );
}
