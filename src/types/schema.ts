/* PyLens Studio — Domain Schema Types */

export type RouteView =
  | 'overview'
  | 'workbench'
  | 'flowchart'
  | 'visualizers'
  | 'curriculum'
  | 'projects'
  | 'assessments'
  | 'mastery'
  | 'auth'
  | 'account';

export type LayoutPreset = 'study' | 'code' | 'read' | 'project';

export type ThemeMode = 'light' | 'dark';
export type FontMode = 'plex' | 'lexend' | 'opendyslexic';

export type PyTypeTag =
  | 'int'
  | 'float'
  | 'str'
  | 'bool'
  | 'NoneType'
  | 'list'
  | 'dict'
  | 'tuple'
  | 'set'
  | 'function'
  | 'object'
  | 'file';

export type ErrorFamily =
  | 'SyntaxError'
  | 'IndentationError'
  | 'NameError'
  | 'TypeError'
  | 'ValueError'
  | 'IndexError'
  | 'KeyError'
  | 'ZeroDivisionError'
  | 'FileNotFoundError';

export type UnscaffoldingStage = 1 | 2 | 3;

export interface GlossaryEntry {
  id: string;
  term: string;
  chapterId: number;
  definition: string;
  codeExample?: string;
  origin: 'core' | 'capstone';
  licenseTag: 'ORIGINAL';
}

export interface PredictGate {
  id: string;
  chapterId: number;
  prompt: string;
  code: string;
  expectedOutput: string;
  explanation: string;
  options?: string[];
}

export interface ParameterizedCardTemplate {
  id: string;
  chapterId: number;
  kcId: string;
  title: string;
  variants: Array<{
    prompt: string;
    code?: string;
    answer: string;
    explanation: string;
  }>;
}

export interface FigureSlot {
  id: string;
  chapterId: number;
  figureNumber: string;
  title: string;
  widgetType:
    | 'hardware-flow'
    | 'branch-flow'
    | 'short-circuit-flow'
    | 'string-ruler'
    | 'file-tape'
    | 'aliasing-graph'
    | 'hash-race'
    | 'dsu-pipeline'
    | 'er-diagram'
    | 'stations-map'
    | 'pagerank-graph'
    | 'forum-chart';
  caption: string;
}

export interface PitfallCard {
  id: string;
  title: string;
  wrongCode: string;
  rightCode: string;
  whyWrong: string;
  lens?: 'A' | 'B' | 'C' | 'D';
}

export interface DebugTip {
  title: string;
  detail: string;
  exampleCode?: string;
}

export interface ChapterExtras {
  readMinutes: number;
  objectives: string[];
  storyHook: string;
  specialWidget?:
    | 'keywords-35'
    | 'mnemonic-toggle'
    | 'comparison-ops'
    | 'sequence-matrix'
    | 'pagerank-convergence'
    | 'forum-teams';
  pitfalls: PitfallCard[];
  debugTips: DebugTip[];
  footnotes: Array<{ num: number; text: string }>;
  deepSections: ChapterProseSection[];
  keyTakeaways: string[];
}

export interface ChapterProseSection {
  id: string;
  heading: string;
  paragraphs: string[];
  codeSnippet?: {
    title: string;
    code: string;
    stdin?: string;
    autoLens?: 'A' | 'B' | 'C' | 'D';
    blockType: 'script' | 'repl' | 'sql' | 'shell';
  };
  predictGate?: PredictGate;
  figureId?: string;
  note?: string;
}

export interface KnowledgeComponent {
  kcId: string;
  chapterId: number;
  label: string;
  beta: number;
  gamma: number;
  rho: number;
  prerequisites: string[];
}

export interface ChapterData {
  chapterId: number;
  slug: string;
  title: string;
  shortTitle: string;
  summary: string;
  licenseTag: 'ORIGINAL';
  status: 'active' | 'reserved';
  sourceCounts: {
    glossary: number;
    exercises: number;
    targetExercises: number;
    figures: number;
    targetGlossary: number;
  };
  signatureVisualizer: string;
  defaultLens: 'A' | 'B' | 'C' | 'D';
  defaultCode: string;
  defaultStdin?: string;
  kcs: KnowledgeComponent[];
  sections: ChapterProseSection[];
  figures: FigureSlot[];
  mnemonicCards: ParameterizedCardTemplate[];
  errorFamilies: ErrorFamily[];
  attributionNote: string;
}

export interface ParsonsBlock {
  id: string;
  code: string;
  correctIndent: number; // 0, 1, 2, 3 (x 4 spaces)
  subgoalId?: string;
  isDistractor?: boolean;
  pairedWithId?: string;
  misconceptionNote?: string;
}

export interface ParsonsSubgoal {
  id: string;
  label: string;
  expectedBlockIds: string[];
}

export interface FadedBlank {
  token: string;
  expected: string;
  hint: string;
  acceptAlternatives?: string[];
}

export interface ExamplarMutant {
  id: string;
  name: string;
  description: string;
  pythonSource: string; // defines fn or runs program
}

export interface QaTestCase {
  id: string;
  inputExpr: string;
  expectedOutput: string;
}

export interface ExerciseData {
  id: string;
  chapterId: number;
  code: string; // e.g., "Ch 3 · Ex 1"
  title: string;
  prompt: string;
  origin: 'core' | 'sql-lab' | 'pipeline-lab';
  kcIds: string[];
  difficulty: 'foundational' | 'core' | 'capstone';
  defaultLens: 'A' | 'B' | 'C' | 'D';
  starterCode: string;
  referenceSolution: string;
  stdinSample?: string;
  subgoals: string[];
  parsons?: {
    subgoals: ParsonsSubgoal[];
    blocks: ParsonsBlock[];
  };
  faded?: {
    template: string;
    blanks: FadedBlank[];
  };
  transfer?: {
    prompt: string;
    datasetHint: string;
    starterCode: string;
    requiredAstNodes?: string[];
    expectedContains?: string[];
  };
  examplar?: {
    functionName: string;
    signatureHint: string;
    wheatSource: string;
    chaffs: ExamplarMutant[];
    sampleAssertions: QaTestCase[];
  };
  astChecks?: Array<{
    rule: string;
    label: string;
  }>;
  testCases: Array<{
    id: string;
    label: string;
    stdin?: string;
    expectedContains: string[];
    hidden?: boolean;
  }>;
}

export interface ProjectData {
  slug: string;
  number: number;
  title: string;
  chaptersSpan: string;
  summary: string;
  pipelineKind: 'payroll' | 'sensor-log' | 'field-notes' | 'books-sql' | 'stations' | 'pagerank' | 'forum';
  subgoalSteps: Array<{ id: string; title: string; detail: string; file: string }>;
  files: Array<{ name: string; language: 'python' | 'sql' | 'text'; content: string }>;
  breakRepairMissions: Array<{
    id: string;
    title: string;
    instruction: string;
    brokenSnippet: string;
    expectedDiagnosis: string;
    fixHint: string;
  }>;
  defaultDataset?: string;
}

export interface QuizQuestion {
  id: string;
  chapterId: number;
  type: 'mcq' | 'trace' | 'error-id' | 'bug-spot';
  prompt: string;
  code?: string;
  options: Array<{
    id: string;
    label: string;
    rationale: string;
  }>;
  correctOptionId: string;
  kcId: string;
}

export interface SummativeExam {
  id: string;
  title: string;
  chaptersCovered: string;
  durationMinutes: number;
  description: string;
  questions: QuizQuestion[];
  codingPrompt: {
    title: string;
    prompt: string;
    starterCode: string;
    expectedContains: string[];
    requiredAst?: string[];
  };
}

/* Execution Trace Protocol (Hybrid AST + PEP 669 sys.monitoring) */

export interface ExprEvalRecord {
  id: string;
  line: number;
  col: number;
  endCol: number;
  expr: string;
  valueRepr: string;
  typeName: PyTypeTag;
  skipped?: boolean;
  voidNone?: boolean;
}

export interface HeapObject {
  id: string; // hex/numeric id() tag
  typeName: PyTypeTag;
  repr: string;
  mutable: boolean;
  items?: Array<{ key?: string; valueRepr: string; refId?: string }>;
  aliasCount: number;
}

export interface StackFrame {
  name: string;
  line: number;
  locals: Array<{
    name: string;
    valueRepr: string;
    typeName: PyTypeTag;
    refId?: string;
    changed?: boolean;
  }>;
}

export interface FileTapeEvent {
  filename: string;
  mode: string;
  method: string;
  cursorLine: number;
  totalLines: number;
  linePreview: string;
  bytesRead: number;
  totalBytes: number;
  ramMode: 'stream-O1' | 'buffer-all';
}

export interface SqlTableInfo {
  name: string;
  columns: Array<{
    name: string;
    type: string;
    pk: boolean;
    notNull: boolean;
    unique?: boolean;
  }>;
  foreignKeys: Array<{
    fromCol: string;
    toTable: string;
    toCol: string;
  }>;
  rows: Array<Record<string, string | number | null>>;
  lastDiff?: {
    op: 'INSERT' | 'UPDATE' | 'DELETE' | 'CREATE' | 'SELECT';
    summary: string;
    rowIndex?: number;
  };
}

export interface TraceStep {
  stepIndex: number;
  line: number;
  event: 'line' | 'call' | 'return' | 'exception';
  funcName: string;
  stdoutSoFar: string;
  frames: StackFrame[];
  heap: HeapObject[];
  aliasingEvents: Array<{
    objectId: string;
    vars: string[];
    message: string;
  }>;
  expressions: ExprEvalRecord[];
  skippedRanges: Array<{
    line: number;
    col: number;
    endCol: number;
    reason: string;
  }>;
  fileTape?: FileTapeEvent | null;
  sqlSnapshot?: {
    lastQuery: string;
    foreignKeysEnabled: boolean;
    tables: SqlTableInfo[];
    joinHint?: string;
  } | null;
  exception?: {
    type: string;
    message: string;
    line: number;
  } | null;
  returnValue?: string | null;
}

export interface ExecutionResult {
  ok: boolean;
  engine: 'pyodide-314' | 'precompiled';
  pythonVersion: string;
  durationMs: number;
  stdout: string;
  stderr: string;
  steps: TraceStep[];
  truncated: boolean;
  totalStepCount: number;
  loopMatrix: Record<
    string,
    {
      loopLine: number;
      variables: string[];
      iterations: Array<Record<string, string>>;
      summarized?: boolean;
    }
  >;
  executedLines: number[];
  error?: {
    type: string;
    message: string;
    line: number;
    col?: number;
    traceback: string;
  } | null;
  astSummary?: {
    hasTry: boolean;
    hasDef: boolean;
    hasFor: boolean;
    hasWhile: boolean;
    hasDict: boolean;
    hasListComp: boolean;
    hasParamSql: boolean;
    nodeTypes: string[];
  };
}

/* Learner Mastery & Persistence */

export interface FsrsCardState {
  cardId: string;
  kcId: string;
  chapterId: number;
  difficulty: number; // [1, 10]
  stability: number; // days
  retrievability: number; // [0, 1]
  reps: number;
  lapses: number;
  state: 'new' | 'learning' | 'review' | 'relearning';
  dueAt: number; // epoch ms
  lastReviewedAt?: number;
  paramSeed: number;
}

export interface KcMasteryState {
  kcId: string;
  successCount: number;
  failureCount: number;
  pfaLogit: number;
  pfaProb: number;
}

export interface RetreatSnapshot {
  id: string;
  workspaceKey: string;
  code: string;
  isGreen: boolean;
  label: string;
  createdAt: number;
  errorType?: string;
}

export interface FlowchartNode {
  id: string;
  kind: 'start' | 'end' | 'process' | 'io' | 'call' | 'decision' | 'loop' | 'jump' | 'return' | 'function';
  label: string;
  line: number;
  endLine: number;
}

export interface FlowchartEdge {
  id: string;
  from: string;
  to: string;
  label: string;
}

export interface FlowchartResult {
  ok: boolean;
  error?: string;
  errorLine?: number;
  nodes: FlowchartNode[];
  edges: FlowchartEdge[];
  warnings: string[];
}

export interface QaRunResult {
  ok: boolean;
  error?: string;
  wheatPassed: boolean;
  testOutcomes: Array<{
    id: string;
    inputExpr: string;
    expectedOutput: string;
    wheatActual: string;
    valid: boolean;
    caughtMutantIds: string[];
  }>;
  mutants: Array<{
    id: string;
    name: string;
    description: string;
    caught: boolean;
    caughtByTestId?: string;
  }>;
}
