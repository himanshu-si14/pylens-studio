/**
 * 100% original synthetic read-only datasets pre-mounted into Pyodide's
 * /data and /workspace directories for offline Python & SQLite labs.
 */

export const SENSOR_LOG_TXT = `Reading ridge-a@gridops.example Mon May 12 08:15:02 2026
Gateway: <monitor@telemetry.gridops.example>
Station: ridge-a@gridops.example
Topic: [solar] inverter calibration: array-east
Efficiency-Index: 0.9142

Notes: clear morning irradiance across east ridge panels

Reading harbor@coastal.example Sun May 11 19:40:11 2026
Station: harbor@coastal.example
Topic: [wind] turbine blade telemetry sync
Efficiency-Index: 0.7835

Reading basin@valley.example Sun May 11 16:22:08 2026
Station: basin@valley.example
Topic: [solar] battery bank voltage rebalance
Efficiency-Index: 0.8420

Reading mesa@desert.example Sun May 11 15:05:49 2026
Station: mesa@desert.example
Topic: [solar] dust sensor threshold update
Efficiency-Index: 0.8691

Reading canyon@desert.example Sun May 11 14:12:30 2026
Station: canyon@desert.example
Topic: [storage] thermal cooling loop pass
Efficiency-Index: 0.8754

Reading mesa@desert.example Sun May 11 12:31:15 2026
Station: mesa@desert.example
Topic: [solar] inverter firmware check
Efficiency-Index: 0.8510

Reading mesa@desert.example Sun May 11 11:18:04 2026
Station: mesa@desert.example
Topic: [solar] midday output snapshot
Efficiency-Index: 0.8923

Reading mesa@desert.example Sun May 11 10:02:44 2026
Station: mesa@desert.example
Topic: [storage] charge controller sweep
Efficiency-Index: 0.8615

Reading dock@coastal.example Sat May 10 18:45:19 2026
Station: dock@coastal.example
Topic: [wind] gust recovery metric logged
Efficiency-Index: 0.8330

Reading canal@valley.example Sat May 10 15:20:03 2026
Station: canal@valley.example
Topic: [hydro] intake flow stabilization
Efficiency-Index: 0.8804

Reading ridge-b@gridops.example Sat May 10 11:10:27 2026
Station: ridge-b@gridops.example
Topic: [solar] panel tilt angle reset
Efficiency-Index: 0.8712

Reading mesa@desert.example Fri May  9 17:55:00 2026
Station: mesa@desert.example
Topic: [solar] evening shutdown verification
Efficiency-Index: 0.8498
`;

export const FIELD_POEM_TXT = `Bright morning wind across the harbor wall
The tide turns slow and steady toward the quay
Clear lantern light still climbs the signal tower
While quiet data guides the ships ashore`;

export const HARBOR_NOTES_TXT = `Clear morning wind sweeps across the harbor wall,
The tide turns slow and steady toward the stone quay.
Warm lantern light still climbs the outer tower,
While quiet logs track every boat ashore.
Keep steady watch before the evening mist arrives,
Check every gauge along the northern pier;
If calm returns the beacon shines steady and bright,
And crews move fast to clear the timber dock.
It is my station, calm through wind and rain,
It is the craft of reading numbers clear!
Each signal speaks yet numbers need a clean format:
One misplaced comma turns a plan to noise.
Write clear small steps, inspect each sudden shift,
Two steady checks beat guessing in the dark.
When wind grows sharp across the harbor wall,
Clear lantern light and calm notes guide the crew.
Log every drift, check every sensor twice,
And trust the steady trace before you leap!`;

export const MISSION_BRIEF_TXT = `Writing programs is a practical craft built on clear thinking
You can build tools to track energy savings clean messy records
chart city weather or check a small shop inventory fast and reliably
Python favors readable code so teams understand how data flows
even when tables and files grow larger every single week`;

export const BOOKS_CSV = `Title,Author,Shelf,Genre,Sales,Rating,Pages
Atlas of Quiet Harbors,Maya Lin,North-A,Essay,84,96,248
Circuit Logic in Practice,Devon Park,Tech-B,Engineering,122,94,312
Small Gardens Year Round,Nadia Okafor,Home-C,Guide,67,91,196
Signals Over Water,Maya Lin,North-A,Science,95,95,274
Debugging With Calm,Tomas Novak,Tech-B,Computing,148,98,228
Coastal Trails Handbook,Hannah Reid,Travel-D,Guide,73,89,264
Algorithms for Everyday Tools,Devon Park,Tech-B,Computing,114,93,340
Kitchen Chemistry Basics,Sofia Mendes,Home-C,Science,109,92,212
Maps That Tell Stories,Claire Ito,North-A,Design,91,95,288
Solar Grids Explained,Amir Haddad,Tech-B,Engineering,136,97,295
Night Sky Field Notes,Hannah Reid,North-A,Science,88,94,184
Clean Tables Clean Queries,Tomas Novak,Tech-B,Computing,129,96,260`;

export const CLUB_ROSTER_JSON = JSON.stringify(
  [
    ['Aarav', 'robotics', 1],
    ['Mina', 'robotics', 0],
    ['Leo', 'robotics', 0],
    ['Sara', 'robotics', 0],
    ['Kira', 'optics', 1],
    ['Noah', 'optics', 0],
    ['Zoe', 'optics', 0],
    ['Eli', 'fabrication', 1],
    ['Tessa', 'fabrication', 0],
    ['Owen', 'fabrication', 0],
  ],
  null,
  2
);

export const STATIONS_DATA = `Reykjavik Observatory
Zurich Alpine Lab
Tokyo Bay Sensor Hub
Mumbai Coastal Station
Singapore Harbor Node
Cape Town Wind Array
Sydney Basin Monitor
Sao Paulo Grid Post
Toronto Lake Station
Denver Ridge Monitor
Nairobi Solar Depot
Auckland Port Beacon`;

export interface StationPlace {
  name: string;
  country: string;
  lat: number;
  lon: number;
  display: string;
  cached: boolean;
}

export const STATIONS_SNAPSHOT: StationPlace[] = [
  { name: 'Reykjavik Observatory', country: 'Iceland', lat: 64.1466, lon: -21.9426, display: 'Reykjavik, Capital Region, Iceland', cached: true },
  { name: 'Zurich Alpine Lab', country: 'Switzerland', lat: 47.3769, lon: 8.5417, display: 'Zurich, Switzerland', cached: true },
  { name: 'Tokyo Bay Sensor Hub', country: 'Japan', lat: 35.6762, lon: 139.6503, display: 'Tokyo, Kanto, Japan', cached: true },
  { name: 'Mumbai Coastal Station', country: 'India', lat: 19.076, lon: 72.8777, display: 'Mumbai, Maharashtra, India', cached: true },
  { name: 'Singapore Harbor Node', country: 'Singapore', lat: 1.3521, lon: 103.8198, display: 'Singapore', cached: true },
  { name: 'Cape Town Wind Array', country: 'South Africa', lat: -33.9249, lon: 18.4241, display: 'Cape Town, Western Cape, South Africa', cached: true },
  { name: 'Sydney Basin Monitor', country: 'Australia', lat: -33.8688, lon: 151.2093, display: 'Sydney, NSW, Australia', cached: true },
  { name: 'Sao Paulo Grid Post', country: 'Brazil', lat: -23.5505, lon: -46.6333, display: 'Sao Paulo, Brazil', cached: true },
  { name: 'Toronto Lake Station', country: 'Canada', lat: 43.6532, lon: -79.3832, display: 'Toronto, Ontario, Canada', cached: true },
  { name: 'Denver Ridge Monitor', country: 'USA', lat: 39.7392, lon: -104.9903, display: 'Denver, Colorado, United States', cached: true },
  { name: 'Nairobi Solar Depot', country: 'Kenya', lat: -1.2921, lon: 36.8219, display: 'Nairobi, Kenya', cached: true },
  { name: 'Auckland Port Beacon', country: 'New Zealand', lat: -36.8485, lon: 174.7633, display: 'Auckland, New Zealand', cached: false },
  { name: 'Oslo Fjord Post', country: 'Norway', lat: 59.9139, lon: 10.7522, display: 'Oslo, Norway', cached: false },
  { name: 'Jaipur Desert Array', country: 'India', lat: 26.9124, lon: 75.7873, display: 'Jaipur, Rajasthan, India', cached: true },
];

export interface WebGraphNode {
  id: string;
  label: string;
  url: string;
  cluster: string;
}

export interface WebGraphEdge {
  source: string;
  target: string;
}

export const CAMPUS_LINK_GRAPH: { nodes: WebGraphNode[]; edges: WebGraphEdge[] } = {
  nodes: [
    { id: 'n1', label: 'home', url: 'https://pylens.local/', cluster: 'core' },
    { id: 'n2', label: 'ch01-basics', url: 'https://pylens.local/ch01', cluster: 'foundations' },
    { id: 'n3', label: 'ch02-values', url: 'https://pylens.local/ch02', cluster: 'foundations' },
    { id: 'n4', label: 'ch03-branch', url: 'https://pylens.local/ch03', cluster: 'foundations' },
    { id: 'n5', label: 'ch04-funcs', url: 'https://pylens.local/ch04', cluster: 'foundations' },
    { id: 'n6', label: 'ch05-loops', url: 'https://pylens.local/ch05', cluster: 'data' },
    { id: 'n7', label: 'ch06-text', url: 'https://pylens.local/ch06', cluster: 'data' },
    { id: 'n8', label: 'ch07-files', url: 'https://pylens.local/ch07', cluster: 'data' },
    { id: 'n9', label: 'ch08-lists', url: 'https://pylens.local/ch08', cluster: 'data' },
    { id: 'n10', label: 'ch09-dicts', url: 'https://pylens.local/ch09', cluster: 'data' },
    { id: 'n11', label: 'ch10-tuples', url: 'https://pylens.local/ch10', cluster: 'data' },
    { id: 'n12', label: 'ch11-sql', url: 'https://pylens.local/ch11', cluster: 'systems' },
    { id: 'n13', label: 'ch12-etl', url: 'https://pylens.local/ch12', cluster: 'systems' },
    { id: 'n14', label: 'glossary', url: 'https://pylens.local/glossary', cluster: 'core' },
    { id: 'n15', label: 'stations', url: 'https://pylens.local/stations', cluster: 'systems' },
    { id: 'n16', label: 'ranking', url: 'https://pylens.local/ranking', cluster: 'systems' },
  ],
  edges: [
    { source: 'n1', target: 'n2' }, { source: 'n1', target: 'n3' }, { source: 'n1', target: 'n14' },
    { source: 'n2', target: 'n3' }, { source: 'n2', target: 'n14' },
    { source: 'n3', target: 'n4' }, { source: 'n3', target: 'n5' },
    { source: 'n4', target: 'n5' }, { source: 'n4', target: 'n6' },
    { source: 'n5', target: 'n6' }, { source: 'n5', target: 'n14' },
    { source: 'n6', target: 'n7' }, { source: 'n6', target: 'n9' },
    { source: 'n7', target: 'n8' }, { source: 'n7', target: 'n14' },
    { source: 'n8', target: 'n9' }, { source: 'n8', target: 'n10' },
    { source: 'n9', target: 'n10' }, { source: 'n9', target: 'n11' }, { source: 'n9', target: 'n14' },
    { source: 'n10', target: 'n11' }, { source: 'n10', target: 'n12' }, { source: 'n10', target: 'n14' },
    { source: 'n11', target: 'n12' }, { source: 'n11', target: 'n13' },
    { source: 'n12', target: 'n13' }, { source: 'n12', target: 'n15' }, { source: 'n12', target: 'n16' },
    { source: 'n13', target: 'n15' }, { source: 'n13', target: 'n16' }, { source: 'n13', target: 'n1' },
    { source: 'n14', target: 'n1' }, { source: 'n14', target: 'n10' }, { source: 'n14', target: 'n12' },
    { source: 'n15', target: 'n13' }, { source: 'n15', target: 'n12' },
    { source: 'n16', target: 'n12' }, { source: 'n16', target: 'n13' }, { source: 'n16', target: 'n1' },
  ],
};

/** Synthetic damped PageRank convergence series computed over CAMPUS_LINK_GRAPH. */
export const PAGERANK_DELTAS: Array<{ iter: number; delta: number }> = [
  { iter: 1, delta: 0.5412 },
  { iter: 2, delta: 0.2894 },
  { iter: 3, delta: 0.1408 },
  { iter: 4, delta: 0.0685 },
  { iter: 5, delta: 0.0329 },
  { iter: 6, delta: 0.0156 },
  { iter: 10, delta: 0.0018 },
  { iter: 15, delta: 0.00019 },
  { iter: 25, delta: 0.000004 },
  { iter: 35, delta: 0.00000009 },
  { iter: 45, delta: 0.0 },
  { iter: 50, delta: 0.0 },
];

export interface ForumMonthRow {
  month: string;
  desert: number;
  coastal: number;
  valley: number;
  gridops: number;
}

export const FORUM_TIME_SERIES: ForumMonthRow[] = [
  { month: '2026-01', desert: 18, coastal: 22, valley: 11, gridops: 8 },
  { month: '2026-02', desert: 25, coastal: 27, valley: 15, gridops: 11 },
  { month: '2026-03', desert: 31, coastal: 29, valley: 19, gridops: 14 },
  { month: '2026-04', desert: 38, coastal: 24, valley: 22, gridops: 13 },
  { month: '2026-05', desert: 34, coastal: 26, valley: 20, gridops: 12 },
  { month: '2026-06', desert: 43, coastal: 33, valley: 27, gridops: 18 },
];

export const FORUM_TOP_TOPICS: Array<{ word: string; count: number }> = [
  { word: 'solar', count: 52 },
  { word: 'inverter', count: 44 },
  { word: 'battery', count: 38 },
  { word: 'sensor', count: 31 },
  { word: 'voltage', count: 28 },
  { word: 'sqlite', count: 25 },
  { word: 'turbine', count: 22 },
  { word: 'firmware', count: 20 },
  { word: 'beacon', count: 18 },
  { word: 'archive', count: 16 },
  { word: 'thermal', count: 14 },
  { word: 'intake', count: 13 },
  { word: 'panel', count: 12 },
  { word: 'calibr', count: 10 },
  { word: 'query', count: 9 },
  { word: 'index', count: 8 },
];

export const FORUM_TOP_ENGINEERS: Array<{ label: string; count: number }> = [
  { label: 'maya.lin@desert.example', count: 2418 },
  { label: 'devon.park@coastal.example', count: 1894 },
  { label: 'tomas.novak@gridops.example', count: 1612 },
  { label: 'nadia.okafor@valley.example', count: 1375 },
  { label: 'amir.haddad@desert.example', count: 1126 },
];

export const FORUM_TOP_TEAMS: Array<{ label: string; count: number }> = [
  { label: 'desert.example', count: 6840 },
  { label: 'coastal.example', count: 5412 },
  { label: 'valley.example', count: 3290 },
  { label: 'gridops.example', count: 2845 },
  { label: 'hydro.example', count: 1930 },
];

export const MOUNTED_DATASETS: Record<string, string> = {
  'sensor_log.txt': SENSOR_LOG_TXT,
  'field_poem.txt': FIELD_POEM_TXT,
  'harbor_notes.txt': HARBOR_NOTES_TXT,
  'mission_brief.txt': MISSION_BRIEF_TXT,
  'books.csv': BOOKS_CSV,
  'club_roster.json': CLUB_ROSTER_JSON,
  'stations.data': STATIONS_DATA,
  'stations_snapshot.json': JSON.stringify(STATIONS_SNAPSHOT, null, 2),
  'campus_links.json': JSON.stringify(CAMPUS_LINK_GRAPH, null, 2),
  'forum_metrics.json': JSON.stringify(
    {
      aliases: {
        'ops.desert.example': 'desert.example',
        'old.coastal.example': 'coastal.example',
      },
      series: FORUM_TIME_SERIES,
      subjects: FORUM_TOP_TOPICS,
    },
    null,
    2
  ),
};
