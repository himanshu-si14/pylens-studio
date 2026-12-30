import { EXERCISES } from '../../data/exercises';
import { useStudioStore } from '../../store/useStudioStore';
import { CheckIcon, DatabaseIcon, RotateIcon } from '../../components/Icons';

export function AccountView() {
  const user = useStudioStore((s) => s.user);
  const openAuth = useStudioStore((s) => s.openAuth);
  const signOutUser = useStudioStore((s) => s.signOutUser);
  const hydrateFromBackend = useStudioStore((s) => s.hydrateFromBackend);
  const backendHealth = useStudioStore((s) => s.backendHealth);
  const solvedExercises = useStudioStore((s) => s.solvedExercises);
  const recentSubmissions = useStudioStore((s) => s.recentSubmissions);
  const examReceipts = useStudioStore((s) => s.examReceipts);
  const pushToast = useStudioStore((s) => s.pushToast);

  if (!user) {
    return (
      <div className="scroll-page">
        <div className="page-container" style={{ maxWidth: 680 }}>
          <div className="lab-callout" style={{ margin: '40px 0' }}>
            <h1 className="section-title" style={{ marginBottom: 8 }}>Not signed in</h1>
            <p className="small secondary" style={{ margin: '0 0 16px' }}>
              You are practicing in local guest mode. Sign in or create an account to view database sync records, submission history, and signed exam receipts.
            </p>
            <div className="flex-row">
              <button type="button" className="btn btn-primary" onClick={() => openAuth('signin')}>
                Sign In
              </button>
              <button type="button" className="btn" onClick={() => openAuth('signup')}>
                Create Account
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="scroll-page">
      <div className="page-container">
        <div className="page-header">
          <div>
            <span className="eyebrow" style={{ color: 'var(--accent-cobalt)' }}>
              Database Profile &amp; Sync Ledger
            </span>
            <h1 className="display-title" style={{ marginTop: 4 }}>
              {user.name}
            </h1>
            <p className="small secondary" style={{ margin: '6px 0 0' }}>
              {user.email} · Role: <code>{user.role}</code> · Joined {new Date(user.createdAt).toLocaleDateString()}
            </p>
          </div>
          <div className="flex-row flex-wrap">
            <button
              type="button"
              className="btn"
              onClick={async () => {
                await hydrateFromBackend();
                pushToast('Synchronized workspace with SQLite backend.', 'success');
              }}
            >
              <RotateIcon size={15} />
              <span>Sync Now</span>
            </button>
            <button type="button" className="btn btn-danger" onClick={signOutUser}>
              Sign Out
            </button>
          </div>
        </div>

        {/* Summary KPIs */}
        <section className="metric-strip">
          <div className="metric-cell">
            <div className="eyebrow">Database Engine</div>
            <div className="metric-value mono" style={{ fontSize: '1.2rem' }}>
              <span className="flex-row" style={{ gap: 8 }}>
                <DatabaseIcon size={18} style={{ color: 'var(--status-success)' }} />
                {backendHealth ? `SQLite ${backendHealth.sqliteVersion}` : 'Disconnected'}
              </span>
            </div>
          </div>
          <div className="metric-cell">
            <div className="eyebrow">Solved Labs</div>
            <div className="metric-value tnum">{Object.keys(solvedExercises).length} / {EXERCISES.length}</div>
          </div>
          <div className="metric-cell">
            <div className="eyebrow">Logged Submissions</div>
            <div className="metric-value tnum">{recentSubmissions.length}</div>
          </div>
          <div className="metric-cell">
            <div className="eyebrow">Signed Exam Receipts</div>
            <div className="metric-value tnum">{examReceipts.length}</div>
          </div>
        </section>

        {/* Server-Signed Exam Receipts */}
        <section style={{ marginBottom: 36 }}>
          <h2 className="section-title" style={{ marginBottom: 12 }}>
            Authoritative Exam Receipts
          </h2>
          {examReceipts.length === 0 ? (
            <p className="small muted">No summative exams submitted yet. Open Assessments → Unit &amp; Final Exams to earn a signed receipt.</p>
          ) : (
            <div style={{ overflowX: 'auto' }}>
              <table className="lab-table">
                <thead>
                  <tr>
                    <th>Exam</th>
                    <th>MCQ</th>
                    <th>Code</th>
                    <th>AST Rubric</th>
                    <th>Mode</th>
                    <th>HMAC Signature</th>
                    <th>Date</th>
                  </tr>
                </thead>
                <tbody>
                  {examReceipts.map((r) => (
                    <tr key={r.id}>
                      <td className="mono">{r.exam_id}</td>
                      <td className="mono tnum">{r.mcq_correct}/{r.mcq_total}</td>
                      <td>
                        <span className={`badge ${r.code_passed ? 'badge-pass' : 'badge-fail'}`}>
                          {r.code_passed ? <CheckIcon size={12} /> : null}
                          {r.code_passed ? 'PASS' : 'FAIL'}
                        </span>
                      </td>
                      <td>
                        <span className={`badge ${r.ast_passed ? 'badge-pass' : 'badge-warn'}`}>
                          {r.ast_passed ? 'PASS' : 'CHECK'}
                        </span>
                      </td>
                      <td className="mono xs muted">{r.execution_mode ?? 'legacy'}</td>
                      <td className="mono xs muted">{r.signature}</td>
                      <td className="xs muted">{new Date(r.created_at).toLocaleString()}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* Recent Practice Submissions */}
        <section>
          <h2 className="section-title" style={{ marginBottom: 12 }}>
            Recent Submissions Ledger
          </h2>
          {recentSubmissions.length === 0 ? (
            <p className="small muted">Run exercises inside the Workbench to populate your submission log in SQLite.</p>
          ) : (
            <div style={{ overflowX: 'auto' }}>
              <table className="lab-table">
                <thead>
                  <tr>
                    <th>Workspace</th>
                    <th>Status</th>
                    <th>Error Class</th>
                    <th>Duration</th>
                    <th>Timestamp</th>
                  </tr>
                </thead>
                <tbody>
                  {recentSubmissions.map((s) => (
                    <tr key={s.id}>
                      <td className="mono">{s.exercise_id ?? s.workspace_key}</td>
                      <td>
                        <span className={`badge ${s.passed ? 'badge-pass' : 'badge-fail'}`}>
                          {s.passed ? 'PASS' : 'FAIL'}
                        </span>
                      </td>
                      <td className="mono xs muted">{s.error_class ?? '—'}</td>
                      <td className="mono xs tnum">{Math.round(s.duration_ms || 0)}ms</td>
                      <td className="xs muted">{new Date(s.created_at).toLocaleString()}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
