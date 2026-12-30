import assert from 'node:assert/strict';
import test from 'node:test';
import {
  INITIAL_SESSION_STATE,
  canAcceptStdinResponse,
  createInputRequestId,
  encodeUtf8Bounded,
  transitionExecutionState,
} from '../runtime/executionProtocol.ts';

test('normal execution lifecycle transitions cleanly', () => {
  let s = INITIAL_SESSION_STATE;
  s = transitionExecutionState(s, { type: 'execution-initializing', detail: 'boot' });
  assert.equal(s.lifecycle, 'INITIALIZING');
  s = transitionExecutionState(s, { type: 'execution-ready', pythonVersion: '3.14' });
  assert.equal(s.lifecycle, 'IDLE');
  s = transitionExecutionState(s, { type: 'execution-started', executionId: 'exec-1' });
  assert.equal(s.lifecycle, 'RUNNING');
  s = transitionExecutionState(s, { type: 'execution-completed', executionId: 'exec-1' });
  assert.equal(s.lifecycle, 'COMPLETED');
  assert.equal(s.activeInput, null);
});

test('multiple sequential stdin requests update state and clear on completion', () => {
  let s = transitionExecutionState(INITIAL_SESSION_STATE, {
    type: 'execution-started',
    executionId: 'exec-2',
  });
  const req1 = {
    type: 'stdin-request' as const,
    executionId: 'exec-2',
    requestId: createInputRequestId(1),
    prompt: 'Name: ',
    stdoutBeforePrompt: '',
    line: 1,
    sequence: 1,
  };
  s = transitionExecutionState(s, req1);
  assert.equal(s.lifecycle, 'WAITING_FOR_INPUT');
  assert.equal(s.activeInput?.requestId, 'input-001');

  assert.equal(
    canAcceptStdinResponse(s, { type: 'stdin-response', executionId: 'exec-2', requestId: 'input-001', value: 'Ada' }).ok,
    true
  );
  s = transitionExecutionState(s, { type: 'stdin-accepted', executionId: 'exec-2', requestId: 'input-001' });
  assert.equal(s.lifecycle, 'RUNNING');
  assert.equal(s.activeInput, null);

  // Duplicate submission for already-answered requestId must be rejected
  assert.equal(
    canAcceptStdinResponse(s, { type: 'stdin-response', executionId: 'exec-2', requestId: 'input-001', value: 'Again' }).ok,
    false
  );

  // Re-emitting already-submitted requestId is ignored
  const afterDup = transitionExecutionState(s, req1);
  assert.equal(afterDup.lifecycle, 'RUNNING');

  const req2 = { ...req1, requestId: createInputRequestId(2), prompt: 'Age: ', line: 2, sequence: 2 };
  s = transitionExecutionState(s, req2);
  assert.equal(s.lifecycle, 'WAITING_FOR_INPUT');
  assert.equal(s.activeInput?.requestId, 'input-002');
});

test('stale executionId and mismatched requestId responses are rejected', () => {
  let s = transitionExecutionState(INITIAL_SESSION_STATE, {
    type: 'execution-started',
    executionId: 'exec-new',
  });
  s = transitionExecutionState(s, {
    type: 'stdin-request',
    executionId: 'exec-new',
    requestId: 'input-001',
    prompt: '> ',
    stdoutBeforePrompt: '',
    line: 1,
    sequence: 1,
  });

  const staleExec = canAcceptStdinResponse(s, {
    type: 'stdin-response',
    executionId: 'exec-old',
    requestId: 'input-001',
    value: 'bad',
  });
  assert.equal(staleExec.ok, false);

  const wrongReq = canAcceptStdinResponse(s, {
    type: 'stdin-response',
    executionId: 'exec-new',
    requestId: 'input-999',
    value: 'bad',
  });
  assert.equal(wrongReq.ok, false);

  // Stop while waiting cancels execution and clears active input
  s = transitionExecutionState(s, { type: 'execution-cancelled', executionId: 'exec-new' });
  assert.equal(s.lifecycle, 'CANCELLED');
  assert.equal(s.activeInput, null);

  // Stale completion from old execution cannot override new session
  const started2 = transitionExecutionState(s, { type: 'execution-started', executionId: 'exec-next' });
  const ignored = transitionExecutionState(started2, { type: 'execution-completed', executionId: 'exec-new' });
  assert.equal(ignored.lifecycle, 'RUNNING');
  assert.equal(ignored.executionId, 'exec-next');
});

test('encodeUtf8Bounded preserves empty string, spaces, Unicode, and avoids split codepoints', () => {
  const empty = encodeUtf8Bounded('', 16);
  assert.equal(empty.bytes.byteLength, 0);
  assert.equal(empty.truncated, false);

  const sample = 'नमस्ते 🚀';
  const full = encodeUtf8Bounded(sample, 1024);
  assert.equal(full.truncated, false);
  assert.equal(new TextDecoder().decode(full.bytes), sample);

  // Truncate mid-emoji; decoder must produce valid UTF-8 with no replacement char
  const cut = encodeUtf8Bounded('hi 🚀', 5);
  assert.equal(cut.truncated, true);
  assert.equal(new TextDecoder('utf-8', { fatal: true }).decode(cut.bytes), 'hi ');
});
