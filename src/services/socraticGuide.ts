import type { ExecutionResult } from '../types/schema';

export interface SocraticResponse {
  question: string;
  scopeBadge: string;
  firewallStatus: 'passed' | 'sanitized';
  blockedLines?: number;
}

/**
 * Effort-Gated, Chapter-Scoped Socratic Guide ("PyLens Guide", PRD §2.6).
 * Strictly deterministic local engine (no external LLM calls required) with
 * an AST/solution-leak firewall inspector that ensures outputs remain
 * concise, chapter-scoped Socratic questions without leaking reference code.
 */
const FORBIDDEN_FUTURE_CONCEPTS: Array<{ minChapter: number; pattern: RegExp; name: string }> = [
  { minChapter: 10, pattern: /\[.+for.+in.+\]/i, name: 'list comprehension' },
  { minChapter: 11, pattern: /@\w+/, name: 'decorator' },
  { minChapter: 11, pattern: /\blambda\b/i, name: 'lambda' },
];

export function checkSolutionLeakFirewall(
  draft: string,
  referenceSolution: string,
  chapterId: number
): { safe: boolean; sanitized: string; blockedLines: number } {
  const refLines = new Set(
    referenceSolution
      .split('\n')
      .map((l) => l.trim())
      .filter((l) => l.length > 6 && !l.startsWith('#'))
  );

  let blocked = 0;
  const kept: string[] = [];
  for (const line of draft.split('\n')) {
    const trimmed = line.trim();
    if (trimmed.startsWith('```') || refLines.has(trimmed)) {
      blocked++;
      continue;
    }
    const leaksFuture = FORBIDDEN_FUTURE_CONCEPTS.some(
      (c) => chapterId < c.minChapter && c.pattern.test(trimmed)
    );
    if (leaksFuture) {
      blocked++;
      continue;
    }
    kept.push(line);
  }

  return {
    safe: blocked === 0,
    sanitized:
      blocked > 0
        ? 'Before revealing code, what single invariant or intermediate value should be true right before the failing line?'
        : kept.join('\n').trim(),
    blockedLines: blocked,
  };
}

export function generateSocraticReply(params: {
  chapterId: number;
  code: string;
  hypothesis: string;
  lastResult: ExecutionResult | null;
  referenceSolution: string;
}): SocraticResponse {
  const { chapterId, code, hypothesis, lastResult, referenceSolution } = params;

  let raw = '';

  if (lastResult?.error) {
    const { type, line, message } = lastResult.error;
    if (type === 'IndexError') {
      raw = `Line ${line} raised an IndexError. What could the length of the sequence be on the iteration where it failed, and how can you verify that length before indexing?`;
    } else if (type === 'TypeError') {
      raw = `Line ${line} hit a TypeError (${message}). If you inspect the operand types in Lens C right before line ${line}, which value is not the type you assumed?`;
    } else if (type === 'KeyError') {
      raw = `Line ${line} tried to look up a missing key. Before reading a key from a dictionary, what safe pattern guarantees a starting value of 0?`;
    } else if (type === 'ZeroDivisionError') {
      raw = `Line ${line} divided by zero. Which earlier line determines that denominator, and what condition should block division when it equals 0?`;
    } else if (type === 'NameError') {
      raw = `On line ${line}, Python couldn't find that name yet. Where above line ${line} did you expect it to be assigned, and do both spellings match character-for-character?`;
    } else if (type === 'ValueError') {
      raw = `Line ${line} passed text that couldn't be converted. Which chapter tool lets you catch a bad conversion without crashing the whole program?`;
    } else {
      raw = `On line ${line}, Python stopped with ${type}. What did you expect that line to produce compared to what the console actually printed?`;
    }
  } else if (code.includes('.sort()') && /=\s*\w+\.sort\(\)/.test(code)) {
    raw = 'Look at the line assigning `.sort()` back to a variable. In Lens A, what return value does `.sort()` actually hand back?';
  } else if (chapterId === 3 && !code.includes('try') && code.includes('input(')) {
    raw = 'What happens in your program if someone enters `"nine"` instead of `9`? How could you handle non-numeric input safely using concepts from Chapters 1–3?';
  } else if (chapterId === 7 && code.includes('open(') && !code.includes('rstrip')) {
    raw = 'Open Lens C (File Tape Head) on one line read from the file. What invisible character at the end of each line might double-space your output?';
  } else if (chapterId === 8 && code.includes('words[') && !code.includes('len(')) {
    raw = 'Think like a QA engineer for Chapter 8: what happens if the input file contains a blank line or a line starting with `"From"` with no third word?';
  } else if (chapterId === 9 && code.includes('counts[') && !code.includes('.get(') && !code.includes(' in ')) {
    raw = 'Trace the very first time a new word arrives in your loop. What happens when you read `counts[word]` before that word exists as a key?';
  } else if (chapterId >= 11 && code.includes('execute(') && /execute\([^?]*f['"]|execute\([^)]*\+/.test(code)) {
    raw = 'Look closely at how values enter your SQL string. Why should user or file data pass through `?` placeholders instead of string concatenation?';
  } else if (hypothesis.trim().length > 0) {
    raw = `You predicted: "${hypothesis.trim().slice(0, 90)}". Which specific step in the Execution Scrubber shows the exact variable value where your prediction diverges from Python's actual trace?`;
  } else {
    raw = `Which single variable or expression in your Chapter ${chapterId} script should change right before the output is printed? Step forward to that line in Lens A/B and verify its value.`;
  }

  const firewall = checkSolutionLeakFirewall(raw, referenceSolution, chapterId);
  return {
    question: firewall.sanitized,
    scopeBadge: `Ch 1–${chapterId} Scoped · <350 tok rule`,
    firewallStatus: firewall.safe ? 'passed' : 'sanitized',
    blockedLines: firewall.blockedLines,
  };
}
