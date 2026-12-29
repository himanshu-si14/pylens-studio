import type { ChapterData } from '../types/schema';

/**
 * 12 original interactive Python chapters authored for PyLens Studio.
 */
export const CHAPTERS: ChapterData[] = [
  {
    chapterId: 1,
    slug: 'thinking-in-code',
    title: 'Thinking like a programmer',
    shortTitle: 'Foundations',
    summary: 'How CPUs, memory, and Python interpreters execute instructions, why errors happen, and how to debug methodically.',
    licenseTag: 'ORIGINAL',
    status: 'active',
    sourceCounts: { glossary: 19, targetGlossary: 19, exercises: 8, targetExercises: 8, figures: 3 },
    signatureVisualizer: 'Hardware Flow & Step-by-Step Execution',
    defaultLens: 'A',
    defaultCode: `# Chapter 1: Sequential execution & state updates
panels = 4
print("Arrays online:", panels)
watts = panels * 320
print("Peak output (W):", watts)
# Change 'watts' to 'wattz' to watch a NameError happen live`,
    kcs: [
      { kcId: 'ch01.hardware_flow', chapterId: 1, label: 'CPU–RAM–Disk Data Flow', beta: -0.3, gamma: 0.65, rho: -0.15, prerequisites: [] },
      { kcId: 'ch01.syntax_semantics', chapterId: 1, label: 'Syntax vs. Semantics', beta: -0.4, gamma: 0.7, rho: -0.18, prerequisites: ['ch01.hardware_flow'] },
    ],
    figures: [
      { id: 'fig-1-1', chapterId: 1, figureNumber: 'Fig 1.1', title: 'Hardware Architecture Data Flow', widgetType: 'hardware-flow', caption: 'Step through how Python scripts move from storage into RAM, execute on the CPU, and emit output.' },
      { id: 'fig-1-2', chapterId: 1, figureNumber: 'Fig 1.2', title: 'Interpreter Execution Loop', widgetType: 'hardware-flow', caption: 'Trace sequential statement execution inside CPython 3.14.' },
      { id: 'fig-1-3', chapterId: 1, figureNumber: 'Fig 1.3', title: 'Read, Run, Reason, Restore', widgetType: 'hardware-flow', caption: 'Systematic debugging loop anchored by green checkpoint dots on the Retreat Rail.' },
    ],
    sections: [
      {
        id: 'ch1-s1',
        heading: 'From Everyday Tasks to Exact Instructions',
        paragraphs: [
          'Modern computers move data across distinct layers: secondary storage holds files persistently, main memory keeps active values while a program runs, and the CPU executes instructions billions of times per second.',
          'Python lets you express ideas in readable English-like statements instead of raw binary. The interpreter parses your script, checks grammar rules, and executes each line in order.',
        ],
        figureId: 'fig-1-1',
      },
      {
        id: 'ch1-s2',
        heading: 'Debugging Without Guessing',
        paragraphs: [
          'Random edits waste time and hide the real cause of a bug. Instead, read the line cited by the error, run a tiny experiment, reason about the value types, and restore your last passing green dot on the Retreat Rail whenever an edit goes sideways.',
        ],
        codeSnippet: {
          title: 'Updating a counter step by step',
          code: `tickets = 10\nprint(tickets)\ntickets = tickets + 5\nprint(tickets)`,
          autoLens: 'A',
          blockType: 'script',
        },
        predictGate: {
          id: 'pg-ch1-1',
          chapterId: 1,
          prompt: 'Before running, what two numbers print when `tickets` starts at 10 and updates via `tickets = tickets + 5`?',
          code: `tickets = 10\nprint(tickets)\ntickets = tickets + 5\nprint(tickets)`,
          expectedOutput: '10\n15',
          explanation: 'In Python, `=` evaluates the right-hand side first and binds the new result back to `tickets`.',
        },
      },
    ],
    mnemonicCards: [
      {
        id: 'mc-ch1-1',
        chapterId: 1,
        kcId: 'ch01.syntax_semantics',
        title: 'Error Classification Check',
        variants: [
          { prompt: 'You run `prnt("ready")` — which exception fires?', code: 'prnt("ready")', answer: 'NameError (misspelled built-in name)', explanation: 'The syntax is valid Python, so it parses cleanly and only fails when looking up `prnt` at runtime.' },
          { prompt: 'Your script calculates `price + tax` instead of `price * tax` without crashing. What kind of bug is this?', code: 'total = price + tax', answer: 'Semantic error', explanation: 'Grammar and runtime are valid, yet the computed meaning does not match the goal.' },
        ],
      },
    ],
    errorFamilies: ['SyntaxError', 'NameError', 'IndentationError'],
    attributionNote: 'Original curriculum content authored for PyLens Studio.',
  },
  {
    chapterId: 2,
    slug: 'values-expressions',
    title: 'Values, types, and expressions',
    shortTitle: 'Expressions',
    summary: 'Data types, clear variable naming, operator precedence, true vs. floor division, and catching silent comma traps.',
    licenseTag: 'ORIGINAL',
    status: 'active',
    sourceCounts: { glossary: 18, targetGlossary: 18, exercises: 5, targetExercises: 5, figures: 0 },
    signatureVisualizer: 'Inline Expression Collapse & Bug X-Ray',
    defaultLens: 'A',
    defaultCode: `# Chapter 2: Inline expression collapse (inspect Lens A)
batch_cost = (8 + 12) * (15 - 6)
print("batch_cost =", batch_cost)

# Watch what happens when commas sneak into a big integer:
print(2,500,000)

# Clear naming & arithmetic
shifts = 38
hourly_rate = 14.5
payout = shifts * hourly_rate
print("payout =", payout)`,
    kcs: [
      { kcId: 'ch02.precedence', chapterId: 2, label: 'Operator Precedence', beta: -0.25, gamma: 0.72, rho: -0.15, prerequisites: ['ch01.syntax_semantics'] },
      { kcId: 'ch02.types_input', chapterId: 2, label: 'Types, Casting & Naming', beta: -0.35, gamma: 0.68, rho: -0.16, prerequisites: ['ch02.precedence'] },
    ],
    figures: [],
    sections: [
      {
        id: 'ch2-s1',
        heading: 'Values, Types, and Readable Names',
        paragraphs: [
          'Every piece of data in Python has a runtime type such as `int`, `float`, or `str`. Descriptive names like `distance_km` and `battery_pct` communicate intent instantly to teammates while Python treats any legal non-keyword identifier identically.',
        ],
      },
      {
        id: 'ch2-s2',
        heading: 'Precedence & The Comma Mistake',
        paragraphs: [
          'Python evaluates parentheses first, then exponents (`**`), multiplication/division/modulus (`*`, `/`, `//`, `%`), and finally addition/subtraction (`+`, `-`). Watch Lens A collapse each sub-expression live.',
        ],
        codeSnippet: {
          title: 'Commas vs. underscores in print()',
          code: `print(2,500,000)\nprint(2_500_000)`,
          autoLens: 'A',
          blockType: 'script',
        },
        predictGate: {
          id: 'pg-ch2-1',
          chapterId: 2,
          prompt: 'What does `print(2,500,000)` print in Python 3?',
          code: `print(2,500,000)`,
          expectedOutput: '2 500 0',
          explanation: 'Commas separate three distinct arguments (`2`, `500`, `000`), outputting `2 500 0`. Use underscores (`2_500_000`) for readable large numbers.',
          options: ['2500000', '2,500,000', '2 500 0', 'SyntaxError'],
        },
      },
    ],
    mnemonicCards: [
      {
        id: 'mc-ch2-1',
        chapterId: 2,
        kcId: 'ch02.precedence',
        title: 'Floor Division & Remainder',
        variants: [
          { prompt: 'Evaluate `22 // 6` and `22 % 6`.', answer: '3 and 4', explanation: '6 fits into 22 three whole times, leaving remainder 4.' },
          { prompt: 'Evaluate `29 // 5` and `29 % 5`.', answer: '5 and 4', explanation: '5 × 5 = 25, remainder 4.' },
          { prompt: 'Evaluate `14 // 4` and `14 % 4`.', answer: '3 and 2', explanation: '4 × 3 = 12, remainder 2.' },
        ],
      },
    ],
    errorFamilies: ['TypeError', 'ValueError', 'NameError'],
    attributionNote: 'Original curriculum content authored for PyLens Studio.',
  },
  {
    chapterId: 3,
    slug: 'decisions-and-guards',
    title: 'Conditionals and safe guards',
    shortTitle: 'Conditionals',
    summary: 'Boolean comparisons, if/elif/else ladders, try/except recovery, and short-circuit guard clauses.',
    licenseTag: 'ORIGINAL',
    status: 'active',
    sourceCounts: { glossary: 14, targetGlossary: 14, exercises: 3, targetExercises: 3, figures: 4 },
    signatureVisualizer: 'Branch Flow & Short-Circuit X-Ray',
    defaultLens: 'A',
    defaultCode: `# Chapter 3: Short-Circuit X-Ray & Safety Guard
watts = 480
voltage = 0

# Because (voltage != 0) is False, Python skips (watts / voltage) completely!
safe = (voltage != 0) and (watts / voltage > 5)
print("safe =", safe)

# Tiered courier payout check
hours = 44
rate = 10.0
if hours > 38:
    payout = 38 * rate + (hours - 38) * rate * 1.5
else:
    payout = hours * rate
print("payout =", payout)`,
    kcs: [
      { kcId: 'ch03.branching', chapterId: 3, label: 'Chained if/elif/else Flow', beta: -0.35, gamma: 0.72, rho: -0.15, prerequisites: ['ch02.types_input'] },
      { kcId: 'ch03.short_circuit', chapterId: 3, label: 'Short-Circuit Guards', beta: -0.55, gamma: 0.75, rho: -0.2, prerequisites: ['ch03.branching'] },
      { kcId: 'ch03.try_except', chapterId: 3, label: 'try/except Input Recovery', beta: -0.45, gamma: 0.7, rho: -0.18, prerequisites: ['ch03.branching'] },
    ],
    figures: [
      { id: 'fig-3-1', chapterId: 3, figureNumber: 'Fig 3.1', title: 'Single if Branch Gate', widgetType: 'branch-flow', caption: 'Observe taken vs. skipped code paths when a boolean guard evaluates.' },
      { id: 'fig-3-2', chapterId: 3, figureNumber: 'Fig 3.2', title: 'Two-Way if/else Fork', widgetType: 'branch-flow', caption: 'Mutually exclusive execution paths from a single test.' },
      { id: 'fig-3-3', chapterId: 3, figureNumber: 'Fig 3.3', title: 'Ordered if/elif/else Ladder', widgetType: 'branch-flow', caption: 'First-match-wins branching for delivery rating tiers.' },
      { id: 'fig-3-4', chapterId: 3, figureNumber: 'Fig 3.4', title: 'Short-Circuit Guard Inspector', widgetType: 'short-circuit-flow', caption: 'Adjust the denominator slider to watch Python skip risky division.' },
    ],
    sections: [
      {
        id: 'ch3-s1',
        heading: 'Preventing Crashes with Short-Circuit Guards',
        paragraphs: [
          'For `A and B`, Python stops immediately whenever `A` is `False`. Placing `denom != 0` to the left of `num / denom > 2` prevents `ZeroDivisionError` — and PyLens dims the skipped right-hand operand in Lens A.',
        ],
        figureId: 'fig-3-4',
      },
      {
        id: 'ch3-s2',
        heading: 'Handling Messy Inputs with try / except',
        paragraphs: [
          'Real sensors and users send malformed text like `"offline"` or `"N/A"`. Wrapping `float(raw)` inside `try:` with `except ValueError:` keeps your script running smoothly.',
        ],
        predictGate: {
          id: 'pg-ch3-1',
          chapterId: 3,
          prompt: 'With `x = 1` and `y = 0`, what does `(y != 0) and (x / y > 2)` produce?',
          code: `x = 1\ny = 0\nprint((y != 0) and (x / y > 2))`,
          expectedOutput: 'False',
          explanation: 'Because `y != 0` is `False`, Python skips `x / y` completely and returns `False`.',
          options: ['ZeroDivisionError', 'True', 'False', 'None'],
        },
      },
    ],
    mnemonicCards: [
      {
        id: 'mc-ch3-1',
        chapterId: 3,
        kcId: 'ch03.short_circuit',
        title: 'Guard Ordering Check',
        variants: [
          { prompt: 'Does `(x / y > 2) and (y != 0)` prevent a crash when `y = 0`?', answer: 'No — raises ZeroDivisionError', explanation: 'Division runs on the left before `y != 0` is ever checked.' },
          { prompt: 'Does `(y != 0) and (x / y > 2)` prevent a crash when `y = 0`?', answer: 'Yes — evaluates to False', explanation: '`y != 0` fails first, short-circuiting the division.' },
        ],
      },
    ],
    errorFamilies: ['IndentationError', 'ValueError', 'ZeroDivisionError'],
    attributionNote: 'Original curriculum content authored for PyLens Studio.',
  },
  {
    chapterId: 4,
    slug: 'reusable-functions',
    title: 'Functions and call frames',
    shortTitle: 'Functions',
    summary: 'Packaging logic into reusable functions, inspecting push/pop call frames, and separating return values from print().',
    licenseTag: 'ORIGINAL',
    status: 'active',
    sourceCounts: { glossary: 19, targetGlossary: 19, exercises: 7, targetExercises: 7, figures: 0 },
    signatureVisualizer: 'Call-Stack Frames & Void None Alert',
    defaultLens: 'C',
    defaultCode: `# Chapter 4: Call frames & returning vs. printing
def banner(label):
    print("---", label, "---")

def estimate_kwh(panels, hours):
    output = panels * 0.32 * hours
    return round(output, 2)

res = banner("Roof Array")
print("banner returned:", res)
daily = estimate_kwh(6, 5.5)
print("daily kWh:", daily)`,
    kcs: [
      { kcId: 'ch04.call_stack', chapterId: 4, label: 'Call Frames & Parameters', beta: -0.4, gamma: 0.72, rho: -0.18, prerequisites: ['ch03.branching'] },
      { kcId: 'ch04.fruitful_void', chapterId: 4, label: 'Fruitful vs. Void Returns', beta: -0.45, gamma: 0.74, rho: -0.18, prerequisites: ['ch04.call_stack'] },
    ],
    figures: [],
    sections: [
      {
        id: 'ch4-s1',
        heading: 'How Arguments Enter a Stack Frame',
        paragraphs: [
          'Each function call allocates a temporary stack frame in Lens C. Caller values bind to local parameter names, and when the function finishes, the frame pops off cleanly.',
        ],
      },
      {
        id: 'ch4-s2',
        heading: 'Returning Values vs. Returning None',
        paragraphs: [
          'Fruitful functions pass data back to the caller with `return`. Void functions perform side effects (such as `print()`) and implicitly return `None`. Trying to multiply `None` later triggers `TypeError`.',
        ],
        predictGate: {
          id: 'pg-ch4-1',
          chapterId: 4,
          prompt: 'What is stored in `out` after `out = print("ok")`?',
          code: `out = print("ok")\nprint(repr(out))`,
          expectedOutput: 'None',
          explanation: '`print()` displays text on screen and always returns `None`.',
          options: ['"ok"', 'None', 'True', 'TypeError'],
        },
      },
    ],
    mnemonicCards: [
      {
        id: 'mc-ch4-1',
        chapterId: 4,
        kcId: 'ch04.fruitful_void',
        title: 'Return vs. Print',
        variants: [
          { prompt: '`def double(n): print(n * 2)`. What happens on `double(4) + 1`?', answer: 'TypeError (NoneType + int)', explanation: 'Because `double` lacks `return`, it yields `None`.' },
          { prompt: '`def triple(n): return n * 3`. What is `triple(4) + 1`?', answer: '13', explanation: '`triple(4)` hands back `12`, then `12 + 1 = 13`.' },
        ],
      },
    ],
    errorFamilies: ['NameError', 'TypeError', 'IndentationError'],
    attributionNote: 'Original curriculum content authored for PyLens Studio.',
  },
  {
    chapterId: 5,
    slug: 'loops-and-traces',
    title: 'Loops and iteration matrices',
    shortTitle: 'Iteration',
    summary: 'While and for loops, accumulator patterns, None sentinels for min/max, and inspecting all iterations side-by-side.',
    licenseTag: 'ORIGINAL',
    status: 'active',
    sourceCounts: { glossary: 7, targetGlossary: 7, exercises: 2, targetExercises: 2, figures: 0 },
    signatureVisualizer: 'Projection Box Loop Matrix',
    defaultLens: 'B',
    defaultCode: `# Chapter 5: Inspect Lens B (Projection Box Loop Matrix)
readings = [18, 24, 15, 31, 19, 27]
count = 0
total = 0
peak = None

for temp in readings:
    count = count + 1
    total = total + temp
    if peak is None or temp > peak:
        peak = temp

print("count:", count, "total:", total, "peak:", peak)`,
    kcs: [
      { kcId: 'ch05.accumulators', chapterId: 5, label: 'Counting & Summing Loops', beta: -0.35, gamma: 0.72, rho: -0.15, prerequisites: ['ch04.call_stack'] },
      { kcId: 'ch05.extrema_sentinel', chapterId: 5, label: 'None Sentinel Min/Max Pattern', beta: -0.5, gamma: 0.74, rho: -0.18, prerequisites: ['ch05.accumulators'] },
    ],
    figures: [],
    sections: [
      {
        id: 'ch5-s1',
        heading: 'Viewing Every Iteration Simultaneously',
        paragraphs: [
          'Lens B arranges loop variables as rows and iterations as columns so you can spot wrong initializers, skipped elements, and off-by-one defects instantly.',
        ],
      },
      {
        id: 'ch5-s2',
        heading: 'Binary-Search Debugging',
        paragraphs: [
          'For long loops, inspect the state halfway through the matrix instead of clicking step-by-step from index 0. If the midpoint already looks wrong, look earlier; otherwise, narrow in on the second half.',
        ],
        predictGate: {
          id: 'pg-ch5-1',
          chapterId: 5,
          prompt: 'Why start `lowest = None` instead of `lowest = 0` when finding the minimum temperature?',
          code: `lowest = None\nfor t in [14, 19, 11]:\n    if lowest is None or t < lowest:\n        lowest = t\nprint(lowest)`,
          expectedOutput: '11',
          explanation: 'Starting at `0` wrongly keeps `0` whenever all real readings are positive.',
          options: ['0 crashes loops', '0 beats all positive inputs', 'None sorts faster', 'Syntax requires None'],
        },
      },
    ],
    mnemonicCards: [
      {
        id: 'mc-ch5-1',
        chapterId: 5,
        kcId: 'ch05.extrema_sentinel',
        title: 'Sentinel Check',
        variants: [
          { prompt: 'Finding min of `[22, 16, 30]` with `m = 0` prints?', answer: '0 (bug!)', explanation: 'No positive input is less than `0`.' },
          { prompt: 'Finding min of `[-8, -2, -12]` with `m = None` prints?', answer: '-12', explanation: 'The first item seeds `m` to `-8`, then `-12` updates it.' },
        ],
      },
    ],
    errorFamilies: ['TypeError', 'ValueError', 'ZeroDivisionError'],
    attributionNote: 'Original curriculum content authored for PyLens Studio.',
  },
  {
    chapterId: 6,
    slug: 'text-and-slicing',
    title: 'Strings, slicing, and parsing',
    shortTitle: 'Strings',
    summary: 'Zero-based and negative indexing, half-open slices, immutability, string methods, and extracting numeric fields.',
    licenseTag: 'ORIGINAL',
    status: 'active',
    sourceCounts: { glossary: 13, targetGlossary: 13, exercises: 5, targetExercises: 5, figures: 1 },
    signatureVisualizer: 'Dual String Index Ruler & Immutability Lock',
    defaultLens: 'C',
    defaultCode: `# Chapter 6: Slicing & telemetry field extraction
tag = "harbor"
print("slice [1:4]:", repr(tag[1:4]))
print("last char:", repr(tag[-1]))

line = "Efficiency-Index: 0.9142"
sep = line.find(":")
score = float(line[sep + 1:].strip())
print("efficiency:", score)`,
    kcs: [
      { kcId: 'ch06.slicing', chapterId: 6, label: 'Positive/Negative Indexing & Slices', beta: -0.35, gamma: 0.72, rho: -0.15, prerequisites: ['ch05.accumulators'] },
      { kcId: 'ch06.immutability_methods', chapterId: 6, label: 'Immutability & String Methods', beta: -0.4, gamma: 0.72, rho: -0.16, prerequisites: ['ch06.slicing'] },
    ],
    figures: [
      { id: 'fig-6-1', chapterId: 6, figureNumber: 'Fig 6.1', title: 'Dual String Index Ruler', widgetType: 'string-ruler', caption: 'Slide `[start:end]` bounds across positive and negative indices.' },
    ],
    sections: [
      {
        id: 'ch6-s1',
        heading: 'Half-Open Slice Windows',
        paragraphs: [
          'In `s[start:end]`, `start` is included and `end` is excluded. That guarantees `len(s[a:b]) == b - a` when in bounds, and `s[:k] + s[k:]` always equals `s`.',
        ],
        figureId: 'fig-6-1',
      },
      {
        id: 'ch6-s2',
        heading: 'Strings Cannot Mutate in Place',
        paragraphs: [
          'Assigning `label[0] = "C"` triggers `TypeError`. Methods like `.strip()`, `.lower()`, and `.replace()` always return a brand-new string.',
        ],
        predictGate: {
          id: 'pg-ch6-1',
          chapterId: 6,
          prompt: 'What does `city = "nordic"; print(city[1:4])` print?',
          code: `city = "nordic"\nprint(city[1:4])`,
          expectedOutput: 'ord',
          explanation: 'Indices 1, 2, 3 are `o`, `r`, `d`; index 4 (`i`) is excluded.',
        },
      },
    ],
    mnemonicCards: [
      {
        id: 'mc-ch6-1',
        chapterId: 6,
        kcId: 'ch06.slicing',
        title: 'Slice Trace',
        variants: [
          { prompt: 'What is `label[2:5]`?', code: "label = 'compass'", answer: "'mpa'", explanation: 'Positions 2, 3, 4 are `m`, `p`, `a`.' },
          { prompt: 'What is `item[1:4]`?', code: "item = 'turbine'", answer: "'urb'", explanation: 'Positions 1, 2, 3 are `u`, `r`, `b`.' },
          { prompt: 'What is `tag[-3:]`?', code: "tag = 'sensor'", answer: "'sor'", explanation: 'Last three characters through the end.' },
        ],
      },
    ],
    errorFamilies: ['IndexError', 'TypeError', 'ValueError'],
    attributionNote: 'Original curriculum content authored for PyLens Studio.',
  },
  {
    chapterId: 7,
    slug: 'streaming-files',
    title: 'Files and streaming reads',
    shortTitle: 'Files',
    summary: 'Reading /data logs line-by-line in O(1) RAM, visualizing hidden newline characters, and guarding missing files.',
    licenseTag: 'ORIGINAL',
    status: 'active',
    sourceCounts: { glossary: 5, targetGlossary: 5, exercises: 3, targetExercises: 3, figures: 1 },
    signatureVisualizer: 'File Tape Head & O(1) RAM Bar',
    defaultLens: 'C',
    defaultCode: `# Chapter 7: Stream /data/sensor_log.txt in O(1) RAM (open Lens C!)
fhand = open("sensor_log.txt")
count = 0
total = 0.0

for line in fhand:
    line = line.rstrip()
    if line.startswith("Efficiency-Index:"):
        val = float(line.split(":")[1].strip())
        total = total + val
        count = count + 1

fhand.close()
print("Readings:", count, "Average:", round(total / count, 4))`,
    kcs: [
      { kcId: 'ch07.file_streaming', chapterId: 7, label: 'File Handles & O(1) Streaming', beta: -0.4, gamma: 0.72, rho: -0.18, prerequisites: ['ch06.immutability_methods'] },
      { kcId: 'ch07.qa_mindset', chapterId: 7, label: 'Defensive Input QA Testing', beta: -0.5, gamma: 0.7, rho: -0.16, prerequisites: ['ch07.file_streaming'] },
    ],
    figures: [
      { id: 'fig-7-1', chapterId: 7, figureNumber: 'Fig 7.1', title: 'File Tape Head & Newline X-Ray', widgetType: 'file-tape', caption: 'Compare constant-memory line streaming against loading an entire file with `.read()`.' },
    ],
    sections: [
      {
        id: 'ch7-s1',
        heading: 'Streaming Handles vs. Exhausting `.read()`',
        paragraphs: [
          'Calling `open("sensor_log.txt")` returns a lightweight handle rather than loading every byte into RAM. Iterating `for line in fhand:` keeps memory flat even on multi-gigabyte server logs.',
        ],
        figureId: 'fig-7-1',
      },
      {
        id: 'ch7-s2',
        heading: 'Think Like a Quality Assurance Engineer',
        paragraphs: [
          'Test your parsers against empty files, extra blank lines, and unexpected names before trusting them on production logs.',
        ],
      },
    ],
    mnemonicCards: [
      {
        id: 'mc-ch7-1',
        chapterId: 7,
        kcId: 'ch07.file_streaming',
        title: 'Cursor & Newlines',
        variants: [
          { prompt: 'You call `f.read()` and immediately call `len(f.read())`. What returns?', answer: '0', explanation: 'The cursor is already at EOF after the first read.' },
          { prompt: 'What does `len("K\\n")` return?', answer: '2', explanation: 'The newline escape `\\n` counts as a single character.' },
        ],
      },
    ],
    errorFamilies: ['FileNotFoundError', 'ValueError', 'ZeroDivisionError'],
    attributionNote: 'Original curriculum content authored for PyLens Studio.',
  },
  {
    chapterId: 8,
    slug: 'lists-and-aliasing',
    title: 'Lists, mutability, and aliasing',
    shortTitle: 'Lists',
    summary: 'In-place mutation, reference aliasing (`is` vs `==`), void method traps like `t = t.sort()`, and guarding `split()`.',
    licenseTag: 'ORIGINAL',
    status: 'active',
    sourceCounts: { glossary: 9, targetGlossary: 9, exercises: 6, targetExercises: 6, figures: 1 },
    signatureVisualizer: 'Aliasing Alarm & Heap Pointer Graph',
    defaultLens: 'C',
    defaultCode: `# Chapter 8: Shared list references & the sort() void trap
primary = [14, 9, 21]
backup = primary
print("same object?", primary is backup, "equal?", primary == backup)

backup[0] = 99  # Fires Aliasing Pulse in Lens C!
print("primary after mutating backup:", primary)

# Classic void-method trap (watch Lens A):
result = primary.sort()
print("primary:", primary, "| result:", result)`,
    kcs: [
      { kcId: 'ch08.aliasing', chapterId: 8, label: 'Aliasing (is vs. ==) & Mutation', beta: -0.5, gamma: 0.74, rho: -0.2, prerequisites: ['ch07.file_streaming'] },
      { kcId: 'ch08.split_guard', chapterId: 8, label: 'split() Parsing & Compound Guards', beta: -0.45, gamma: 0.72, rho: -0.18, prerequisites: ['ch08.aliasing'] },
    ],
    figures: [
      { id: 'fig-8-1', chapterId: 8, figureNumber: 'Fig 8.1', title: 'Alias vs. Shallow Copy Heap Graph', widgetType: 'aliasing-graph', caption: 'Toggle `b = a` vs `b = a[:]` and mutate `b[0]` to see shared heap references.' },
    ],
    sections: [
      {
        id: 'ch8-s1',
        heading: 'Equivalence (`==`) vs. Identity (`is`)',
        paragraphs: [
          'Assigning `backup = primary` copies only the reference pointer, not the list items. Mutating `backup[0]` changes `primary[0]` silently because both names point to the same heap object.',
        ],
        figureId: 'fig-8-1',
      },
      {
        id: 'ch8-s2',
        heading: 'Why `items = items.sort()` Erases Your List',
        paragraphs: [
          'In-place list methods (`sort`, `append`, `extend`, `reverse`) return `None`. Call `items.sort()` on its own line, or use `sorted(items)` to create a new sorted copy.',
        ],
        predictGate: {
          id: 'pg-ch8-1',
          chapterId: 8,
          prompt: 'After `scores = [8, 2, 5]; scores = scores.sort()`, what prints?',
          code: `scores = [8, 2, 5]\nscores = scores.sort()\nprint(scores)`,
          expectedOutput: 'None',
          explanation: '`.sort()` sorts in place and returns `None`, overwriting `scores`.',
          options: ['[2, 5, 8]', '[8, 2, 5]', 'None', 'TypeError'],
        },
      },
    ],
    mnemonicCards: [
      {
        id: 'mc-ch8-1',
        chapterId: 8,
        kcId: 'ch08.aliasing',
        title: 'Alias Check',
        variants: [
          { prompt: '`a = [4, 5]; b = a; b.append(6)`. What is `a`?', answer: '[4, 5, 6]', explanation: '`a` and `b` reference the same mutable list.' },
          { prompt: '`a = [4, 5]; b = a[:]; b.append(6)`. What is `a`?', answer: '[4, 5]', explanation: 'Slicing creates an independent shallow copy.' },
        ],
      },
    ],
    errorFamilies: ['IndexError', 'TypeError', 'ValueError'],
    attributionNote: 'Original curriculum content authored for PyLens Studio.',
  },
  {
    chapterId: 9,
    slug: 'dictionaries-and-counting',
    title: 'Dictionaries and hash lookups',
    shortTitle: 'Dictionaries',
    summary: 'O(1) key lookups, `.get(key, 0) + 1` frequency histograms, and summarizing station logs quickly.',
    licenseTag: 'ORIGINAL',
    status: 'active',
    sourceCounts: { glossary: 11, targetGlossary: 11, exercises: 5, targetExercises: 5, figures: 0 },
    signatureVisualizer: 'Live Frequency Histogram & Loop Matrix',
    defaultLens: 'B',
    defaultCode: `# Chapter 9: Station frequency histogram on /data/sensor_log.txt
counts = dict()
with open("sensor_log.txt") as fhand:
    for line in fhand:
        parts = line.split()
        if len(parts) < 2 or parts[0] != "Reading":
            continue
        station = parts[1]
        counts[station] = counts.get(station, 0) + 1

top_station, top_count = None, None
for st, cnt in counts.items():
    if top_count is None or cnt > top_count:
        top_station, top_count = st, cnt

print("Counts:", counts)
print("Busiest station:", top_station, top_count)`,
    kcs: [
      { kcId: 'ch09.dict_histogram', chapterId: 9, label: 'Dictionary .get() Histograms', beta: -0.4, gamma: 0.75, rho: -0.18, prerequisites: ['ch08.split_guard'] },
      { kcId: 'ch09.dict_max', chapterId: 9, label: 'Max-Loop Over .items()', beta: -0.48, gamma: 0.74, rho: -0.18, prerequisites: ['ch09.dict_histogram'] },
    ],
    figures: [],
    sections: [
      {
        id: 'ch9-s1',
        heading: 'O(1) Hash Lookup vs. Scanning Lists',
        paragraphs: [
          'Checking `key in list` scans element-by-element in `O(n)` time. A dictionary hashes each key into a slot for average `O(1)` lookup whether you store 10 records or 100,000.',
        ],
      },
      {
        id: 'ch9-s2',
        heading: 'The One-Line Histogram Idiom',
        paragraphs: [
          'Direct indexing `counts[k]` raises `KeyError` on missing keys. `counts[k] = counts.get(k, 0) + 1` replaces four lines of `if/else` boilerplate safely.',
        ],
        predictGate: {
          id: 'pg-ch9-1',
          chapterId: 9,
          prompt: 'What does `d = {}; print(d.get("solar", 0) + 1)` print?',
          code: `d = {}\nprint(d.get("solar", 0) + 1)`,
          expectedOutput: '1',
          explanation: '`.get("solar", 0)` returns default `0` without throwing `KeyError`, then adds `1`.',
        },
      },
    ],
    mnemonicCards: [
      {
        id: 'mc-ch9-1',
        chapterId: 9,
        kcId: 'ch09.dict_histogram',
        title: 'Safe Key Access',
        variants: [
          { prompt: 'What raises on `d = {"wind": 2}; print(d["hydro"])`?', answer: 'KeyError', explanation: 'Key `"hydro"` is absent from `d`.' },
          { prompt: 'What returns from `d = {"wind": 2}; d.get("hydro", 0)`?', answer: '0', explanation: '`.get()` supplies the fallback value cleanly.' },
        ],
      },
    ],
    errorFamilies: ['KeyError', 'TypeError', 'IndexError'],
    attributionNote: 'Original curriculum content authored for PyLens Studio.',
  },
  {
    chapterId: 10,
    slug: 'tuples-and-ranking',
    title: 'Tuples and structured sorting',
    shortTitle: 'Tuples',
    summary: 'Immutable records, tuple unpacking, lexicographic comparison, and Decorate–Sort–Undecorate ranking.',
    licenseTag: 'ORIGINAL',
    status: 'active',
    sourceCounts: { glossary: 8, targetGlossary: 8, exercises: 3, targetExercises: 3, figures: 0 },
    signatureVisualizer: 'Sequence Comparison & Unpacking Heap',
    defaultLens: 'C',
    defaultCode: `# Chapter 10: Decorate-Sort-Undecorate ranking on field_poem.txt
counts = {}
with open("field_poem.txt") as fhand:
    for line in fhand:
        for word in line.lower().split():
            counts[word] = counts.get(word, 0) + 1

ranked = [(val, key) for key, val in counts.items()]
ranked.sort(reverse=True)

for val, key in ranked[:5]:
    print(val, key)`,
    kcs: [
      { kcId: 'ch10.tuple_unpack', chapterId: 10, label: 'Tuple Immutability & Unpacking', beta: -0.38, gamma: 0.72, rho: -0.15, prerequisites: ['ch09.dict_histogram'] },
      { kcId: 'ch10.dsu_sort', chapterId: 10, label: 'Decorate–Sort–Undecorate (DSU)', beta: -0.55, gamma: 0.76, rho: -0.2, prerequisites: ['ch10.tuple_unpack', 'ch09.dict_max'] },
    ],
    figures: [],
    sections: [
      {
        id: 'ch10-s1',
        heading: 'Decorate–Sort–Undecorate (DSU)',
        paragraphs: [
          'Python compares tuples left-to-right: element 0 decides first, and element 1 breaks ties. Storing `(count, word)` lets you rank dictionaries by frequency effortlessly.',
        ],
        predictGate: {
          id: 'pg-ch10-1',
          chapterId: 10,
          prompt: 'What does `(2, 1, 999) < (2, 3, 0)` evaluate to?',
          code: `print((2, 1, 999) < (2, 3, 0))`,
          expectedOutput: 'True',
          explanation: 'Index 0 ties (`2 == 2`), index 1 decides (`1 < 3`), and index 2 is never consulted.',
        },
      },
    ],
    mnemonicCards: [
      {
        id: 'mc-ch10-1',
        chapterId: 10,
        kcId: 'ch10.tuple_unpack',
        title: 'One-Item Tuple Syntax',
        variants: [
          { prompt: 'What is `type(("north"))`?', answer: 'str (missing comma)', explanation: 'A trailing comma is required: `("north",)`.' },
          { prompt: 'What is `type(("north",))`?', answer: 'tuple', explanation: 'The trailing comma builds a 1-element tuple.' },
        ],
      },
    ],
    errorFamilies: ['TypeError', 'ValueError', 'KeyError'],
    attributionNote: 'Original curriculum content authored for PyLens Studio.',
  },
  {
    chapterId: 11,
    slug: 'relational-sqlite',
    title: 'Relational databases with SQLite',
    shortTitle: 'SQLite & ER',
    summary: 'Schema normalization across Author/Shelf/Book and M:N Member/Role tables, parameterized queries, and live ER graphs.',
    licenseTag: 'ORIGINAL',
    status: 'active',
    sourceCounts: { glossary: 11, targetGlossary: 11, exercises: 0, targetExercises: 6, figures: 9 },
    signatureVisualizer: 'Live SQLite Crow’s Foot ER & Row Diff Lens',
    defaultLens: 'D',
    defaultCode: `# Chapter 11: Live SQLite Crow's Foot ER (open Lens D!)
import sqlite3

conn = sqlite3.connect(":memory:")
conn.execute("PRAGMA foreign_keys = ON")
cur = conn.cursor()

cur.execute("""
CREATE TABLE Author (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT UNIQUE NOT NULL
)""")
cur.execute("""
CREATE TABLE Book (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT UNIQUE NOT NULL,
    author_id INTEGER NOT NULL,
    FOREIGN KEY (author_id) REFERENCES Author(id)
)""")
cur.execute("INSERT OR IGNORE INTO Author (name) VALUES (?)", ("Maya Lin",))
cur.execute("INSERT OR IGNORE INTO Author (name) VALUES (?)", ("Tomas Novak",))
cur.execute("INSERT INTO Book (title, author_id) VALUES (?, ?)", ("Signals Over Water", 1))
cur.execute("INSERT INTO Book (title, author_id) VALUES (?, ?)", ("Debugging With Calm", 2))

rows = cur.execute("""
SELECT Book.title, Author.name
FROM Book JOIN Author ON Book.author_id = Author.id
ORDER BY Author.name
""").fetchall()
print("Joined rows:", rows)`,
    kcs: [
      { kcId: 'ch11.sql_crud', chapterId: 11, label: 'Parameterized SQL CRUD (?)', beta: -0.45, gamma: 0.74, rho: -0.18, prerequisites: ['ch10.tuple_unpack'] },
      { kcId: 'ch11.normalization', chapterId: 11, label: 'Normalization & M:N Junctions', beta: -0.6, gamma: 0.76, rho: -0.22, prerequisites: ['ch11.sql_crud'] },
      { kcId: 'ch11.fk_join', chapterId: 11, label: 'PRAGMA foreign_keys & JOIN ... ON', beta: -0.58, gamma: 0.75, rho: -0.2, prerequisites: ['ch11.normalization'] },
    ],
    figures: Array.from({ length: 9 }, (_, i) => ({
      id: `fig-11-${i + 1}`,
      chapterId: 11,
      figureNumber: `Fig 11.${i + 1}`,
      title: [
        'Relational Table & Row Schema',
        'Flat Single-Table Layout',
        'Normalized 3-Table Blueprint',
        'Author–Shelf–Book Foreign Keys',
        'Idempotent INSERT OR IGNORE Lookup',
        'JOIN ... ON Row Matching',
        'Many-to-Many Member Junction',
        'Composite Primary Key (member_id, club_id)',
        'PRAGMA foreign_keys Integrity Gate',
      ][i],
      widgetType: 'er-diagram' as const,
      caption: 'Live schema view synchronized directly with Python `sqlite3` inside Lens D.',
    })),
    sections: [
      {
        id: 'ch11-s1',
        heading: 'Store Facts Once, Link With Keys',
        paragraphs: [
          'Repeating an author’s full name on thousands of book rows causes drift whenever a typo is edited. Separating `Author`, `Shelf`, and `Book` keeps each entity in one row linked by foreign keys. Lens D surfaces the active `PRAGMA foreign_keys` state because Python `sqlite3` disables constraint enforcement by default.',
        ],
        figureId: 'fig-11-4',
      },
      {
        id: 'ch11-s2',
        heading: 'Hands-On SQLite Labs (6 Guided Exercises)',
        paragraphs: [
          'Practice relational modeling end-to-end across 6 interactive SQLite labs covering parameterized CRUD, normalization refactors, `books.csv` loading, multi-table JOINs, M:N workshop rosters, and foreign-key integrity debugging.',
        ],
      },
    ],
    mnemonicCards: [
      {
        id: 'mc-ch11-1',
        chapterId: 11,
        kcId: 'ch11.sql_crud',
        title: 'Safe SQL Binding',
        variants: [
          { prompt: 'Why use `cur.execute("... WHERE name = ?", (x,))` instead of an f-string?', answer: 'Blocks SQL injection and quote bugs', explanation: 'Parameters bind strictly as data values, never executable SQL text.' },
          { prompt: 'Does Python `sqlite3` enforce `FOREIGN KEY` constraints automatically?', answer: 'No — enable PRAGMA foreign_keys = ON', explanation: 'Execute the pragma per connection before opening a transaction.' },
        ],
      },
    ],
    errorFamilies: ['TypeError', 'ValueError', 'FileNotFoundError'],
    attributionNote: 'Original curriculum content authored for PyLens Studio.',
  },
  {
    chapterId: 12,
    slug: 'data-pipelines',
    title: 'Multi-stage data pipelines',
    shortTitle: 'Data Pipelines',
    summary: 'Cache-first geocoding maps, damped PageRank link analysis, and domain-normalized forum analytics.',
    licenseTag: 'ORIGINAL',
    status: 'active',
    sourceCounts: { glossary: 12, targetGlossary: 12, exercises: 4, targetExercises: 4, figures: 4 },
    signatureVisualizer: 'Station Map · D3 Force Graph · Support Trends',
    defaultLens: 'D',
    defaultCode: `# Chapter 12: Damped PageRank over campus_links.json
import json

graph = json.load(open("campus_links.json"))
nodes = [n["id"] for n in graph["nodes"]]
edges = graph["edges"]
out_links = {n: [] for n in nodes}
for e in edges:
    out_links[e["source"]].append(e["target"])

ranks = {n: 1.0 for n in nodes}
damping = 0.85
for it in range(1, 9):
    new_ranks = {n: (1 - damping) for n in nodes}
    for src in nodes:
        targets = out_links[src]
        if targets:
            share = damping * ranks[src] / len(targets)
            for t in targets:
                new_ranks[t] += share
    delta = sum(abs(new_ranks[n] - ranks[n]) for n in nodes) / len(nodes)
    ranks = new_ranks
    print(f"iter {it}: avg_delta = {delta:.5f}")`,
    kcs: [
      { kcId: 'ch12.etl_cache', chapterId: 12, label: 'Caching & Rate-Limited Ingestion', beta: -0.5, gamma: 0.75, rho: -0.18, prerequisites: ['ch11.fk_join'] },
      { kcId: 'ch12.pagerank', chapterId: 12, label: 'PageRank Damping & Convergence', beta: -0.62, gamma: 0.76, rho: -0.2, prerequisites: ['ch12.etl_cache'] },
      { kcId: 'ch12.forum_viz', chapterId: 12, label: 'Alias Mapping & Time-Series ETL', beta: -0.55, gamma: 0.74, rho: -0.18, prerequisites: ['ch12.etl_cache'] },
    ],
    figures: [
      { id: 'fig-12-1', chapterId: 12, figureNumber: 'Fig 12.1', title: 'Global Station Coordinate Map', widgetType: 'stations-map', caption: 'Offline vector map fed by `stations_snapshot.json` with table toggle.' },
      { id: 'fig-12-2', chapterId: 12, figureNumber: 'Fig 12.2', title: 'Force-Directed Link Rank Network', widgetType: 'pagerank-graph', caption: 'Draggable D3 network scaling node radius with live PageRank score.' },
      { id: 'fig-12-3', chapterId: 12, figureNumber: 'Fig 12.3', title: 'Support Forum Topics & Trends', widgetType: 'forum-chart', caption: 'Monthly ticket volume and topic frequency from `forum_metrics.json`.' },
      { id: 'fig-12-4', chapterId: 12, figureNumber: 'Fig 12.4', title: 'Decoupled 3-Stage ETL Flow', widgetType: 'forum-chart', caption: 'Separate ingestion, cleaning/modeling, and visual reporting.' },
    ],
    sections: [
      {
        id: 'ch12-s1',
        heading: 'Decouple Gather, Clean, and Visualize',
        paragraphs: [
          'Real analytics pipelines save raw fetches into a local cache table first, clean aliases and compute metrics second, and render charts third. That way tweaking a visualization never burns network quota or repeats slow crawls.',
        ],
        figureId: 'fig-12-2',
      },
      {
        id: 'ch12-s2',
        heading: 'Capstone Projects & Local Dataset Explorer',
        paragraphs: [
          'Explore all three full pipelines in the Projects Studio — Weather Station Map, Link Influence Ranker, and Engineering Support Trends — plus a private client-side analyzer for your own `.txt` or `.csv` files.',
        ],
      },
    ],
    mnemonicCards: [
      {
        id: 'mc-ch12-1',
        chapterId: 12,
        kcId: 'ch12.pagerank',
        title: 'Why Damping (0.85) Matters',
        variants: [
          { prompt: 'In PageRank, what happens to nodes with zero incoming edges if `damping = 1.0`?', answer: 'Their score collapses to 0.0', explanation: 'The `(1 - d)` teleportation floor keeps probability distributed across the graph.' },
          { prompt: 'When should iterative ranking stop?', answer: 'When average delta nears 0.0', explanation: 'Near-zero delta signals the scores have converged.' },
        ],
      },
    ],
    errorFamilies: ['KeyError', 'FileNotFoundError', 'ZeroDivisionError'],
    attributionNote: 'Original curriculum content authored for PyLens Studio.',
  },
];

export const RESERVED_CHAPTERS: Array<{ chapterId: number; slug: string; title: string; plannedLens: string; status: 'reserved' }> = [];

export function getChapter(chapterId: number): ChapterData {
  return CHAPTERS.find((c) => c.chapterId === chapterId) ?? CHAPTERS[0];
}
