/// <reference lib="webworker" />
import { loadPyodide, type PyodideInterface } from 'pyodide';
import PYLENS_TRACER_PY from '../../packages/tracer/tracer.py?raw';
import { createInputRequestId } from './executionProtocol';

let pyodide: PyodideInterface | null = null;
let ready = false;
let initializing: Promise<void> | null = null;
let activeRequestId: number | null = null;
let activeExecutionId: string | null = null;
let interruptView: Uint8Array | null = null;
let inputCtrlView: Int32Array | null = null;
let inputDataView: Uint8Array | null = null;

// Signal values in inputCtrlView[0]:
// 0 = waiting, 1 = value ready, 2 = execution stop (KeyboardInterrupt), 3 = genuine EOF (EOFError)
const SIG_WAITING = 0;
const SIG_VALUE = 1;
const SIG_CANCEL = 2;
const SIG_EOF = 3;

interface InitMessage {
  type: 'init';
  datasets: Record<string, string>;
  interruptBuffer?: SharedArrayBuffer;
  inputCtrlBuffer?: SharedArrayBuffer;
  inputDataBuffer?: SharedArrayBuffer;
}

interface RunMessage {
  type: 'run';
  requestId: number;
  executionId: string;
  code: string;
  stdinLines: string[];
  enableAstRewrite: boolean;
}

interface QaMessage {
  type: 'qa';
  requestId: number;
  assertions: Array<{ id: string; inputExpr: string; expectedOutput: string }>;
  functionName: string;
  wheatSource: string;
  chaffs: Array<{ id: string; name: string; description: string; pythonSource: string }>;
}

interface WriteFileMessage {
  type: 'write-file';
  filename: string;
  content: string;
}

interface FlowchartMessage {
  type: 'flowchart';
  requestId: number;
  code: string;
}

type WorkerInbound = InitMessage | RunMessage | QaMessage | WriteFileMessage | FlowchartMessage;

function waitForInteractiveInput(
  promptText: string,
  stdoutBeforePrompt: string,
  lineNo: number | null,
  seqNum: number
): { action: 'value'; value: string } | { action: 'eof' } | { action: 'cancel' } {
  if (!inputCtrlView || !inputDataView || !activeExecutionId) {
    return { action: 'eof' };
  }

  Atomics.store(inputCtrlView, 0, SIG_WAITING);
  Atomics.store(inputCtrlView, 1, 0);

  self.postMessage({
    type: 'stdin-request',
    requestId: activeRequestId,
    executionId: activeExecutionId,
    inputRequestId: createInputRequestId(Number(seqNum) || 1),
    prompt: String(promptText ?? ''),
    stdoutBeforePrompt: String(stdoutBeforePrompt ?? ''),
    line: typeof lineNo === 'number' && Number.isFinite(lineNo) ? lineNo : null,
    sequence: Number(seqNum) || 1,
  });

  // Suspend worker cleanly in 120ms slices so Stop/SIGINT interrupts instantly
  const decoder = new TextDecoder();
  while (true) {
    if (interruptView && interruptView[0] === 2) {
      Atomics.store(inputCtrlView, 0, SIG_WAITING);
      return { action: 'cancel' };
    }
    const signal = Atomics.load(inputCtrlView, 0);
    if (signal === SIG_VALUE) {
      const byteLen = Math.min(inputDataView.byteLength, Math.max(0, Atomics.load(inputCtrlView, 1)));
      const copy = new Uint8Array(byteLen);
      copy.set(inputDataView.subarray(0, byteLen));
      Atomics.store(inputCtrlView, 0, SIG_WAITING);
      return { action: 'value', value: decoder.decode(copy) };
    }
    if (signal === SIG_CANCEL) {
      Atomics.store(inputCtrlView, 0, SIG_WAITING);
      return { action: 'cancel' };
    }
    if (signal === SIG_EOF) {
      Atomics.store(inputCtrlView, 0, SIG_WAITING);
      return { action: 'eof' };
    }
    Atomics.wait(inputCtrlView, 0, SIG_WAITING, 120);
  }
}

async function ensurePyodide(msg: InitMessage) {
  if (ready && pyodide) return;
  if (initializing) return initializing;

  initializing = (async () => {
    self.postMessage({ type: 'status', state: 'loading', detail: 'Booting Pyodide 314.0.8 (CPython 3.14 WASM)…' });
    pyodide = await loadPyodide({
      indexURL: `${self.location.origin}/pyodide/`,
    });

    if (msg.interruptBuffer) {
      interruptView = new Uint8Array(msg.interruptBuffer);
      try {
        pyodide.setInterruptBuffer(interruptView);
      } catch {
        // Fallback: worker termination handles interruption
      }
    }

    if (msg.inputCtrlBuffer && msg.inputDataBuffer) {
      inputCtrlView = new Int32Array(msg.inputCtrlBuffer);
      inputDataView = new Uint8Array(msg.inputDataBuffer);
    } else {
      inputCtrlView = null;
      inputDataView = null;
    }

    try { pyodide.FS.mkdir('/data'); } catch { /* exists */ }
    try { pyodide.FS.mkdir('/workspace'); } catch { /* exists */ }

    const encoder = new TextEncoder();
    for (const [name, content] of Object.entries(msg.datasets)) {
      const encoded = encoder.encode(content);
      pyodide.FS.writeFile(`/data/${name}`, encoded);
      pyodide.FS.writeFile(`/workspace/${name}`, encoded);
    }
    pyodide.FS.chdir('/workspace');

    await pyodide.runPythonAsync(PYLENS_TRACER_PY);

    // Register synchronous SharedArrayBuffer interactive input() bridge (returns JS object -> convert via to_py)
    if (inputCtrlView && inputDataView) {
      pyodide.globals.set('_pylens_js_input_cb', (p: string, s: string, l: number | null, seq: number) =>
        waitForInteractiveInput(p, s, l, seq)
      );
      pyodide.runPython(
        'def _pylens_input_wrapper(p, s, l, seq):\n' +
          '    res = _pylens_js_input_cb(p, s, l, seq)\n' +
          '    return res.to_py() if hasattr(res, "to_py") else dict(res)\n' +
          'set_interactive_input_handler(_pylens_input_wrapper)'
      );
    }

    ready = true;
    self.postMessage({
      type: 'status',
      state: 'ready',
      detail: 'CPython 3.14 WASM Ready',
      pythonVersion: pyodide.runPython('import sys; sys.version.split()[0]'),
    });
  })().catch((err) => {
    initializing = null;
    self.postMessage({
      type: 'status',
      state: 'error',
      detail: err instanceof Error ? err.message : String(err),
    });
    throw err;
  });

  return initializing;
}

self.onmessage = async (event: MessageEvent<WorkerInbound>) => {
  const msg = event.data;

  if (msg.type === 'init') {
    try {
      await ensurePyodide(msg);
    } catch {
      // Error already posted
    }
    return;
  }

  if (msg.type === 'write-file') {
    if (pyodide && ready) {
      try {
        const encoded = new TextEncoder().encode(msg.content);
        pyodide.FS.writeFile(`/workspace/${msg.filename}`, encoded);
        pyodide.FS.writeFile(`/data/${msg.filename}`, encoded);
      } catch (err) {
        self.postMessage({ type: 'log', detail: String(err) });
      }
    }
    return;
  }

  if (!pyodide || !ready) {
    self.postMessage({
      type: 'result',
      requestId: msg.requestId,
      error: 'Pyodide runtime is still initializing. Please try again in a moment.',
    });
    return;
  }

  if (msg.type === 'run') {
    activeRequestId = msg.requestId;
    activeExecutionId = msg.executionId;
    try {
      pyodide.globals.set('_pylens_req_src', msg.code);
      pyodide.globals.set('_pylens_req_stdin', msg.stdinLines);
      pyodide.globals.set('_pylens_req_rewrite', msg.enableAstRewrite);
      const rawJson = pyodide.runPython(
        'run_traced_python(_pylens_req_src, list(_pylens_req_stdin), bool(_pylens_req_rewrite))'
      );
      self.postMessage({
        type: 'result',
        requestId: msg.requestId,
        executionId: msg.executionId,
        payload: JSON.parse(rawJson),
      });
    } catch (err) {
      self.postMessage({
        type: 'result',
        requestId: msg.requestId,
        executionId: msg.executionId,
        error: err instanceof Error ? err.message : String(err),
      });
    } finally {
      activeRequestId = null;
      activeExecutionId = null;
    }
    return;
  }

  if (msg.type === 'qa') {
    try {
      pyodide.globals.set('_qa_assertions', JSON.stringify(msg.assertions));
      pyodide.globals.set('_qa_fn', msg.functionName);
      pyodide.globals.set('_qa_wheat', msg.wheatSource);
      pyodide.globals.set('_qa_chaffs', JSON.stringify(msg.chaffs));
      const rawJson = pyodide.runPython('run_qa_suite(_qa_assertions, _qa_fn, _qa_wheat, _qa_chaffs)');
      self.postMessage({
        type: 'qa-result',
        requestId: msg.requestId,
        payload: JSON.parse(rawJson),
      });
    } catch (err) {
      self.postMessage({
        type: 'qa-result',
        requestId: msg.requestId,
        payload: {
          ok: false,
          error: err instanceof Error ? err.message : String(err),
          wheatPassed: false,
          testOutcomes: [],
          mutants: [],
        },
      });
    }
    return;
  }

  if (msg.type === 'flowchart') {
    try {
      pyodide.globals.set('_pylens_fc_src', msg.code);
      const rawJson = pyodide.runPython('build_flowchart(_pylens_fc_src)');
      self.postMessage({
        type: 'flowchart-result',
        requestId: msg.requestId,
        payload: JSON.parse(rawJson),
      });
    } catch (err) {
      self.postMessage({
        type: 'flowchart-result',
        requestId: msg.requestId,
        payload: {
          ok: false,
          error: err instanceof Error ? err.message : String(err),
          nodes: [],
          edges: [],
          warnings: [],
        },
      });
    }
  }
};
