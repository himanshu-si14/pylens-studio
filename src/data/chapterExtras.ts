import type { ChapterExtras } from '../types/schema';

/**
 * Original 12-chapter guided learning supplements authored for PyLens Studio.
 * Uses fresh real-world engineering themes (solar microgrids, harbor sensors,
 * courier billing, indie bookshops, maker labs) and synthetic `/data` files.
 */
export const CHAPTER_EXTRAS: Record<number, ChapterExtras> = {
  1: {
    readMinutes: 12,
    storyHook:
      'Think of a computer as a fast, literal crewmate monitoring a solar ridge. It never gets tired of scanning ten thousand readings, yet it cannot guess what you meant — one unclear word stops everything until you phrase it in Python.',
    objectives: [
      'Distinguish CPU execution, volatile RAM, persistent disk storage, I/O, and network links.',
      'Tell Python’s 35 reserved keywords apart from variable names you invent.',
      'Classify mistakes into Syntax, Logic, or Semantic errors before changing code.',
      'Follow the Read → Run → Reason → Restore habit instead of random edits.',
    ],
    specialWidget: 'keywords-35',
    deepSections: [
      {
        id: 'ch1-d1',
        heading: 'Talking Precisely to the Interpreter',
        paragraphs: [
          'Every script runs top to bottom inside CPython 3.14 compiled to WebAssembly right in your browser. Forget parentheses on `print` or type bare hyphenated text like `stand-by`, and Python stops immediately so you can fix the exact line.',
        ],
        codeSnippet: {
          title: 'First status check script',
          code: `print("Ridge telemetry console online.")\nprint("All four sensors reporting nominal.")\nprint("Startup complete.")`,
          autoLens: 'A',
          blockType: 'script',
        },
      },
      {
        id: 'ch1-d2',
        heading: 'Six Core Building Blocks in Action',
        paragraphs: [
          'Almost every software tool combines six building blocks: Input, Output, Sequence, Conditionals, Loops, and Reuse. Run the dispatch log preview below to see all six find the busiest alert keyword.',
        ],
        codeSnippet: {
          title: 'Preview — busiest word in a quick alert note',
          code: `note = """solar peak on east ridge and solar bank charged\nwind steady near east ridge and solar relay green"""\ncounts = dict()\nfor word in note.split():\n    counts[word] = counts.get(word, 0) + 1\n\ntop_word, top_n = None, None\nfor word, n in counts.items():\n    if top_n is None or n > top_n:\n        top_word, top_n = word, n\n\nprint(top_word, top_n)`,
          autoLens: 'B',
          blockType: 'script',
        },
        predictGate: {
          id: 'pg-ch1-alert',
          chapterId: 1,
          prompt: 'Which word appears most often in that two-line alert note?',
          code: `note = "solar peak on east ridge and solar bank charged wind steady near east ridge and solar relay green"\nprint(note.count("solar"))`,
          expectedOutput: 'solar',
          explanation: '`"solar"` appears 3 times, beating `"east"` (2), `"ridge"` (2), and `"and"` (2).',
          options: ['ridge', 'solar', 'wind', 'east'],
        },
      },
    ],
    pitfalls: [
      {
        id: 'ch1-p1',
        title: 'Calling `print` without parentheses',
        wrongCode: `print 'Battery bank online'`,
        rightCode: `print('Battery bank online')`,
        whyWrong: 'In Python 3, `print` is a function call and requires parentheses around its arguments.',
        lens: 'A',
      },
      {
        id: 'ch1-p2',
        title: 'Unquoted hyphenated words (`stand-by`)',
        wrongCode: `stand-by`,
        rightCode: `print("stand-by")`,
        whyWrong: 'Without quotes, Python reads `-` as subtraction between two undefined variables `stand` and `by`, raising `NameError`.',
        lens: 'A',
      },
    ],
    debugTips: [
      {
        title: 'Syntax vs. Logic vs. Semantic Bugs',
        detail: 'Syntax breaks grammar so code never starts. Logic performs valid steps in the wrong order (e.g., logging a total before adding the last item). Semantic computes the wrong meaning cleanly (e.g., adding tax instead of multiplying).',
      },
      {
        title: 'Trust Checkpoints Over Random Tweaks',
        detail: 'Whenever an edit introduces new errors, click the last green dot on the Retreat Rail below the editor to restore cleanly.',
      },
    ],
    footnotes: [
      { num: 1, text: 'Networks behave like slow, sometimes unreachable secondary storage — cache results whenever you repeat reads.' },
      { num: 2, text: 'PyLens Studio runs CPython 3.14 locally in WebAssembly so code executes privately on your device.' },
    ],
    keyTakeaways: [
      'Computers follow instructions literally; precise code removes ambiguity.',
      'Python reserves 35 keywords strictly for grammar — never reuse them as variable names.',
      'Sequence, branching, loops, and functions combine to build any program.',
      'Read, run, reason, and restore instead of random trial-and-error edits.',
    ],
  },

  2: {
    readMinutes: 13,
    storyHook:
      'A weather buoy transmits `"28"` as text over radio. Until you convert it with `int()` or `float()`, Python thinks `"28" + "4"` equals `"284"` instead of `32`! Knowing types and precedence prevents subtle math bugs before they reach dashboards.',
    objectives: [
      'Inspect runtime types (`int`, `float`, `str`) with `type()`.',
      'Apply operator precedence, true division (`/`), floor division (`//`), and remainder (`%`).',
      'Pick clear variable names that teammates understand at a glance.',
      'Write concise comments explaining *why* and state physical units.',
    ],
    specialWidget: 'mnemonic-toggle',
    deepSections: [
      {
        id: 'ch2-d1',
        heading: 'Division, Modulus, and Precedence Rules',
        paragraphs: [
          'True division `/` always produces a `float` (`45 / 60 == 0.75`), while floor division `//` drops decimals (`45 // 60 == 0`). Modulus `%` returns the remainder — handy for wrapping clock hours or grabbing the last digits of an ID (`4829 % 100 == 29`).',
        ],
        codeSnippet: {
          title: 'Division, remainder & precedence checks',
          code: `mins = 45\nprint("hours (float):", mins / 60)\nprint("hours (floor):", mins // 60)\nprint("17 // 5 =", 17 // 5, "| 17 % 5 =", 17 % 5)\nprint("last 2 digits:", 4829 % 100)\nprint("3*(4-1) =", 3 * (4 - 1))\nprint("2**3+1 =", 2 ** 3 + 1)\nprint("10-4-2 =", 10 - 4 - 2)`,
          autoLens: 'A',
          blockType: 'script',
        },
        predictGate: {
          id: 'pg-ch2-sub',
          chapterId: 2,
          prompt: 'With left-to-right associativity, what does `10 - 4 - 2` print?',
          code: `print(10 - 4 - 2)`,
          expectedOutput: '4',
          explanation: '`(10 - 4) - 2 = 6 - 2 = 4`, not `10 - (4 - 2) = 8`.',
          options: ['4', '8', '2', '6'],
        },
      },
      {
        id: 'ch2-d2',
        heading: 'Text Operators vs. Numeric Math',
        paragraphs: [
          'Using `+` on strings concatenates them (`"28" + "4" == "284"`), while `*` repeats text (`"OK " * 3`). Convert text inputs explicitly before doing arithmetic.',
        ],
        codeSnippet: {
          title: 'Casting text readings to numbers',
          code: `print("'28' + '4' =", '28' + '4')\nprint("28 + 4 =", 28 + 4)\nprint("'OK ' * 3 =", 'OK ' * 3)\nraw_temp = "21.5"\ntemp = float(raw_temp)\nprint("temp:", temp, type(temp))`,
          autoLens: 'A',
          blockType: 'script',
        },
      },
    ],
    pitfalls: [
      {
        id: 'ch2-p1',
        title: 'Missing parentheses in denominator (`1.0 / 2.0 * rate`)',
        wrongCode: `rate = 4.0\nprint(1.0 / 2.0 * rate)  # meant 1 / (2*rate)!`,
        rightCode: `rate = 4.0\nprint(1.0 / (2.0 * rate))`,
        whyWrong: '`/` and `*` share equal precedence and evaluate left-to-right, computing `0.5 * 4 = 2.0` instead of `0.125`.',
        lens: 'A',
      },
      {
        id: 'ch2-p2',
        title: 'Invalid identifier starting with a digit',
        wrongCode: `2nd_sensor = 42`,
        rightCode: `sensor_2 = 42\nprint(sensor_2)`,
        whyWrong: 'Variable names cannot begin with a number, contain spaces or `@`, or match reserved keywords.',
        lens: 'A',
      },
      {
        id: 'ch2-p3',
        title: 'Spelling or case mismatch (`voltage` vs `volatge`)',
        wrongCode: `voltage = 12.6\ncurrent = 3.0\nwatts = volatge * current`,
        rightCode: `voltage = 12.6\ncurrent = 3.0\nwatts = voltage * current\nprint(round(watts, 1))`,
        whyWrong: 'Python identifiers are exact and case-sensitive (`Node` != `node`).',
        lens: 'A',
      },
    ],
    debugTips: [
      {
        title: 'Scan `NameError` Letters One-by-One',
        detail: 'Check swapped vowels and capitalization immediately above the failing line.',
      },
      {
        title: 'Inspect `type()` When Math Looks Weird',
        detail: 'Values arriving from forms or files are strings until cast with `int()` or `float()`.',
      },
    ],
    footnotes: [
      { num: 1, text: 'Underscores inside numeric literals (`2_500_000`) improve readability without creating multiple arguments.' },
    ],
    keyTakeaways: [
      'Quotes turn digits into strings; always cast before arithmetic.',
      'Parenthesize denominators when dividing by a product.',
      'Readable names (`hours`, `rate`, `payout`) catch bugs far faster than cryptic tags.',
      'Write comments explaining units and intent, not obvious syntax.',
    ],
  },

  3: {
    readMinutes: 13,
    storyHook:
      'Battery telemetry occasionally reports `"offline"` instead of a voltage number. Wrapping conversions inside `try / except` acts like a circuit breaker — catching bad payloads cleanly without knocking down the entire monitoring script.',
    objectives: [
      'Write comparisons with all 8 operators (avoiding invalid `=<` and `=>`).',
      'Order `if / elif / else` branches so out-of-range checks run first.',
      'Catch parse failures gracefully using `try / except ValueError`.',
      'Guard division using left-to-right short-circuit evaluation.',
    ],
    specialWidget: 'comparison-ops',
    deepSections: [
      {
        id: 'ch3-d1',
        heading: 'Circuit-Breaker Input Parsing (`try / except`)',
        paragraphs: [
          'Process mixed readings cleanly by converting inside `try:` and reporting an actionable warning inside `except ValueError:`.',
        ],
        codeSnippet: {
          title: 'Safe Celsius-to-Kelvin batch converter',
          code: `for raw in ["22.5", "offline", "0.0"]:\n    try:\n        c = float(raw)\n        print(raw, "C ->", round(c + 273.15, 2), "K")\n    except ValueError:\n        print(raw, "-> skipped invalid reading")`,
          autoLens: 'A',
          blockType: 'script',
        },
      },
      {
        id: 'ch3-d2',
        heading: 'Ordered Delivery Rating Bands',
        paragraphs: [
          'Validate domain bounds (`score < 0.0 or score > 1.0`) first so an impossible input like `1.4` cannot accidentally match `>= 0.9`.',
        ],
        codeSnippet: {
          title: 'Bounded rating classifier',
          code: `for raw in ["0.95", "bad", "1.4", "0.82", "0.5"]:\n    try:\n        s = float(raw)\n    except ValueError:\n        print(raw, "-> Invalid")\n        continue\n    if s < 0.0 or s > 1.0:\n        print(raw, "-> Out of range")\n    elif s >= 0.9:\n        print(raw, "-> Gold")\n    elif s >= 0.8:\n        print(raw, "-> Silver")\n    elif s >= 0.7:\n        print(raw, "-> Bronze")\n    else:\n        print(raw, "-> Review")`,
          autoLens: 'B',
          blockType: 'script',
        },
      },
    ],
    pitfalls: [
      {
        id: 'ch3-p1',
        title: 'Guard placed AFTER division',
        wrongCode: `watts = 480\nvolts = 0\nprint(watts > 0 and (watts / volts) > 5 and volts != 0)`,
        rightCode: `watts = 480\nvolts = 0\nprint(watts > 0 and volts != 0 and (watts / volts) > 5)`,
        whyWrong: 'Python runs `and` left-to-right, so `(watts / volts)` executes before `volts != 0` and crashes.',
        lens: 'A',
      },
      {
        id: 'ch3-p2',
        title: 'Stray leading space (`IndentationError`)',
        wrongCode: `a = 5\n b = 6\nprint(a, b)`,
        rightCode: `a = 5\nb = 6\nprint(a, b)`,
        whyWrong: 'Indentation defines block structure in Python — an unexpected space triggers `IndentationError`.',
        lens: 'A',
      },
    ],
    debugTips: [
      {
        title: 'Stick to 4 Spaces Per Level',
        detail: 'Mixing tabs and spaces breaks block alignment silently across editors.',
      },
      {
        title: 'Check the Line Directly Above a SyntaxError',
        detail: 'Missing colons `:` or closing parentheses `)` often surface one line below the real typo.',
      },
    ],
    footnotes: [
      { num: 1, text: 'Use `==` for equality and reserve `is` / `is not` for `None` or object-identity checks.' },
    ],
    keyTakeaways: [
      'Only the first matching branch in an `if / elif / else` chain runs.',
      'Validate input ranges before checking ordered thresholds.',
      '`try / except` turns fatal parse crashes into recoverable paths.',
      'Short-circuit guards only protect expressions standing to their right.',
    ],
  },

  4: {
    readMinutes: 12,
    storyHook:
      'Think of `def` as stamping a reusable blueprint before powering up a factory line: defining `def estimate_kwh():` stores the function object in memory, and only calling `estimate_kwh(6, 5.5)` pushes a frame onto the stack.',
    objectives: [
      'Combine built-ins (`max`, `min`, `len`, `int`) with `math` and seeded `random`.',
      'Explain why `def` registers a function without immediately executing its body.',
      'Trace caller arguments binding to local parameters in Lens C.',
      'Separate fruitful `return` functions from void `None` functions.',
    ],
    deepSections: [
      {
        id: 'ch4-d1',
        heading: 'Built-ins, Truncation & Standard Modules',
        paragraphs: [
          '`int()` truncates toward zero (`int(3.99) == 3`, `int(-2.7) == -2`). Standard modules like `math` and `random` extend Python cleanly — remember trig functions take radians, not degrees!',
        ],
        codeSnippet: {
          title: 'math, truncation & seeded random',
          code: `import math, random\n\nprint("trunc:", int(3.99), int(-2.7))\nprint("sin(30 deg):", round(math.sin(math.radians(30)), 4))\nprint("diag:", round(math.hypot(3, 4), 2))\nrandom.seed(7)\nprint("sample:", random.randint(10, 20), random.choice(["east", "west", "north"]))`,
          autoLens: 'A',
          blockType: 'script',
        },
        predictGate: {
          id: 'pg-ch4-int',
          chapterId: 4,
          prompt: 'What does `int(-2.7)` evaluate to?',
          code: `print(int(-2.7))`,
          expectedOutput: '-2',
          explanation: '`int()` chops off the decimal fraction toward zero, yielding `-2`.',
          options: ['-3', '-2', '-2.0', 'ValueError'],
        },
      },
      {
        id: 'ch4-d2',
        heading: 'Keeping Functions Small and Focused',
        paragraphs: [
          'Good functions stay short, compute one clear answer, return it cleanly, and avoid repeating arithmetic across files.',
        ],
        codeSnippet: {
          title: 'Composable solar array helpers',
          code: `def watt_hours(panels, sun_hours, rating=320):\n    return panels * sun_hours * rating\n\ndef to_kwh(wh):\n    return round(wh / 1000, 2)\n\nprint("east:", to_kwh(watt_hours(6, 5.5)), "kWh")\nprint("west:", to_kwh(watt_hours(4, 4.0)), "kWh")`,
          autoLens: 'C',
          blockType: 'script',
        },
      },
    ],
    pitfalls: [
      {
        id: 'ch4-p1',
        title: 'Printing instead of returning a computed number',
        wrongCode: `def add_bonus(a, b):\n    print(a + b)\n\ntotal = add_bonus(10, 5)\nprint("doubled:", total * 2)`,
        rightCode: `def add_bonus(a, b):\n    return a + b\n\ntotal = add_bonus(10, 5)\nprint("doubled:", total * 2)`,
        whyWrong: 'Without `return`, `total` becomes `None`, crashing `total * 2` with `TypeError`.',
        lens: 'C',
      },
      {
        id: 'ch4-p2',
        title: 'Passing degrees directly to `math.sin()`',
        wrongCode: `import math\nprint(round(math.sin(30), 4))`,
        rightCode: `import math\nprint(round(math.sin(math.radians(30)), 4))`,
        whyWrong: '`math.sin()` expects radians (`math.sin(30)` gives `-0.988`, not `0.5`).',
        lens: 'A',
      },
    ],
    debugTips: [
      {
        title: 'Confirm Your Edits Actually Executed',
        detail: 'If a change seems ignored, add a quick `print("check")` near line 1 to verify which script is running.',
      },
    ],
    footnotes: [
      { num: 1, text: 'Arguments are evaluated in the caller frame before binding to the callee’s local parameters.' },
    ],
    keyTakeaways: [
      '`def` registers a function object; calling it creates a fresh call frame.',
      '`int()` truncates toward zero; trig functions expect radians.',
      'Return values with `return` whenever callers need to reuse the result.',
    ],
  },

  5: {
    readMinutes: 12,
    storyHook:
      'Every automated retry loop needs an exit rule. Without a changing counter or `break` condition, a computer repeats the same check forever — just like a thermostat stuck waiting for a sensor that never updates.',
    objectives: [
      'Initialize counters and accumulators before entering a loop.',
      'Use `break` to stop early and `continue` to skip comment or noise entries.',
      'Find true extrema across arbitrary numbers using a `None` sentinel.',
      'Isolate loop bugs in O(log N) checks using midpoint inspection.',
    ],
    deepSections: [
      {
        id: 'ch5-d1',
        heading: 'Skipping Noise & Exiting Cleanly',
        paragraphs: [
          'Combine `continue` to bypass comment markers (`#`) with `break` to exit on a stop signal (`"END"`).',
        ],
        codeSnippet: {
          title: 'Filtered command stream',
          code: `events = ["boot ok", "# ignore diagnostic", "array online", "END", "unreachable"]\nfor ev in events:\n    if ev.startswith("#"):\n        continue\n    if ev == "END":\n        break\n    print("LOG:", ev)\nprint("Stream closed.")`,
          autoLens: 'B',
          blockType: 'script',
        },
      },
      {
        id: 'ch5-d2',
        heading: 'Four Core Accumulators',
        paragraphs: [
          'Track count, sum, peak, and lowest across `[18, 24, 15, 31, 19, 27]` while viewing every column in Lens B.',
        ],
        codeSnippet: {
          title: 'Count, sum, max, and None-sentinel min',
          code: `readings = [18, 24, 15, 31, 19, 27]\ncount, total = 0, 0\npeak, low = None, None\nfor v in readings:\n    count += 1\n    total += v\n    if peak is None or v > peak: peak = v\n    if low is None or v < low: low = v\nprint("n:", count, "sum:", total, "max:", peak, "min:", low)`,
          autoLens: 'B',
          blockType: 'script',
        },
      },
    ],
    pitfalls: [
      {
        id: 'ch5-p1',
        title: 'Incrementing a counter before initializing it',
        wrongCode: `hits = hits + 1\nprint(hits)`,
        rightCode: `hits = 0\nhits = hits + 1\nprint(hits)`,
        whyWrong: 'Python evaluates `hits + 1` before binding the left-hand side, raising `NameError`.',
        lens: 'A',
      },
      {
        id: 'ch5-p2',
        title: 'Initializing `low = 0` for positive readings',
        wrongCode: `low = 0\nfor v in [18, 24, 15, 31]:\n    if v < low:\n        low = v\nprint("low:", low)`,
        rightCode: `low = None\nfor v in [18, 24, 15, 31]:\n    if low is None or v < low:\n        low = v\nprint("low:", low)`,
        whyWrong: 'None of the readings falls below `0`, so the loop falsely reports `0`.',
        lens: 'B',
      },
    ],
    debugTips: [
      {
        title: 'Midpoint (Bisection) Debugging',
        detail: 'In long loops or scripts, inspect state near the middle first. Halving the search window isolates faults in roughly 6–7 checks even across 100 lines.',
      },
    ],
    footnotes: [
      { num: 1, text: 'Avoid naming variables `sum`, `min`, or `max` so built-in helpers stay usable.' },
    ],
    keyTakeaways: [
      'Initialize counters/totals to `0` and min/max sentinels to `None`.',
      'Use `continue` to skip a pass and `break` to exit early.',
      'Lens B reveals loop trajectories across all iterations at once.',
    ],
  },

  6: {
    readMinutes: 12,
    storyHook:
      'Think of a string as a sealed label strip printed once. You can inspect any slot or slice out a window, but rewriting a single character in place fails — you print a new strip instead.',
    objectives: [
      'Index strings safely with zero-based and negative offsets.',
      'Compute half-open slices including empty slices like `s[3:3]`.',
      'Normalize case before comparing strings (ASCII uppercase sorts first).',
      'Extract substrings with `.find()` and format summaries cleanly with f-strings.',
    ],
    deepSections: [
      {
        id: 'ch6-d1',
        heading: 'Extracting Host Names & Case Ordering',
        paragraphs: [
          'Raw ASCII places `"A".."Z"` ahead of `"a".."z"`, so `"North" < "alpha"` evaluates to `True`. Always `.lower()` text before sorting user labels alphabetically.',
        ],
        codeSnippet: {
          title: 'Log line host slicing & comparisons',
          code: `entry = "Reading ridge-a@gridops.example Mon May 12"\nat_pos = entry.find("@")\nsp_pos = entry.find(" ", at_pos)\nhost = entry[at_pos + 1 : sp_pos]\nprint("host:", host)\nprint("'North' < 'alpha':", "North" < "alpha")\nprint("empty slice:", repr(host[3:3]))`,
          autoLens: 'C',
          blockType: 'script',
        },
        predictGate: {
          id: 'pg-ch6-ascii',
          chapterId: 6,
          prompt: 'What does `"Solar" < "battery"` evaluate to in Python?',
          code: `print("Solar" < "battery")`,
          expectedOutput: 'True',
          explanation: 'Uppercase `"S"` (ASCII 83) precedes lowercase `"b"` (ASCII 98).',
          options: ['True', 'False', 'TypeError', 'None'],
        },
      },
      {
        id: 'ch6-d2',
        heading: 'Clean Summaries with f-strings',
        paragraphs: [
          'f-strings embed values directly inside `{...}`, keeping formatting readable and type-safe.',
        ],
        codeSnippet: {
          title: 'Telemetry status f-string',
          code: `station = "Mesa-4"\nkw = 18.6\nprint(f"Station {station} delivering {kw:.1f} kW right now.")`,
          autoLens: 'A',
          blockType: 'script',
        },
      },
    ],
    pitfalls: [
      {
        id: 'ch6-p1',
        title: 'Mutating a string character directly',
        wrongCode: `code = "grid-A"\ncode[0] = "G"`,
        rightCode: `code = "grid-A"\nfixed = "G" + code[1:]\nprint(fixed)`,
        whyWrong: 'Strings are immutable — build a fresh string via slicing and concatenation.',
        lens: 'C',
      },
      {
        id: 'ch6-p2',
        title: 'Checking `line[0]` without guarding empty lines',
        wrongCode: `for line in ["ok", "", "# skip"]:\n    if line[0] == "#":\n        continue\n    print(line)`,
        rightCode: `for line in ["ok", "", "# skip"]:\n    if line.startswith("#"):\n        continue\n    print(line)`,
        whyWrong: 'Indexing `""[0]` throws `IndexError`. `.startswith("#")` handles empty strings safely.',
        lens: 'B',
      },
    ],
    debugTips: [
      {
        title: 'Watch Boundary Indices',
        detail: 'A 6-character string uses indices `0..5`. Accessing index `6` (`s[len(s)]`) throws `IndexError`.',
      },
    ],
    footnotes: [
      { num: 1, text: 'Slicing tolerates out-of-range end positions safely without crashing.' },
    ],
    keyTakeaways: [
      'Slices `[start:end]` include `start` and stop before `end`.',
      'String methods always return new strings rather than editing in place.',
      'Prefer `.startswith()` over `line[0] == ...` on real text lines.',
    ],
  },

  7: {
    readMinutes: 13,
    storyHook:
      'Opening a log file does not pour the entire archive onto your desk — Python places a cursor at byte zero so you can inspect one line at a time in constant memory.',
    objectives: [
      'Explain why `open()` returns a stream handle instead of file text.',
      'Account for invisible `\\n` characters and strip them with `.rstrip()`.',
      'Protect file opens with `with open(...)` and `try / except FileNotFoundError`.',
      'Know that write mode `"w"` overwrites existing file contents immediately.',
    ],
    deepSections: [
      {
        id: 'ch7-d1',
        heading: 'Streaming `sensor_log.txt` Cleanly',
        paragraphs: [
          'The mounted `/data/sensor_log.txt` contains 12 solar, wind, hydro, and storage telemetry events. Filter matching stations without loading the entire file into memory at once.',
        ],
        codeSnippet: {
          title: 'Safe filter on sensor_log.txt',
          code: `fname = "sensor_log.txt"\ntry:\n    fhand = open(fname)\nexcept FileNotFoundError:\n    print("Cannot open:", fname)\n    raise SystemExit(0)\n\nhits = 0\nfor line in fhand:\n    line = line.rstrip()\n    if "@desert.example" in line and line.startswith("Station:"):\n        print(line)\n        hits += 1\nfhand.close()\nprint("Desert stations logged:", hits)`,
          autoLens: 'C',
          blockType: 'script',
        },
        predictGate: {
          id: 'pg-ch7-newline',
          chapterId: 7,
          prompt: 'How many characters are in `"A\\nB"`?',
          code: `print(len("A\\nB"))`,
          expectedOutput: '3',
          explanation: '`\\n` is a single newline character, so `"A"`, `"\\n"`, and `"B"` give length `3`.',
          options: ['2', '3', '4', '5'],
        },
      },
      {
        id: 'ch7-d2',
        heading: 'Writing Summary Files Safely',
        paragraphs: [
          'Opening with `"w"` replaces any prior content, and `.write()` returns the exact character count written.',
        ],
        codeSnippet: {
          title: 'Write & verify report line count',
          code: `with open("summary_out.txt", "w") as out:\n    n = out.write("All stations healthy.\\n")\nprint("chars written:", n)\nwith open("summary_out.txt") as inp:\n    print("read back:", repr(inp.read()))`,
          autoLens: 'C',
          blockType: 'script',
        },
      },
    ],
    pitfalls: [
      {
        id: 'ch7-p1',
        title: 'Calling `.read()` twice on the same handle',
        wrongCode: `fh = open("field_poem.txt")\nprint("first:", len(fh.read()))\nprint("second:", len(fh.read()))`,
        rightCode: `fh = open("field_poem.txt")\ntext = fh.read()\nprint("first:", len(text))\nprint("second:", len(text))`,
        whyWrong: 'The first `.read()` reaches EOF; subsequent calls return empty string `""`.',
        lens: 'C',
      },
      {
        id: 'ch7-p2',
        title: 'Printing unstripped lines (double blank lines)',
        wrongCode: `with open("field_poem.txt") as fh:\n    for line in fh:\n        print(line)`,
        rightCode: `with open("field_poem.txt") as fh:\n    for line in fh:\n        print(line.rstrip())`,
        whyWrong: 'Each file line already ends with `\\n`, and `print()` adds another newline.',
        lens: 'C',
      },
    ],
    debugTips: [
      {
        title: 'Reveal Invisible Whitespace with `repr()`',
        detail: 'Tabs and newlines hide in ordinary `print()` output. Inspect exact escape characters with `repr()`.',
        exampleCode: `raw = "id\\t42\\n"\nprint(repr(raw))`,
      },
    ],
    footnotes: [
      { num: 1, text: 'Files in PyLens Studio stay sandboxed inside the browser’s virtual `/data` directory.' },
    ],
    keyTakeaways: [
      'Iterate over file handles directly to stay in O(1) memory.',
      'Strip trailing `\\n` with `.rstrip()` and inspect spacing with `repr()`.',
      'Wrap file opens in `with` + `try / except FileNotFoundError`.',
    ],
  },

  8: {
    readMinutes: 14,
    storyHook:
      'Two variables pointing at the same Python list behave like two badges opening the same storage locker — moving an item through badge `b` changes what badge `a` finds inside.',
    objectives: [
      'Distinguish mutating list methods (`append`, `sort`, `pop`) from new-list slices.',
      'Explain identity (`is`) vs. value equality (`==`).',
      'Spot why rebinding `t = t[1:]` inside a function leaves callers unchanged.',
      'Guard `split()` results against empty lines.',
    ],
    deepSections: [
      {
        id: 'ch8-d1',
        heading: 'Splitting, Joining, and Nested Lists',
        paragraphs: [
          'Remember a nested inner list counts as a single element in `len()`. Combine `.split()` and `"-".join(...)` to transform log tags cleanly.',
        ],
        codeSnippet: {
          title: 'split(), join(), and nested length',
          code: `record = ["north", 12, ["solar", "wind"], [1, 2]]\nprint("len(record):", len(record))\nphrase = "grid relay online"\ntokens = phrase.split()\nprint("tokens:", tokens)\nprint("slug:", "-".join(tokens))`,
          autoLens: 'C',
          blockType: 'script',
        },
      },
      {
        id: 'ch8-d2',
        heading: 'Mutation vs. Local Rebinding Inside Functions',
        paragraphs: [
          '`drop_first(items)` mutates the shared list via `del items[0]`, whereas `bad_drop(items)` only rebinds the local variable `items`. Prefer pure helpers like `rest(items)` that return `items[1:]`.',
        ],
        codeSnippet: {
          title: 'drop_first vs. bad_drop vs. rest',
          code: `def drop_first(t):\n    del t[0]\n\ndef bad_drop(t):\n    t = t[1:]  # rebinds local only\n\ndef rest(t):\n    return t[1:]\n\nnodes = ["a", "b", "c"]\nbad_drop(nodes)\nprint("after bad_drop:", nodes)\ndrop_first(nodes)\nprint("after drop_first:", nodes)\nprint("rest copy:", rest(nodes), "| orig:", nodes)`,
          autoLens: 'C',
          blockType: 'script',
        },
      },
    ],
    pitfalls: [
      {
        id: 'ch8-p1',
        title: 'Assigning the return value of `.append()`',
        wrongCode: `items = [1, 2]\nitems = items.append(3)\nprint(items)`,
        rightCode: `items = [1, 2]\nitems.append(3)\nprint(items)`,
        whyWrong: '`.append()` mutates in place and returns `None`, wiping out `items`.',
        lens: 'C',
      },
      {
        id: 'ch8-p2',
        title: 'Indexing `parts[0]` on blank lines',
        wrongCode: `for line in ["Reading a@b Mon", "", "Topic: ok"]:\n    parts = line.split()\n    if parts[0] != "Reading":\n        continue\n    print(parts[1])`,
        rightCode: `for line in ["Reading a@b Mon", "", "Topic: ok"]:\n    parts = line.split()\n    if len(parts) < 2 or parts[0] != "Reading":\n        continue\n    print(parts[1])`,
        whyWrong: 'Blank lines split to `[]`. Check `len(parts) < 2` before indexing.',
        lens: 'B',
      },
    ],
    debugTips: [
      {
        title: 'Always Compare Values with `==`',
        detail: 'Use `is` only for `None` or checking whether two names reference the exact same heap object.',
      },
    ],
    footnotes: [
      { num: 1, text: 'Use `sorted(items)` whenever you need to preserve the original list order.' },
    ],
    keyTakeaways: [
      'Assigning `b = a` aliases the same mutable list.',
      'In-place mutators return `None` — never write `t = t.sort()` or `t = t.append(x)`.',
      'Guard `len(parts)` before indexing results from `.split()`.',
    ],
  },

  9: {
    readMinutes: 13,
    storyHook:
      'Counting station errors by declaring a dozen separate variables stops scaling fast. A dictionary builds buckets automatically on demand using one fast hash lookup per event.',
    objectives: [
      'Store and look up unique keys in O(1) hash tables.',
      'Distinguish `key in d` from `val in d.values()`.',
      'Clean punctuation reliably using `str.maketrans()` before counting prose.',
      'Debug large datasets by scaling inputs down and adding sanity checks.',
    ],
    deepSections: [
      {
        id: 'ch9-d1',
        heading: 'Fast Lookups & Character Counting',
        paragraphs: [
          'Remember `in` searches dictionary *keys* only. Use `.get(k, 0) + 1` to tally frequencies cleanly without `KeyError` crashes.',
        ],
        codeSnippet: {
          title: 'Key membership & letter histogram',
          code: `codes = {"S": "solar", "W": "wind", "H": "hydro"}\nprint("'S' in codes:", "S" in codes)\nprint("'solar' in codes:", "solar" in codes)\nprint("'solar' in codes.values():", "solar" in codes.values())\n\nlabel = "telemetry"\nhist = {}\nfor ch in label:\n    hist[ch] = hist.get(ch, 0) + 1\nprint("hist:", hist)`,
          autoLens: 'B',
          blockType: 'script',
        },
        predictGate: {
          id: 'pg-ch9-in',
          chapterId: 9,
          prompt: 'With `codes = {"S": "solar", "W": "wind"}`, what does `"solar" in codes` return?',
          code: `codes = {"S": "solar", "W": "wind"}\nprint("solar" in codes)`,
          expectedOutput: 'False',
          explanation: '`in` tests keys only; use `"solar" in codes.values()` to check values.',
          options: ['True', 'False', 'KeyError', 'None'],
        },
      },
      {
        id: 'ch9-d2',
        heading: 'Cleaning Punctuation on `harbor_notes.txt`',
        paragraphs: [
          'Strip punctuation with `str.maketrans("", "", string.punctuation)` and `.lower()` so `"wall,"` and `"wall"` merge into a single counter.',
        ],
        codeSnippet: {
          title: 'Normalized word counts on harbor_notes.txt',
          code: `import string\n\ncounts = {}\ntrans = str.maketrans("", "", string.punctuation)\nwith open("harbor_notes.txt") as fh:\n    for line in fh:\n        for w in line.translate(trans).lower().split():\n            counts[w] = counts.get(w, 0) + 1\n\nfor key in ["steady", "clear", "harbor", "wall"]:\n    print(key, "->", counts.get(key, 0))\nprint("unique:", len(counts))`,
          autoLens: 'B',
          blockType: 'script',
        },
      },
    ],
    pitfalls: [
      {
        id: 'ch9-p1',
        title: 'Bracket lookup on a missing key',
        wrongCode: `totals = {"solar": 5}\nprint(totals["wind"])`,
        rightCode: `totals = {"solar": 5}\nprint(totals.get("wind", 0))`,
        whyWrong: 'Accessing a missing key with `[]` raises `KeyError`. Use `.get()` for defaults.',
        lens: 'A',
      },
      {
        id: 'ch9-p2',
        title: 'Testing values with `in d` instead of `in d.values()`',
        wrongCode: `d = {"S": "solar"}\nif "solar" in d:\n    print("found")`,
        rightCode: `d = {"S": "solar"}\nif "solar" in d.values():\n    print("found")`,
        whyWrong: '`in` hashes keys only, so value checks silently return `False`.',
        lens: 'A',
      },
    ],
    debugTips: [
      {
        title: 'Four Checks for Larger Datasets',
        detail: '1) Test on 5–10 lines before full files. 2) Check `len()` and `type()`. 3) Add sanity assertions (counts >= 0). 4) Print sorted slices rather than dumping everything.',
      },
    ],
    footnotes: [
      { num: 1, text: 'Dictionary keys must be hashable immutable types like `str`, `int`, or `tuple`.' },
    ],
    keyTakeaways: [
      'Hash lookups stay O(1) as key counts grow.',
      'Use `counts[k] = counts.get(k, 0) + 1` for concise histograms.',
      'Strip punctuation and lowercase text before counting words.',
    ],
  },

  10: {
    readMinutes: 12,
    storyHook:
      'Think of a tuple as a tamper-evident envelope for fixed records like `(lat, lon)` or `(count, word)`. Because it cannot change in place, Python trusts it as a dictionary key and lets you unpack fields in one line.',
    objectives: [
      'Create singleton tuples with a trailing comma: `("east",)`.',
      'Predict left-to-right tuple comparison order.',
      'Sort frequency maps using Decorate–Sort–Undecorate (DSU).',
      'Diagnose unpacking and compound data-shape mismatches quickly.',
    ],
    specialWidget: 'sequence-matrix',
    deepSections: [
      {
        id: 'ch10-d1',
        heading: 'DSU Word-Length Ranking & Tuple Swaps',
        paragraphs: [
          'Pair each word with its length `(len(w), w)`, sort descending, and unpack. Tuple assignment also swaps variables cleanly (`a, b = b, a`) without a temporary variable.',
        ],
        codeSnippet: {
          title: 'DSU sort, swap & email split',
          code: `words = "clear harbor beacon lights steady water".split()\nranked = sorted(((len(w), w) for w in words), reverse=True)\nprint("longest first:", [w for _, w in ranked])\n\na, b = 10, 25\na, b = b, a\nuser, host = "ridge@gridops.example".split("@")\nprint("swapped:", a, b, "|", user, "@", host)`,
          autoLens: 'C',
          blockType: 'script',
        },
        predictGate: {
          id: 'pg-ch10-singleton',
          chapterId: 10,
          prompt: 'What does `type(("north"))` print without a trailing comma?',
          code: `print(type(("north")))`,
          expectedOutput: 'str',
          explanation: 'Parentheses alone only group an expression; a comma creates a tuple.',
          options: ['tuple', 'str', 'list', 'SyntaxError'],
        },
      },
      {
        id: 'ch10-d2',
        heading: 'Hour Distribution on `sensor_log.txt`',
        paragraphs: [
          'Group timestamps by hour and print them sorted cleanly with tuple unpacking over `.items()`.',
        ],
        codeSnippet: {
          title: 'Hourly readings histogram',
          code: `hours = {}\nwith open("sensor_log.txt") as fh:\n    for line in fh:\n        parts = line.split()\n        if len(parts) >= 6 and parts[0] == "Reading":\n            hh = parts[5].split(":")[0]\n            hours[hh] = hours.get(hh, 0) + 1\n\nfor h, c in sorted(hours.items()):\n    print(h, c)\nprint("nums:", [int(x) for x in ["12", "24", "36"]])`,
          autoLens: 'B',
          blockType: 'script',
        },
      },
    ],
    pitfalls: [
      {
        id: 'ch10-p1',
        title: 'Missing trailing comma in 1-element tuple',
        wrongCode: `t = ("north")\nprint(type(t))`,
        rightCode: `t = ("north",)\nprint(type(t))`,
        whyWrong: 'Without a comma, `("north")` evaluates to a plain `str`.',
        lens: 'A',
      },
      {
        id: 'ch10-p2',
        title: 'Mismatched unpacking target count',
        wrongCode: `x, y = 1, 2, 3`,
        rightCode: `x, y, z = 1, 2, 3\nprint(x, y, z)`,
        whyWrong: 'Left-hand targets must match right-hand length or `ValueError` fires.',
        lens: 'A',
      },
    ],
    debugTips: [
      {
        title: 'Check Container Shape Before Sorting',
        detail: 'When working with lists of tuples, print `type(item)` and the first 2 rows to confirm `(value, key)` vs `(key, value)`.',
      },
    ],
    footnotes: [
      { num: 1, text: 'List comprehensions keep simple transforms crisp; prefer explicit loops when logic spans multiple branches.' },
    ],
    keyTakeaways: [
      'A trailing comma creates a singleton tuple.',
      'Tuples compare element-by-element left to right.',
      'Use tuples for fixed records, composite dict keys, and safe function returns.',
    ],
  },

  11: {
    readMinutes: 16,
    storyHook:
      'Saving an author’s name across 1,000 flat spreadsheet rows invites drift the moment one row gets mistyped. Storing `"Maya Lin"` once with `id = 1` and referencing `1` everywhere keeps data crisp and fast.',
    objectives: [
      'Execute CRUD (`INSERT`, `SELECT`, `UPDATE`, `DELETE`) safely with `?` placeholders.',
      'Normalize repeated attributes into linked `Author`, `Shelf`, and `Book` tables.',
      'Model many-to-many memberships with a junction table and composite primary key.',
      'Enable `PRAGMA foreign_keys = ON` so SQLite rejects orphan keys.',
    ],
    deepSections: [
      {
        id: 'ch11-d1',
        heading: 'Parameterized CRUD Lifecycle',
        paragraphs: [
          'Always pass query parameters as a tuple alongside `?` placeholders, and call `conn.commit()` on disk-backed databases so changes persist across restarts.',
        ],
        codeSnippet: {
          title: 'Inventory CRUD demo on Stock table',
          code: `import sqlite3\n\nconn = sqlite3.connect(":memory:")\ncur = conn.cursor()\ncur.execute("CREATE TABLE Stock (item TEXT, qty INTEGER)")\ncur.execute("INSERT INTO Stock (item, qty) VALUES (?, ?)", ("Inverter", 12))\ncur.execute("INSERT INTO Stock (item, qty) VALUES (?, ?)", ("Battery", 8))\nconn.commit()\ncur.execute("UPDATE Stock SET qty = ? WHERE item = ?", (15, "Inverter"))\ncur.execute("DELETE FROM Stock WHERE qty < 10")\nconn.commit()\nprint("Remaining:", cur.execute("SELECT item, qty FROM Stock").fetchall())\ncur.close()`,
          autoLens: 'D',
          blockType: 'script',
        },
        predictGate: {
          id: 'pg-ch11-fk',
          chapterId: 11,
          prompt: 'By default in Python `sqlite3`, what happens when inserting a row referencing a missing parent ID `999`?',
          code: `import sqlite3\nprint("Check PRAGMA status!")`,
          expectedOutput: 'Silently succeeds unless PRAGMA foreign_keys = ON',
          explanation: 'SQLite leaves foreign key enforcement disabled until you enable `PRAGMA foreign_keys = ON`.',
          options: [
            'Raises IntegrityError automatically',
            'Silently succeeds unless PRAGMA foreign_keys = ON',
            'Auto-creates parent 999',
            'Stores NULL instead',
          ],
        },
      },
      {
        id: 'ch11-d2',
        heading: 'Many-to-Many Workshop Roster (`Member` + `Role`)',
        paragraphs: [
          'Never pack IDs into comma-separated strings like `"1,4,7"`. Model many-to-many links cleanly via a junction table referencing both entities.',
        ],
        codeSnippet: {
          title: 'Maker lab M:N roster in Lens D',
          code: `import sqlite3\n\nconn = sqlite3.connect(":memory:")\nconn.execute("PRAGMA foreign_keys = ON")\ncur = conn.cursor()\ncur.executescript("""\nCREATE TABLE Person (id INTEGER PRIMARY KEY, name TEXT UNIQUE);\nCREATE TABLE Club (id INTEGER PRIMARY KEY, title TEXT UNIQUE);\nCREATE TABLE Role (id INTEGER PRIMARY KEY, name TEXT UNIQUE);\nCREATE TABLE Member (\n    person_id INTEGER, club_id INTEGER, role_id INTEGER,\n    PRIMARY KEY (person_id, club_id),\n    FOREIGN KEY (person_id) REFERENCES Person(id),\n    FOREIGN KEY (club_id) REFERENCES Club(id),\n    FOREIGN KEY (role_id) REFERENCES Role(id)\n);\n""")\nfor n in ["Aarav", "Mina"]: cur.execute("INSERT OR IGNORE INTO Person (name) VALUES (?)", (n,))\ncur.execute("INSERT OR IGNORE INTO Club (title) VALUES (?)", ("robotics",))\ncur.execute("INSERT OR IGNORE INTO Role (name) VALUES (?)", ("Lead",))\ncur.execute("INSERT OR IGNORE INTO Role (name) VALUES (?)", ("Member",))\ncur.execute("INSERT INTO Member VALUES (1, 1, 1)")\ncur.execute("INSERT INTO Member VALUES (2, 1, 2)")\nconn.commit()\nprint(cur.execute("SELECT Person.name, Club.title, Role.name FROM Member JOIN Person ON Member.person_id=Person.id JOIN Club ON Member.club_id=Club.id JOIN Role ON Member.role_id=Role.id").fetchall())`,
          autoLens: 'D',
          blockType: 'script',
        },
      },
    ],
    pitfalls: [
      {
        id: 'ch11-p1',
        title: 'Interpolating strings straight into SQL',
        wrongCode: `author = "O'Neill"\nsql = f"SELECT id FROM Author WHERE name = '{author}'"\nprint("UNSAFE:", sql)`,
        rightCode: `import sqlite3\nconn = sqlite3.connect(":memory:")\nconn.execute("CREATE TABLE Author (id INTEGER PRIMARY KEY, name TEXT UNIQUE)")\nconn.execute("INSERT INTO Author (name) VALUES (?)", ("O'Neill",))\nprint("SAFE:", conn.execute("SELECT id, name FROM Author WHERE name = ?", ("O'Neill",)).fetchone())`,
        whyWrong: 'f-strings break on apostrophes and expose SQL injection risks.',
        lens: 'D',
      },
      {
        id: 'ch11-p2',
        title: 'Storing comma-separated IDs inside one column',
        wrongCode: `import sqlite3\nconn = sqlite3.connect(":memory:")\nconn.execute("CREATE TABLE Club (title TEXT, member_ids TEXT)")\nconn.execute("INSERT INTO Club VALUES ('robotics', '1,2,3,4')")\nprint("unnormalized row saved")`,
        rightCode: `import sqlite3\nconn = sqlite3.connect(":memory:")\nconn.execute("CREATE TABLE Member (person_id INTEGER, club_id INTEGER, PRIMARY KEY(person_id, club_id))")\nconn.executemany("INSERT INTO Member VALUES (?, ?)", [(1, 1), (2, 1), (3, 1)])\nconn.commit()\nprint("normalized rows:", conn.execute("SELECT COUNT(*) FROM Member").fetchone()[0])`,
        whyWrong: 'Comma-separated strings cannot be indexed, joined, or checked by foreign keys.',
        lens: 'D',
      },
    ],
    debugTips: [
      {
        title: 'Close Open Editors on "database is locked"',
        detail: 'Uncommitted edits in external SQLite viewers keep write locks open until changes are saved.',
      },
    ],
    footnotes: [
      { num: 1, text: 'SQLite shines whenever you need random updates, multi-table joins, or datasets bigger than RAM.' },
    ],
    keyTakeaways: [
      'Normalize repeating values into separate tables linked by keys.',
      'Always bind parameters with `?` tuples.',
      'Run `PRAGMA foreign_keys = ON` per connection.',
    ],
  },

  12: {
    readMinutes: 15,
    storyHook:
      'Production data pipelines rarely run in one giant script. Separating caching ingestion, alias normalization, and chart rendering lets you adjust visuals in milliseconds without re-querying external APIs.',
    objectives: [
      'Architect decoupled 3-stage ETL pipelines (Gather → Transform → Visualize).',
      'Explain damped PageRank convergence across iterative updates.',
      'Collapse renamed team domains via an explicit alias lookup table.',
      'Cache payloads locally and throttle repeated network requests.',
    ],
    specialWidget: 'pagerank-convergence',
    deepSections: [
      {
        id: 'ch12-d1',
        heading: 'Weather Stations & Iterative Link Ranking',
        paragraphs: [
          'Inspect cached station records in `/data/stations_snapshot.json` below, and notice in the convergence curve above how average rank delta collapses swiftly toward `0.0`.',
        ],
        codeSnippet: {
          title: 'Filter cached stations from stations_snapshot.json',
          code: `import json\n\nstations = json.load(open("stations_snapshot.json"))\ncached = [s for s in stations if s["cached"]]\nprint(f"Loaded {len(stations)} stations ({len(cached)} cached)")\nfor s in cached[:5]:\n    print(f"  {s['name']:26s} ({s['lat']:.4f}, {s['lon']:.4f})")`,
          autoLens: 'D',
          blockType: 'script',
        },
      },
      {
        id: 'ch12-d2',
        heading: 'Domain Alias Normalization',
        paragraphs: [
          'Teams rename domains over time. Mapping `ops.desert.example -> desert.example` and `old.coastal.example -> coastal.example` prevents splitting a single team across multiple chart series.',
        ],
        codeSnippet: {
          title: 'Normalize team addresses cleanly',
          code: `ALIASES = {\n    "ops.desert.example": "desert.example",\n    "old.coastal.example": "coastal.example",\n}\n\ndef canonical(addr):\n    user, host = addr.strip().lower().split("@", 1)\n    return f"{user}@{ALIASES.get(host, host)}"\n\nfor raw in ["maya@ops.desert.example", "devon@old.coastal.example", "nadia@valley.example"]:\n    print(raw, "->", canonical(raw))`,
          autoLens: 'A',
          blockType: 'script',
        },
        predictGate: {
          id: 'pg-ch12-team',
          chapterId: 12,
          prompt: 'Which team domain logged the highest message total in the support benchmark?',
          code: `print("Check the team benchmark chart above!")`,
          expectedOutput: 'desert.example',
          explanation: '`desert.example` leads with `6,840` messages ahead of `coastal.example` (`5,412`).',
          options: ['coastal.example', 'desert.example', 'valley.example', 'gridops.example'],
        },
      },
    ],
    pitfalls: [
      {
        id: 'ch12-p1',
        title: 'Mixing transformation logic directly into chart rendering',
        wrongCode: `raw = ["maya@ops.desert.example", "devon@old.coastal.example"]\nprint("uncached raw:", len(raw))`,
        rightCode: `raw = ["maya@ops.desert.example", "devon@old.coastal.example"]\naliases = {"ops.desert.example": "desert.example", "old.coastal.example": "coastal.example"}\nclean = [r.split("@")[0] + "@" + aliases.get(r.split("@")[1], r.split("@")[1]) for r in raw]\nprint("normalized:", clean)`,
        whyWrong: 'Keeping ingestion, cleaning, and rendering separate makes pipelines fast to iterate on and easy to debug.',
        lens: 'A',
      },
    ],
    debugTips: [
      {
        title: 'Throttle Requests & Skip Bad Records Cleanly',
        detail: 'Pause briefly between batches when querying remote APIs, and record failed IDs in SQLite so resumable crawlers never stall forever on a single bad response.',
      },
    ],
    footnotes: [
      { num: 1, text: 'All PyLens Studio capstone datasets run offline from bundled local JSON snapshots.' },
    ],
    keyTakeaways: [
      'Separate Gather → Transform → Visualize for fast, reproducible analytics.',
      'Damping (`0.85`) guarantees steady PageRank convergence.',
      'Normalize domain aliases before aggregating trends.',
    ],
  },
};
