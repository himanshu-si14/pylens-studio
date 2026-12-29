import type { ProjectData } from '../types/schema';

/**
 * 7 Original End-to-End Explained Projects.
 * Every script runs offline against Pyodide 314 and mounted /data datasets.
 */
export const PROJECTS: ProjectData[] = [
  {
    slug: 'dispatch-billing',
    number: 1,
    title: 'Courier Shift Billing & Rating Tool',
    chaptersSpan: 'Ch 2–4',
    summary: 'Combines safe numeric parsing, tiered overtime calculation, and bounded delivery rating checks into a modular utility.',
    pipelineKind: 'payroll',
    subgoalSteps: [
      { id: 'p1-s1', title: 'Guard Raw Inputs', detail: 'Convert shift hours and rates to float inside try/except.', file: 'main.py' },
      { id: 'p1-s2', title: 'Tiered Pay Rule', detail: 'Apply 1.5x overtime strictly to hours above 38.', file: 'billing.py' },
      { id: 'p1-s3', title: 'Score Band Mapping', detail: 'Validate 0.0 <= score <= 1.0 before branching.', file: 'billing.py' },
    ],
    files: [
      {
        name: 'main.py',
        language: 'python',
        content: `def compute_payout(hours, rate):
    if hours > 38:
        return 38 * rate + (hours - 38) * rate * 1.5
    return hours * rate

def rate_delivery(score):
    if score < 0.0 or score > 1.0:
        return "Invalid score"
    if score >= 0.9: return "Gold"
    if score >= 0.8: return "Silver"
    if score >= 0.7: return "Bronze"
    return "Review"

for h, r in [(36, 12), (44, 10), (48, 15)]:
    print(f"{h}h @ {r} -> {compute_payout(h, r)}")
for s in [0.94, 0.83, 0.72, 0.50, 1.4]:
    print(f"score {s} -> {rate_delivery(s)}")`,
      },
      {
        name: 'billing.py',
        language: 'python',
        content: `def parse_float(raw):
    try:
        return float(raw)
    except ValueError:
        return None

print(parse_float("42.5"), parse_float("abc"))`,
      },
    ],
    breakRepairMissions: [
      {
        id: 'p1-br1',
        title: 'Overpay All Base Hours',
        instruction: 'Multiply all hours by 1.5x when hours > 38. For 44h @ 10, compare the inflated total.',
        brokenSnippet: 'return hours * rate * 1.5',
        expectedDiagnosis: 'Prints 660.0 instead of 470.0 because regular hours got multiplied too.',
        fixHint: 'Split into 38 * rate + (hours - 38) * rate * 1.5.',
      },
      {
        id: 'p1-br2',
        title: 'Drop Upper Bounds Guard',
        instruction: 'Remove the `score > 1.0` check and evaluate `1.4`.',
        brokenSnippet: 'if score >= 0.9: return "Gold"',
        expectedDiagnosis: '1.4 satisfies >= 0.9 and wrongly returns "Gold".',
        fixHint: 'Check `score < 0.0 or score > 1.0` before ordered rating bands.',
      },
    ],
  },
  {
    slug: 'sensor-log-audit',
    number: 2,
    title: 'Solar Microgrid Telemetry Audit',
    chaptersSpan: 'Ch 5–9',
    summary: 'Streams mounted /data/sensor_log.txt in constant RAM to average Efficiency-Index values and rank reporting stations by cluster.',
    pipelineKind: 'sensor-log',
    defaultDataset: 'sensor_log.txt',
    subgoalSteps: [
      { id: 'p2-s1', title: 'Stream Lines O(1)', detail: 'Iterate over the open file handle line by line.', file: 'audit.py' },
      { id: 'p2-s2', title: 'Short-Circuit Guard', detail: 'Check len(parts) >= 2 before indexing parts[0].', file: 'audit.py' },
      { id: 'p2-s3', title: 'Cluster Histogram', detail: 'Tally stations and domains with dict.get(k, 0) + 1.', file: 'audit.py' },
    ],
    files: [
      {
        name: 'audit.py',
        language: 'python',
        content: `stations = {}
clusters = {}
eff_sum = 0.0
eff_n = 0

with open("sensor_log.txt") as f:
    for line in f:
        if line.startswith("Efficiency-Index:"):
            eff_sum += float(line.split(":")[1].strip())
            eff_n += 1
        parts = line.split()
        if len(parts) >= 2 and parts[0] == "Reading":
            st = parts[1]
            stations[st] = stations.get(st, 0) + 1
            dom = st.split("@")[1]
            clusters[dom] = clusters.get(dom, 0) + 1

print("Avg efficiency:", round(eff_sum / eff_n, 4))
print("Top station:", max(stations.items(), key=lambda kv: kv[1]))
print("Clusters:", clusters)`,
      },
    ],
    breakRepairMissions: [
      {
        id: 'p2-br1',
        title: 'Skip Blank-Line Guard',
        instruction: 'Remove `len(parts) >= 2` and run over blank lines.',
        brokenSnippet: 'if parts[0] == "Reading":',
        expectedDiagnosis: 'IndexError fires on blank lines where split() returns [].',
        fixHint: 'Keep `len(parts) >= 2` on the left side of `and`.',
      },
      {
        id: 'p2-br2',
        title: 'Over-Match Header Prefix',
        instruction: 'Replace exact equality with `line.startswith("Reading")` on logs with "Reading-Note:" lines.',
        brokenSnippet: 'if line.startswith("Reading"):',
        expectedDiagnosis: 'Prefix matching silently absorbs unrelated header variants.',
        fixHint: 'Check `parts[0] == "Reading"` explicitly.',
      },
    ],
  },
  {
    slug: 'harbor-text-profiler',
    number: 3,
    title: 'Harbor Notes Text Profiler',
    chaptersSpan: 'Ch 8–10',
    summary: 'Strips punctuation with str.maketrans, ranks frequent terms from harbor_notes.txt via DSU tuples, and profiles letter usage.',
    pipelineKind: 'field-notes',
    defaultDataset: 'harbor_notes.txt',
    subgoalSteps: [
      { id: 'p3-s1', title: 'Strip & Lowercase', detail: 'Remove punctuation using str.maketrans before splitting.', file: 'profiler.py' },
      { id: 'p3-s2', title: 'Frequency Tables', detail: 'Populate word and letter dictionaries.', file: 'profiler.py' },
      { id: 'p3-s3', title: 'DSU Tuple Sort', detail: 'Decorate pairs as (count, token) and sort descending.', file: 'profiler.py' },
    ],
    files: [
      {
        name: 'profiler.py',
        language: 'python',
        content: `import string

words = {}
letters = {}
clean_map = str.maketrans("", "", string.punctuation)

with open("harbor_notes.txt") as f:
    for line in f:
        text = line.translate(clean_map).lower()
        for w in text.split():
            words[w] = words.get(w, 0) + 1
            for ch in w:
                if "a" <= ch <= "z":
                    letters[ch] = letters.get(ch, 0) + 1

top_words = sorted(((v, k) for k, v in words.items()), reverse=True)[:8]
print("Top 8 words:", top_words)
print("Top 6 letters:", sorted(((v, k) for k, v in letters.items()), reverse=True)[:6])`,
      },
    ],
    breakRepairMissions: [
      {
        id: 'p3-br1',
        title: 'Skip Punctuation Cleanup',
        instruction: 'Remove `.translate(clean_map)` before counting.',
        brokenSnippet: 'for w in line.lower().split():',
        expectedDiagnosis: '"wall," and "wall" count as separate keys, skewing totals.',
        fixHint: 'Apply `str.maketrans("", "", string.punctuation)` before splitting.',
      },
      {
        id: 'p3-br2',
        title: 'Swap DSU Tuple Positions',
        instruction: 'Sort `(word, count)` instead of `(count, word)`.',
        brokenSnippet: 'sorted(((k, v) for k, v in words.items()), reverse=True)',
        expectedDiagnosis: 'Sorts alphabetically in reverse rather than by highest frequency.',
        fixHint: 'Put the numeric count first inside each tuple.',
      },
    ],
  },
  {
    slug: 'bookshop-catalog-sql',
    number: 4,
    title: 'Indie Bookshop & Workshop SQL',
    chaptersSpan: 'Ch 11',
    summary: 'Loads books.csv into normalized Author/Shelf/Book SQLite tables with foreign keys enforced and live Crow’s Foot ER rendering.',
    pipelineKind: 'books-sql',
    defaultDataset: 'books.csv',
    subgoalSteps: [
      { id: 'p4-s1', title: 'Normalized Schema', detail: 'Separate Author, Shelf, and Book tables with foreign keys.', file: 'catalog_etl.py' },
      { id: 'p4-s2', title: 'Idempotent Upserts', detail: 'INSERT OR IGNORE unique names then SELECT id.', file: 'catalog_etl.py' },
      { id: 'p4-s3', title: 'Joined Catalog View', detail: 'Query readable titles joined to authors and shelves.', file: 'catalog_etl.py' },
    ],
    files: [
      {
        name: 'catalog_etl.py',
        language: 'python',
        content: `import csv, sqlite3

conn = sqlite3.connect(":memory:")
conn.execute("PRAGMA foreign_keys = ON")
cur = conn.cursor()
cur.executescript("""
CREATE TABLE Author (id INTEGER PRIMARY KEY, name TEXT UNIQUE);
CREATE TABLE Shelf (id INTEGER PRIMARY KEY, code TEXT UNIQUE);
CREATE TABLE Book (
    id INTEGER PRIMARY KEY, title TEXT UNIQUE,
    author_id INTEGER, shelf_id INTEGER, rating INTEGER,
    FOREIGN KEY(author_id) REFERENCES Author(id),
    FOREIGN KEY(shelf_id) REFERENCES Shelf(id)
);
""")

with open("books.csv") as f:
    for row in csv.DictReader(f):
        cur.execute("INSERT OR IGNORE INTO Author (name) VALUES (?)", (row["Author"],))
        aid = cur.execute("SELECT id FROM Author WHERE name=?", (row["Author"],)).fetchone()[0]
        cur.execute("INSERT OR IGNORE INTO Shelf (code) VALUES (?)", (row["Shelf"],))
        sid = cur.execute("SELECT id FROM Shelf WHERE code=?", (row["Shelf"],)).fetchone()[0]
        cur.execute("INSERT OR IGNORE INTO Book (title, author_id, shelf_id, rating) VALUES (?, ?, ?, ?)",
                    (row["Title"], aid, sid, int(row["Rating"])))

for r in cur.execute("""
SELECT Book.title, Author.name, Shelf.code, Book.rating
FROM Book
JOIN Author ON Book.author_id = Author.id
JOIN Shelf ON Book.shelf_id = Shelf.id
ORDER BY Book.rating DESC LIMIT 6
"""):
    print(r)`,
      },
    ],
    breakRepairMissions: [
      {
        id: 'p4-br1',
        title: 'Skip conn.commit() on Disk DB',
        instruction: 'Close a file-backed SQLite database without committing writes.',
        brokenSnippet: 'conn.close()  # missing commit',
        expectedDiagnosis: 'Uncommitted inserts roll back silently when the handle closes.',
        fixHint: 'Call `conn.commit()` or wrap transactions in `with conn:`.',
      },
      {
        id: 'p4-br2',
        title: 'Leave Foreign Keys Disabled',
        instruction: 'Insert a Book row referencing `author_id = 999` with default pragma.',
        brokenSnippet: 'conn = sqlite3.connect(":memory:")',
        expectedDiagnosis: 'SQLite accepts orphan IDs silently unless PRAGMA foreign_keys = ON.',
        fixHint: 'Execute `PRAGMA foreign_keys = ON` right after connecting.',
      },
    ],
  },
  {
    slug: 'station-map-explorer',
    number: 5,
    title: 'Capstone: Global Weather Station Map',
    chaptersSpan: 'Ch 12',
    summary: 'Demonstrates local SQLite caching against stations_snapshot.json and plots cached climate monitoring nodes on an offline vector map.',
    pipelineKind: 'stations',
    defaultDataset: 'stations_snapshot.json',
    subgoalSteps: [
      { id: 'p5-s1', title: 'Cache Loader', detail: 'Check Stations table before querying external data.', file: 'load_stations.py' },
      { id: 'p5-s2', title: 'Export Coordinates', detail: 'Serialize cached lat/lon pairs for rendering.', file: 'load_stations.py' },
      { id: 'p5-s3', title: 'Vector Map Preview', detail: 'Inspect station pins and toggle accessible table.', file: 'map-view' },
    ],
    files: [
      {
        name: 'load_stations.py',
        language: 'python',
        content: `import json, sqlite3

stations = json.load(open("stations_snapshot.json"))
conn = sqlite3.connect(":memory:")
cur = conn.cursor()
cur.execute("CREATE TABLE Stations (name TEXT UNIQUE, lat REAL, lon REAL, country TEXT)")

cached = 0
for s in stations:
    if s["cached"]:
        cur.execute("INSERT OR IGNORE INTO Stations VALUES (?, ?, ?, ?)",
                    (s["name"], s["lat"], s["lon"], s["country"]))
        cached += 1

print(f"Loaded {cached} cached stations.")
for row in cur.execute("SELECT name, lat, lon FROM Stations LIMIT 5"):
    print(row)`,
      },
    ],
    breakRepairMissions: [
      {
        id: 'p5-br1',
        title: 'Bypass Cache Lookup',
        instruction: 'Re-query every station on each run instead of checking SQLite first.',
        brokenSnippet: '# no SELECT check before fetch',
        expectedDiagnosis: 'Wastes rate-limit quota and slows repeated analytical runs.',
        fixHint: 'Query existing rows before sending a new external lookup.',
      },
      {
        id: 'p5-br2',
        title: 'Swap Lat & Lon Axes',
        instruction: 'Pass `(lon, lat)` reversed into the map projection.',
        brokenSnippet: 'plot(station["lon"], station["lat"])',
        expectedDiagnosis: 'Pins appear inverted or off-grid because latitude and longitude ranges differ.',
        fixHint: 'Always map `lon` to horizontal x and `lat` to vertical y.',
      },
    ],
  },
  {
    slug: 'pagerank-visualizer',
    number: 6,
    title: 'Capstone: Link Graph & Influence Ranker',
    chaptersSpan: 'Ch 12',
    summary: 'Runs damped iterative PageRank over campus_links.json and renders a live draggable D3 force-directed graph.',
    pipelineKind: 'pagerank',
    defaultDataset: 'campus_links.json',
    subgoalSteps: [
      { id: 'p6-s1', title: 'Load Graph Edges', detail: 'Read node IDs and directed links from JSON.', file: 'ranker.py' },
      { id: 'p6-s2', title: 'Damped Updates', detail: 'Iterate until average delta approaches 0.0.', file: 'ranker.py' },
      { id: 'p6-s3', title: 'Force Network View', detail: 'Drag nodes whose radius reflects converged score.', file: 'graph-view' },
    ],
    files: [
      {
        name: 'ranker.py',
        language: 'python',
        content: `import json

g = json.load(open("campus_links.json"))
nodes = [n["id"] for n in g["nodes"]]
labels = {n["id"]: n["label"] for n in g["nodes"]}
out = {n: [] for n in nodes}
for e in g["edges"]:
    out[e["source"]].append(e["target"])

ranks = {n: 1.0 for n in nodes}
damping = 0.85
for step in range(1, 16):
    nxt = {n: 1.0 - damping for n in nodes}
    for src in nodes:
        if out[src]:
            share = damping * ranks[src] / len(out[src])
            for dst in out[src]:
                nxt[dst] += share
    delta = sum(abs(nxt[n] - ranks[n]) for n in nodes) / len(nodes)
    ranks = nxt
    if step in (1, 3, 6, 10, 15):
        print(f"iter {step:2d}: delta={delta:.6f}")

top = sorted(((v, labels[k]) for k, v in ranks.items()), reverse=True)[:5]
print("Top ranked:", top)`,
      },
    ],
    breakRepairMissions: [
      {
        id: 'p6-br1',
        title: 'Set Damping to Zero',
        instruction: 'Change `damping = 0.85` to `0.0` and observe all final scores.',
        brokenSnippet: 'damping = 0.0',
        expectedDiagnosis: 'Link topology stops influencing rank — every node converges to 1.0.',
        fixHint: 'Keep `damping = 0.85` to balance link equity with baseline jump probability.',
      },
      {
        id: 'p6-br2',
        title: 'Ignore Dangling Nodes',
        instruction: 'Remove outgoing edges from one node and observe total mass.',
        brokenSnippet: 'if out[src]: share = ...',
        expectedDiagnosis: 'Nodes without out-links trap rank unless leaked mass is redistributed evenly.',
        fixHint: 'Redistribute `(total_old - total_new) / len(nodes)` back to all nodes.',
      },
    ],
  },
  {
    slug: 'forum-metrics-etl',
    number: 7,
    title: 'Capstone: Engineering Support ETL & Trends',
    chaptersSpan: 'Ch 12',
    summary: 'Normalizes legacy team domains (ops.desert.example -> desert.example), plots monthly volume & topic clouds, and supports private local .txt/.csv uploads.',
    pipelineKind: 'forum',
    defaultDataset: 'forum_metrics.json',
    subgoalSteps: [
      { id: 'p7-s1', title: 'Extract Snapshot', detail: 'Load pre-aggregated support ticket metrics.', file: 'etl.py' },
      { id: 'p7-s2', title: 'Normalize Aliases', detail: 'Merge legacy domain names into canonical teams.', file: 'etl.py' },
      { id: 'p7-s3', title: 'Trends & Topic Cloud', detail: 'Explore monthly volume or inspect your own local file.', file: 'viz' },
    ],
    files: [
      {
        name: 'etl.py',
        language: 'python',
        content: `import json

data = json.load(open("forum_metrics.json"))
print("Active alias rules:", data["aliases"])

totals = {}
for row in data["series"]:
    for team, cnt in row.items():
        if team == "month":
            continue
        totals[team] = totals.get(team, 0) + cnt

print("Totals by team:", totals)
print("Top topics:", data["subjects"][:5])`,
      },
    ],
    breakRepairMissions: [
      {
        id: 'p7-br1',
        title: 'Drop Domain Alias Rule',
        instruction: 'Clear `aliases` before aggregating historical tickets.',
        brokenSnippet: 'aliases = {}',
        expectedDiagnosis: 'Renamed teams split across two bars, understating actual volume.',
        fixHint: 'Apply canonical alias mapping during the Transform stage.',
      },
      {
        id: 'p7-br2',
        title: 'Disable Stop-Word Filtering',
        instruction: 'Skip minimum length and stop-word filtering on uploaded text.',
        brokenSnippet: '# count every word including "the" and "and"',
        expectedDiagnosis: 'Filler words crowd out meaningful technical terms like "inverter" and "sensor".',
        fixHint: 'Filter tokens under 4 characters and skip common stop words.',
      },
    ],
  },
];
