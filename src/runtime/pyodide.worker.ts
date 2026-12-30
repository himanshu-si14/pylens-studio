/// <reference lib="webworker" />
import { loadPyodide, type PyodideInterface } from 'pyodide';
import PYLENS_TRACER_PY from '../../packages/tracer/tracer.py?raw';

let pyodide: PyodideInterface | null = null;
let ready = false;
let initializing: Promise<void> | null = null;

interface InitMessage {
  type: 'init';
  datasets: Record<string, string>;
  interruptBuffer?: SharedArrayBuffer;
}

interface RunMessage {
  type: 'run';
  requestId: number;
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

async function ensurePyodide(datasets: Record<string, string>, interruptBuffer?: SharedArrayBuffer) {
  if (ready && pyodide) return;
  if (initializing) return initializing;

  initializing = (async () => {
    self.postMessage({ type: 'status', state: 'loading', detail: 'Booting Pyodide 314.0.8 (CPython 3.14 WASM)…' });
    pyodide = await loadPyodide({
      indexURL: `${self.location.origin}/pyodide/`,
    });

    if (interruptBuffer) {
      try {
        pyodide.setInterruptBuffer(new Uint8Array(interruptBuffer));
      } catch {
        // Fallback: worker termination handles interruption
      }
    }

    try { pyodide.FS.mkdir('/data'); } catch { /* exists */ }
    try { pyodide.FS.mkdir('/workspace'); } catch { /* exists */ }

    const encoder = new TextEncoder();
    for (const [name, content] of Object.entries(datasets)) {
      const encoded = encoder.encode(content);
      pyodide.FS.writeFile(`/data/${name}`, encoded);
      pyodide.FS.writeFile(`/workspace/${name}`, encoded);
    }
    pyodide.FS.chdir('/workspace');

    await pyodide.runPythonAsync(PYLENS_TRACER_PY);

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
      await ensurePyodide(msg.datasets, msg.interruptBuffer);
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
        payload: JSON.parse(rawJson),
      });
    } catch (err) {
      self.postMessage({
        type: 'result',
        requestId: msg.requestId,
        error: err instanceof Error ? err.message : String(err),
      });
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
