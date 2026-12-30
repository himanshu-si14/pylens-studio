import assert from 'node:assert/strict';
import test from 'node:test';
import {
  bstDelete,
  bstInorder,
  bstInsert,
  bstSearch,
  hashBucket,
  runAlgorithmTrace,
} from '../features/visualizers/engines.ts';
import { computeFlowchartLayout } from '../features/flowchart/layout.ts';
import { checkSolutionLeakFirewall, generateSocraticReply } from '../services/socraticGuide.ts';
import { getUnscaffoldingStage, recommendRung, updateSingleKcMastery } from '../services/pfa.ts';
import { createInitialFsrsCard, reviewFsrsCard } from '../services/fsrs.ts';
import { getFriendlyExplanation, normalizeErrorFamily } from '../runtime/friendlyErrors.ts';

test('all sorting algorithms actually sort arbitrary input', () => {
  const input = [42, 7, 19, 3, 42, 11, -5, 28];
  const expected = [...input].sort((a, b) => a - b);
  for (const id of ['bubble', 'selection', 'insertion', 'merge', 'quick'] as const) {
    const steps = runAlgorithmTrace(id, input);
    assert.ok(steps.length >= 2, `${id} should emit trace steps`);
    assert.deepEqual(steps[steps.length - 1].array, expected, `${id} failed to sort`);
    assert.ok(steps[steps.length - 1].comparisons > 0, `${id} must count comparisons`);
  }
});

test('linear and binary search find existing target and miss absent target', () => {
  const input = [34, 12, 49, 8, 27];
  const linHit = runAlgorithmTrace('linear', input, 49);
  assert.equal(linHit[linHit.length - 1].foundIndex, 2);

  const linMiss = runAlgorithmTrace('linear', input, 999);
  assert.equal(linMiss[linMiss.length - 1].foundIndex, -1);

  const binHit = runAlgorithmTrace('binary', input, 27);
  assert.equal(binHit[binHit.length - 1].array[binHit[binHit.length - 1].foundIndex ?? -1], 27);

  const binMiss = runAlgorithmTrace('binary', input, -100);
  assert.equal(binMiss[binMiss.length - 1].foundIndex, -1);
});

test('BST insert, search, inorder, delete behave accurately', () => {
  let root = null;
  for (const v of [50, 30, 70, 20, 40, 60, 80]) {
    root = bstInsert(root, v).root;
  }
  assert.deepEqual(bstInorder(root), [20, 30, 40, 50, 60, 70, 80]);
  assert.equal(bstSearch(root, 60).found, true);
  assert.equal(bstSearch(root, 99).found, false);
  root = bstDelete(root, 50);
  assert.deepEqual(bstInorder(root), [20, 30, 40, 60, 70, 80]);
});

test('hashBucket is deterministic and bounded', () => {
  const b1 = hashBucket('solar', 6);
  const b2 = hashBucket('solar', 6);
  assert.equal(b1, b2);
  assert.ok(b1 >= 0 && b1 < 6);
});

test('computeFlowchartLayout handles empty and cyclic loop graphs without hanging', () => {
  const empty = computeFlowchartLayout([], []);
  assert.equal(empty.nodes.length, 0);

  const res = computeFlowchartLayout(
    [
      { id: 'n1', kind: 'start', label: 'Start', line: 1, endLine: 1 },
      { id: 'n2', kind: 'loop', label: 'while x < 5', line: 2, endLine: 2 },
      { id: 'n3', kind: 'process', label: 'x += 1', line: 3, endLine: 3 },
      { id: 'n4', kind: 'end', label: 'End', line: 4, endLine: 4 },
    ],
    [
      { id: 'e1', from: 'n1', to: 'n2', label: '' },
      { id: 'e2', from: 'n2', to: 'n3', label: 'True' },
      { id: 'e3', from: 'n3', to: 'n2', label: 'Loop' },
      { id: 'e4', from: 'n2', to: 'n4', label: 'False' },
    ]
  );
  assert.equal(res.nodes.length, 4);
  assert.ok(res.width >= 540 && res.height >= 260);
});

test('Socratic solution-leak firewall blocks reference code & future syntax', () => {
  const fw = checkSolutionLeakFirewall('total = hours * rate', 'total = hours * rate', 2);
  assert.equal(fw.safe, false);
  assert.ok(fw.blockedLines >= 1);

  const reply = generateSocraticReply({
    chapterId: 3,
    code: 'x = int(input())',
    hypothesis: 'I expected text to convert automatically',
    lastResult: null,
    referenceSolution: 'try:\n    x = int(input())\nexcept:\n    pass',
  });
  assert.equal(reply.firewallStatus, 'passed');
  assert.ok(reply.question.length > 10);
});

test('PFA, FSRS, and friendly error classification work consistently', () => {
  const k = updateSingleKcMastery(
    { kcId: 'k1', chapterId: 1, label: 'Vars', beta: -0.4, gamma: 0.35, rho: -0.15, prerequisites: [] },
    { kcId: 'k1', successCount: 0, failureCount: 0, pfaLogit: -0.4, pfaProb: 0.401 },
    true
  );
  assert.ok(k.pfaProb > 0.4);
  assert.equal(getUnscaffoldingStage(0.2), 1);
  assert.equal(getUnscaffoldingStage(0.55), 2);
  assert.equal(getUnscaffoldingStage(0.9), 3);
  assert.equal(recommendRung(0.2), 1);

  const card = createInitialFsrsCard('c1', 'k1', 1);
  const next = reviewFsrsCard(card, 3, 0.9);
  assert.ok(next.dueAt > Date.now());

  assert.equal(normalizeErrorFamily('KeyError'), 'KeyError');
  const exp = getFriendlyExplanation('ZeroDivisionError', 'division by zero');
  assert.ok(exp.summary.length > 0 && exp.action.length > 0);
});
