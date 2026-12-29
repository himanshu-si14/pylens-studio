import type { ErrorFamily } from '../types/schema';

export interface FriendlyExplanation {
  family: ErrorFamily | 'Other';
  summary: string;
  action: string;
}

/**
 * Concise 2-sentence deterministic explanations modeled on MIT-licensed
 * `friendly-traceback` (PRD §2.5). Shown beneath raw CPython 3.14 traceback
 * according to per-error-family Progressive Unscaffolding (Stages 1 -> 3).
 */
export function getFriendlyExplanation(errorType: string, message: string): FriendlyExplanation {
  const m = message || '';

  if (errorType === 'IndentationError' || errorType === 'TabError') {
    return {
      family: 'IndentationError',
      summary: 'Python expected a consistent 4-space indent after a colon (`:`) or inside the current block.',
      action: 'Check the highlighted line and the line directly above it so sibling statements line up in the same column.',
    };
  }

  if (errorType === 'SyntaxError') {
    if (m.includes('was never closed') || m.includes('unterminated')) {
      return {
        family: 'SyntaxError',
        summary: 'An opening quote, parenthesis `(`, bracket `[`, or brace `{` does not have a matching closing character.',
        action: 'Scan backwards from the caret (`^`) on that line (or the previous line) to close the missing delimiter.',
      };
    }
    if (m.includes("expected ':'")) {
      return {
        family: 'SyntaxError',
        summary: 'Compound statements (`if`, `elif`, `else`, `for`, `while`, `def`, `try`, `except`) must end with a colon `:`.',
        action: 'Add `:` at the end of the header line before pressing Enter.',
      };
    }
    if (m.includes('cannot assign') || m.includes('maybe you meant')) {
      return {
        family: 'SyntaxError',
        summary: 'A single `=` assigns a variable, while `==` tests equality inside conditions.',
        action: 'Check whether you intended `==` for comparison or a variable name on the left side of `=`.',
      };
    }
    return {
      family: 'SyntaxError',
      summary: 'Python could not parse the grammar of this line before running any code.',
      action: 'Inspect the caret marker (`^`) and look just before it for a missing comma, colon, quote, or reserved keyword.',
    };
  }

  if (errorType === 'NameError') {
    const quoted = m.match(/'([^']+)'/)?.[1] ?? 'that name';
    return {
      family: 'NameError',
      summary: `Python looked up the variable or function \`${quoted}\`, but no binding with that exact spelling exists yet in scope.`,
      action: `Verify capitalization/spelling of \`${quoted}\` and confirm it is assigned (or defined with \`def\`) before this line executes.`,
    };
  }

  if (errorType === 'TypeError') {
    if (m.includes('not subscriptable')) {
      return {
        family: 'TypeError',
        summary: 'You used square brackets `[...]` on a value (such as `None`, `int`, or `float`) that does not hold indexed items.',
        action: 'Check whether a void method like `.sort()` returned `None` and overwrote your list or string variable.',
      };
    }
    if (m.includes('unsupported operand')) {
      return {
        family: 'TypeError',
        summary: 'An operator was applied to incompatible types (for example, adding a `str` from `input()` directly to an `int`).',
        action: 'Convert the text with `int(...)` or `float(...)`, or inspect the variable types in Lens C (Heap).',
      };
    }
    return {
      family: 'TypeError',
      summary: 'An operation or function received a value of the wrong data type or the wrong number of arguments.',
      action: 'Check the active stack frame types in Lens C and compare them with what this operator or function expects.',
    };
  }

  if (errorType === 'ValueError') {
    if (m.includes('could not convert string to float') || m.includes('invalid literal for int')) {
      return {
        family: 'ValueError',
        summary: 'The text passed to `int()` or `float()` contains characters that cannot be parsed as a number.',
        action: 'Guard the conversion with `try` / `except ValueError:` or strip extra whitespace and punctuation first.',
      };
    }
    return {
      family: 'ValueError',
      summary: 'The value had the right data type, but its content is outside what this function or unpack accepts.',
      action: 'Inspect the exact variable value in Lens A/C on the line where the exception fired.',
    };
  }

  if (errorType === 'IndexError') {
    return {
      family: 'IndexError',
      summary: 'Your index requested a position beyond the length of the list or string (remember valid indices run `0` to `len - 1`).',
      action: 'Add a guardian check such as `if len(words) < 3: continue` before indexing `words[...]`.',
    };
  }

  if (errorType === 'KeyError') {
    const quoted = m.replace(/['"]/g, '');
    return {
      family: 'KeyError',
      summary: `The dictionary does not contain the key \`${quoted}\` yet.`,
      action: 'Use `counts.get(key, 0) + 1` or check `if key in counts:` before reading `counts[key]`.',
    };
  }

  if (errorType === 'ZeroDivisionError') {
    return {
      family: 'ZeroDivisionError',
      summary: 'A division (`/`, `//`) or modulo (`%`) evaluated with `0` on the right-hand side.',
      action: 'Guard the denominator first using short-circuiting (`y != 0 and x / y > 2`) or an `if count > 0:` branch.',
    };
  }

  if (errorType === 'FileNotFoundError') {
    return {
      family: 'FileNotFoundError',
      summary: 'No file with that path exists in the mounted `/data` or `/workspace` virtual directory.',
      action: 'Check the exact filename spelling in the /data Files tab (e.g., `sensor_log.txt`, `field_poem.txt`, `mission_brief.txt`).',
    };
  }

  return {
    family: 'Other',
    summary: `CPython raised \`${errorType}\` while executing this statement.`,
    action: 'Step backwards one step in the Execution Scrubber or ask Whyline what changed just before this line.',
  };
}

export function normalizeErrorFamily(errorType: string): ErrorFamily | null {
  const valid: ErrorFamily[] = [
    'SyntaxError',
    'IndentationError',
    'NameError',
    'TypeError',
    'ValueError',
    'IndexError',
    'KeyError',
    'ZeroDivisionError',
    'FileNotFoundError',
  ];
  return (valid.includes(errorType as ErrorFamily) ? errorType : null) as ErrorFamily | null;
}
