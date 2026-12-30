-- PyLens Studio — SQLite 3.50 Schema DDL (mirrors PRD §6.1)
CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    email TEXT NOT NULL UNIQUE COLLATE NOCASE,
    password_hash TEXT NOT NULL,
    role TEXT NOT NULL DEFAULT 'learner',
    theme_pref TEXT NOT NULL DEFAULT 'light',
    font_pref TEXT NOT NULL DEFAULT 'plex',
    code_size INTEGER NOT NULL DEFAULT 15,
    keyword_mode INTEGER NOT NULL DEFAULT 1,
    fast_track INTEGER NOT NULL DEFAULT 0,
    fsrs_target_retention REAL NOT NULL DEFAULT 0.90 CHECK (fsrs_target_retention BETWEEN 0.75 AND 0.95),
    created_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS sessions (
    token_hash TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    created_at INTEGER NOT NULL,
    expires_at INTEGER NOT NULL,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS idx_sessions_user ON sessions(user_id);

CREATE TABLE IF NOT EXISTS user_kc_mastery (
    user_id TEXT NOT NULL,
    kc_id TEXT NOT NULL,
    success_count INTEGER NOT NULL DEFAULT 0,
    failure_count INTEGER NOT NULL DEFAULT 0,
    pfa_logit REAL NOT NULL DEFAULT -0.4,
    pfa_prob REAL NOT NULL DEFAULT 0.401,
    updated_at INTEGER NOT NULL,
    PRIMARY KEY (user_id, kc_id),
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS user_error_mastery (
    user_id TEXT NOT NULL,
    error_family TEXT NOT NULL,
    mastery REAL NOT NULL DEFAULT 0.25,
    updated_at INTEGER NOT NULL,
    PRIMARY KEY (user_id, error_family),
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS fsrs_cards (
    user_id TEXT NOT NULL,
    card_id TEXT NOT NULL,
    kc_id TEXT NOT NULL,
    chapter_id INTEGER NOT NULL,
    difficulty REAL NOT NULL DEFAULT 5.0,
    stability REAL NOT NULL DEFAULT 1.0,
    retrievability REAL NOT NULL DEFAULT 1.0,
    reps INTEGER NOT NULL DEFAULT 0,
    lapses INTEGER NOT NULL DEFAULT 0,
    state TEXT NOT NULL DEFAULT 'new',
    due_at INTEGER NOT NULL,
    last_reviewed_at INTEGER,
    param_seed INTEGER NOT NULL DEFAULT 1,
    PRIMARY KEY (user_id, card_id),
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS idx_fsrs_due ON fsrs_cards(user_id, due_at);

CREATE TABLE IF NOT EXISTS fsrs_review_logs (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    card_id TEXT NOT NULL,
    rating INTEGER NOT NULL CHECK (rating BETWEEN 1 AND 4),
    prev_stability REAL NOT NULL,
    new_stability REAL NOT NULL,
    prev_difficulty REAL NOT NULL,
    new_difficulty REAL NOT NULL,
    reviewed_at INTEGER NOT NULL,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS submissions (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    workspace_key TEXT NOT NULL,
    exercise_id TEXT,
    rung INTEGER,
    exec_tier TEXT NOT NULL DEFAULT 'wasm',
    code TEXT NOT NULL,
    passed INTEGER NOT NULL,
    error_class TEXT,
    duration_ms REAL,
    created_at INTEGER NOT NULL,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS idx_submissions_user_time ON submissions(user_id, created_at DESC);

CREATE TABLE IF NOT EXISTS solved_exercises (
    user_id TEXT NOT NULL,
    exercise_id TEXT NOT NULL,
    solved_at INTEGER NOT NULL,
    PRIMARY KEY (user_id, exercise_id),
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS quiz_attempts (
    user_id TEXT NOT NULL,
    question_id TEXT NOT NULL,
    option_id TEXT NOT NULL,
    kc_id TEXT NOT NULL,
    is_correct INTEGER NOT NULL,
    answered_at INTEGER NOT NULL,
    PRIMARY KEY (user_id, question_id),
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS code_snapshots (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    workspace_key TEXT NOT NULL,
    code TEXT NOT NULL,
    is_green INTEGER NOT NULL,
    label TEXT NOT NULL,
    error_type TEXT,
    created_at INTEGER NOT NULL,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS idx_snapshots_user_ws ON code_snapshots(user_id, workspace_key, created_at DESC);

CREATE TABLE IF NOT EXISTS draft_files (
    user_id TEXT NOT NULL,
    workspace_key TEXT NOT NULL,
    code TEXT NOT NULL,
    stdin_text TEXT NOT NULL DEFAULT '',
    updated_at INTEGER NOT NULL,
    PRIMARY KEY (user_id, workspace_key),
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS exam_receipts (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    exam_id TEXT NOT NULL,
    mcq_correct INTEGER NOT NULL,
    mcq_total INTEGER NOT NULL,
    code_passed INTEGER NOT NULL,
    ast_passed INTEGER NOT NULL,
    stdout_preview TEXT NOT NULL,
    signature TEXT NOT NULL,
    execution_mode TEXT NOT NULL DEFAULT 'server-ast-only',
    created_at INTEGER NOT NULL,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS idx_receipts_user ON exam_receipts(user_id, created_at DESC);

CREATE TABLE IF NOT EXISTS wheat_failing_examples (
    id TEXT PRIMARY KEY,
    exercise_id TEXT NOT NULL,
    user_id_hash TEXT NOT NULL,
    assertion_json TEXT NOT NULL,
    created_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_wfe_ex ON wheat_failing_examples(exercise_id);
