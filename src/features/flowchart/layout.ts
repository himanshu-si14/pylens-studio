import type { FlowchartEdge, FlowchartNode } from '../../types/schema';

export interface PositionedNode extends FlowchartNode {
  x: number;
  y: number;
  w: number;
  h: number;
  layer: number;
}

export interface FlowchartLayout {
  nodes: PositionedNode[];
  edges: FlowchartEdge[];
  width: number;
  height: number;
}

const NODE_W = 210;
const NODE_H = 48;
const GAP_X = 64;
const GAP_Y = 58;
const PAD = 48;

/**
 * Deterministic BFS layered layout for Python AST control-flow graphs.
 * Breaks back-edges (loop edges targeting earlier layers) before assigning rows.
 */
export function computeFlowchartLayout(
  nodes: FlowchartNode[],
  edges: FlowchartEdge[]
): FlowchartLayout {
  if (nodes.length === 0) {
    return { nodes: [], edges: [], width: 520, height: 220 };
  }

  const byId = new Map(nodes.map((n) => [n.id, n]));
  const inEdges = new Map<string, string[]>();
  const outEdges = new Map<string, string[]>();
  for (const n of nodes) {
    inEdges.set(n.id, []);
    outEdges.set(n.id, []);
  }
  for (const e of edges) {
    if (byId.has(e.from) && byId.has(e.to)) {
      outEdges.get(e.from)!.push(e.to);
      inEdges.get(e.to)!.push(e.from);
    }
  }

  // Assign layers via BFS starting from nodes with in-degree 0 (or first node)
  const order = new Map(nodes.map((n, i) => [n.id, i]));
  const layer = new Map<string, number>();
  const roots = nodes.filter((n) => (inEdges.get(n.id)?.length ?? 0) === 0);
  const queue: string[] = roots.length > 0 ? roots.map((r) => r.id) : [nodes[0].id];
  for (const id of queue) layer.set(id, 0);

  let guard = 0;
  while (queue.length > 0 && guard < nodes.length * 8) {
    guard++;
    const cur = queue.shift()!;
    const curL = layer.get(cur) ?? 0;
    for (const nxt of outEdges.get(cur) ?? []) {
      // Ignore obvious back-edges to earlier source order nodes
      const isBack = (order.get(nxt) ?? 0) < (order.get(cur) ?? 0) && byId.get(nxt)?.kind === 'loop';
      if (isBack) continue;
      const prevL = layer.get(nxt);
      if (prevL === undefined || (prevL < curL + 1 && curL + 1 < nodes.length + 2)) {
        layer.set(nxt, curL + 1);
        queue.push(nxt);
      }
    }
  }

  // Ensure any disconnected/unreachable node gets a clean layer
  nodes.forEach((n, i) => {
    if (!layer.has(n.id)) layer.set(n.id, i);
  });

  const rows = new Map<number, FlowchartNode[]>();
  for (const n of nodes) {
    const l = layer.get(n.id) ?? 0;
    if (!rows.has(l)) rows.set(l, []);
    rows.get(l)!.push(n);
  }

  const maxRowCount = Math.max(1, ...Array.from(rows.values()).map((r) => r.length));
  const width = Math.max(540, PAD * 2 + maxRowCount * NODE_W + (maxRowCount - 1) * GAP_X);
  const sortedLayers = Array.from(rows.keys()).sort((a, b) => a - b);

  const positioned: PositionedNode[] = [];
  sortedLayers.forEach((l, rowIdx) => {
    const group = rows.get(l)!;
    const rowWidth = group.length * NODE_W + (group.length - 1) * GAP_X;
    const startX = (width - rowWidth) / 2;
    const y = PAD + rowIdx * (NODE_H + GAP_Y);
    group.forEach((n, colIdx) => {
      positioned.push({
        ...n,
        x: startX + colIdx * (NODE_W + GAP_X),
        y,
        w: NODE_W,
        h: n.kind === 'decision' ? 56 : NODE_H,
        layer: rowIdx,
      });
    });
  });

  const height = Math.max(260, PAD * 2 + sortedLayers.length * (NODE_H + GAP_Y));
  return { nodes: positioned, edges, width, height };
}
