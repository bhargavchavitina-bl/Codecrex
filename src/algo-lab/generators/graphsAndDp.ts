import type { AlgoColorState, AlgoStep } from "../types";
import { lineMap, parseArrayAndParam, StepRecorder } from "./shared";

function layoutGraphNodes(ids: string[]) {
  const presets: Record<string, [number, number, number]> = {
    A: [-3.2, 1.3, 0],
    B: [-1.1, 2.1, -0.8],
    C: [-1.1, 0.2, 0.9],
    D: [1.3, 2.1, -0.6],
    E: [1.3, 0.1, 0.9],
    F: [3.2, 1.4, -0.4],
    G: [3.2, -0.3, 0.7],
  };
  return ids.map((id, idx) => {
    const pos = presets[id] || [
      Math.cos((idx / ids.length) * Math.PI * 2) * 2.8,
      Math.sin((idx / ids.length) * Math.PI * 2) * 1.6 + 0.6,
      (idx % 2 === 0 ? -1 : 1) * 0.6,
    ];
    return { id, label: id, x: pos[0], y: pos[1], z: pos[2] };
  });
}

function parseUndirectedEdges(raw: string): Array<[string, string]> {
  const edgePart = raw.split("|").pop() || raw;
  const pairs = edgePart
    .replace(/^[a-zA-Z]+:/, "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean)
    .map((token) => {
      const m = token.match(/^([A-Za-z0-9]+)\s*[-–>]+\s*([A-Za-z0-9]+)$/);
      return m ? ([m[1].toUpperCase(), m[2].toUpperCase()] as [string, string]) : null;
    })
    .filter((x): x is [string, string] => Boolean(x));
  return pairs.length >= 2
    ? pairs
    : [
        ["A", "B"],
        ["A", "C"],
        ["B", "D"],
        ["B", "E"],
        ["C", "F"],
        ["E", "G"],
      ];
}

export function generateBfsDfsRace(rawInput: string): AlgoStep[] {
  const lower = rawInput.toLowerCase();
  const isBfs = !lower.includes("mode: dfs") && !lower.includes("mode:dfs");
  const edges = parseUndirectedEdges(rawInput);
  const nodeIds = Array.from(new Set(edges.flat())).slice(0, 8);
  const baseNodes = layoutGraphNodes(nodeIds);
  const adj = new Map<string, string[]>();
  for (const id of nodeIds) adj.set(id, []);
  for (const [u, v] of edges) {
    if (adj.has(u) && adj.has(v)) {
      adj.get(u)!.push(v);
      adj.get(v)!.push(u);
    }
  }

  const start = nodeIds[0];
  const visited = new Set<string>([start]);
  const frontier: string[] = [start];
  const rec = new StepRecorder();
  const visitedOrder: string[] = [];
  const originPos = baseNodes.find((n) => n.id === start)!;
  let asked = false;
  let waveCount = 0;

  const snap = (runnerId: string | null, radius: number | null) => ({
    kind: "graph" as const,
    variant: "network" as const,
    nodes: baseNodes.map((n) => ({
      ...n,
      state: (n.id === runnerId
        ? "active"
        : visitedOrder.includes(n.id)
        ? "sorted"
        : visited.has(n.id)
        ? "swapping"
        : "default") as AlgoColorState,
    })),
    edges: edges.map(([u, v]) => ({
      from: u,
      to: v,
      state: (u === runnerId || v === runnerId
        ? "active"
        : visitedOrder.includes(u) && visitedOrder.includes(v)
        ? "sorted"
        : "default") as AlgoColorState,
    })),
    bfsWaveRadius: isBfs ? radius : null,
    bfsOrigin: [originPos.x, originPos.y, originPos.z] as [number, number, number],
    runnerNodeId: !isBfs ? runnerId : null,
    auxiliaryList: {
      title: isBfs ? "BFS Queue (Ripple Order)" : "DFS Stack (Deep Path)",
      items: frontier.length ? [...frontier] : ["empty"],
    },
  });

  rec.push(
    `Launch ${isBfs ? "BFS Expanding Ripple Wave" : "DFS Deep Path Runner"} from island ${start}.`,
    lineMap(2, 2, 2, 2),
    snap(start, 0.8),
  );

  while (frontier.length > 0) {
    const u = isBfs ? frontier.shift()! : frontier.pop()!;
    visitedOrder.push(u);
    waveCount++;
    rec.comparisons++;

    const neighbors = (adj.get(u) || []).filter((v) => !visited.has(v));
    const predict =
      !asked && visitedOrder.length === 2 && frontier.length > 0 && neighbors.length > 0
        ? {
            id: `graph-${u}`,
            prompt: `${isBfs ? "BFS Queue" : "DFS Stack"} just finished ${u} and queued [${neighbors.join(", ")}]. What gets explored next?`,
            options: isBfs
              ? [
                  `Existing Queue front (${frontier[0]}) — finish current ripple layer first`,
                  `New neighbor (${neighbors[neighbors.length - 1]}) immediately`,
                ]
              : [
                  `Newest neighbor (${neighbors[neighbors.length - 1]}) — dive deeper down one branch`,
                  `Oldest frontier item (${frontier[0]})`,
                ],
            correctIndex: 0,
            explanation: isBfs
              ? "BFS pops FIFO Queue so all nodes at distance d finish before exploring distance d+1!"
              : "DFS pops LIFO Stack so it keeps diving deeper along the newest bridge before backtracking!",
            xpReward: 15,
          }
        : undefined;
    if (predict) asked = true;

    for (const v of neighbors) {
      visited.add(v);
      frontier.push(v);
      rec.swaps++;
    }

    rec.push(
      `Visited island ${u}${neighbors.length ? ` => discovered [${neighbors.join(", ")}]` : " (all neighbors visited)"}.`,
      lineMap(6, 7, 6, 6),
      snap(u, 1.1 + waveCount * 0.75),
      { note: `Order: ${visitedOrder.join("→")}`, predictQuestion: predict },
    );
  }

  rec.push(
    `${isBfs ? "BFS" : "DFS"} finished! Visit sequence: [${visitedOrder.join(" → ")}].`,
    lineMap(8, 7, 8, 8),
    snap(null, null),
  );
  return rec.steps;
}

export function generateDijkstra(rawInput: string): AlgoStep[] {
  const defaultWeighted = [
    { u: "A", v: "B", w: 4 },
    { u: "A", v: "C", w: 2 },
    { u: "B", v: "C", w: 1 },
    { u: "B", v: "D", w: 5 },
    { u: "C", v: "D", w: 8 },
    { u: "C", v: "E", w: 10 },
    { u: "D", v: "E", w: 2 },
  ];
  const parsed = rawInput
    .split(",")
    .map((s) => s.trim())
    .map((tok) => {
      const m = tok.match(/^([A-Za-z0-9]+)-([A-Za-z0-9]+):(\d+)$/);
      return m ? { u: m[1].toUpperCase(), v: m[2].toUpperCase(), w: Number(m[3]) } : null;
    })
    .filter((x): x is { u: string; v: string; w: number } => Boolean(x));
  const edges = parsed.length >= 3 ? parsed : defaultWeighted;
  const nodeIds = Array.from(new Set(edges.flatMap((e) => [e.u, e.v]))).slice(0, 7);
  const baseNodes = layoutGraphNodes(nodeIds);
  const src = nodeIds[0];
  const dist = new Map<string, number>(nodeIds.map((id) => [id, id === src ? 0 : Infinity]));
  const parentEdge = new Map<string, string>();
  const locked = new Set<string>();
  const rec = new StepRecorder();
  let asked = false;

  const snap = (curNode: string | null, relaxedEdge?: [string, string]) => ({
    kind: "graph" as const,
    variant: "network" as const,
    nodes: baseNodes.map((n) => {
      const d = dist.get(n.id)!;
      return {
        ...n,
        badge: d === Infinity ? "∞" : `d=${d}`,
        state: (n.id === curNode
          ? "active"
          : locked.has(n.id)
          ? "sorted"
          : d < Infinity
          ? "swapping"
          : "default") as AlgoColorState,
      };
    }),
    edges: edges.map((e) => {
      const isTreeEdge = parentEdge.get(e.v) === e.u || parentEdge.get(e.u) === e.v;
      const isRelax =
        relaxedEdge &&
        ((e.u === relaxedEdge[0] && e.v === relaxedEdge[1]) ||
          (e.v === relaxedEdge[0] && e.u === relaxedEdge[1]));
      return {
        from: e.u,
        to: e.v,
        weight: e.w,
        state: (isRelax ? "active" : isTreeEdge ? "sorted" : "default") as AlgoColorState,
      };
    }),
    runnerNodeId: curNode,
    auxiliaryList: {
      title: "Shortest Distances",
      items: nodeIds.map((id) => `${id}:${dist.get(id) === Infinity ? "∞" : dist.get(id)}`),
    },
  });

  rec.push(`Dijkstra from ${src} (d=0). Always pop unlocked island with smallest tentative distance.`, lineMap(1, 1, 1, 1), snap(src));

  while (locked.size < nodeIds.length) {
    let u: string | null = null;
    let bestD = Infinity;
    for (const id of nodeIds) {
      if (!locked.has(id) && dist.get(id)! < bestD) {
        bestD = dist.get(id)!;
        u = id;
      }
    }
    if (!u) break;

    const predict =
      !asked && locked.size === 1
        ? {
            id: `dijk-${u}`,
            prompt: `Among unlocked islands, ${u} has lowest distance d=${bestD}. Why can Dijkstra safely lock ${u} permanently?`,
            options: [
              "Because edge weights >= 0, no detour through a farther island can ever reach it cheaper!",
              "Because it has the fewest bridges",
            ],
            correctIndex: 0,
            explanation: "With non-negative edge weights, the minimum unvisited island's distance is already optimal!",
            xpReward: 15,
          }
        : undefined;
    if (predict) asked = true;

    locked.add(u);
    rec.push(`Lock cheapest frontier island ${u} (final shortest d=${bestD}). Relax outgoing bridges.`, lineMap(3, 3, 3, 3), snap(u), {
      predictQuestion: predict,
    });

    for (const e of edges) {
      const neighbor = e.u === u ? e.v : e.v === u ? e.u : null;
      if (!neighbor) continue;
      rec.comparisons++;
      const cand = bestD + e.w;
      if (cand < dist.get(neighbor)!) {
        dist.set(neighbor, cand);
        parentEdge.set(neighbor, u);
        rec.swaps++;
        rec.push(
          `Relaxed bridge ${u}—${neighbor} (weight ${e.w}): improved ${neighbor} distance to ${cand}!`,
          lineMap(6, 6, 6, 6),
          snap(u, [u, neighbor]),
        );
      }
    }
  }

  rec.push(
    `All golden shortest-path bridges finalized from ${src}!`,
    lineMap(8, 6, 8, 8),
    snap(null),
  );
  return rec.steps;
}

export function generateTopoKahn(rawInput: string): AlgoStep[] {
  const defaultEdges: Array<[string, string]> = [
    ["A", "C"],
    ["B", "C"],
    ["C", "D"],
    ["C", "E"],
    ["D", "F"],
    ["E", "F"],
  ];
  const parsed = rawInput
    .split(",")
    .map((s) => s.trim())
    .map((tok) => {
      const m = tok.match(/^([A-Za-z0-9]+)\s*->\s*([A-Za-z0-9]+)$/);
      return m ? ([m[1].toUpperCase(), m[2].toUpperCase()] as [string, string]) : null;
    })
    .filter((x): x is [string, string] => Boolean(x));
  const edges = parsed.length >= 2 ? parsed : defaultEdges;
  const nodeIds = Array.from(new Set(edges.flat())).slice(0, 7);
  const baseNodes = layoutGraphNodes(nodeIds);
  const indeg = new Map<string, number>(nodeIds.map((id) => [id, 0]));
  const adj = new Map<string, string[]>(nodeIds.map((id) => [id, []]));
  for (const [u, v] of edges) {
    adj.get(u)?.push(v);
    indeg.set(v, (indeg.get(v) || 0) + 1);
  }
  const q = nodeIds.filter((id) => indeg.get(id) === 0);
  const order: string[] = [];
  const brokenEdges = new Set<string>();
  const rec = new StepRecorder();
  let asked = false;

  const snap = (cur: string | null) => ({
    kind: "graph" as const,
    variant: "network" as const,
    nodes: baseNodes.map((n) => ({
      ...n,
      badge: order.includes(n.id) ? `✓` : `in=${indeg.get(n.id)}`,
      state: (n.id === cur
        ? "active"
        : order.includes(n.id)
        ? "sorted"
        : indeg.get(n.id) === 0
        ? "swapping"
        : "default") as AlgoColorState,
    })),
    edges: edges.map(([u, v]) => ({
      from: u,
      to: v,
      directed: true,
      state: (brokenEdges.has(`${u}->${v}`) ? "eliminated" : "default") as AlgoColorState,
    })),
    auxiliaryList: { title: "Topological Order", items: order.length ? [...order] : ["waiting..."] },
  });

  rec.push(`Kahn's Algorithm: queue unlocked zero-indegree islands [${q.join(", ")}].`, lineMap(1, 1, 1, 1), snap(null));

  while (q.length > 0) {
    const u = q.shift()!;
    order.push(u);
    rec.comparisons++;

    const outs = adj.get(u) || [];
    const predict =
      !asked && outs.length > 0
        ? {
            id: `topo-${u}`,
            prompt: `Completing task ${u} breaks its outgoing dependency arrows to [${outs.join(", ")}]. When does a downstream island enter the ready Queue?`,
            options: [
              "When its incoming dependency count (indegree) drops to 0",
              "Immediately on the first broken arrow even if other prerequisites remain",
            ],
            correctIndex: 0,
            explanation: "A dependent task is only unlocked once ALL prerequisite arrows point to 0 remaining indegree!",
            xpReward: 15,
          }
        : undefined;
    if (predict) asked = true;

    const unlocked: string[] = [];
    for (const v of outs) {
      brokenEdges.add(`${u}->${v}`);
      const nextDeg = (indeg.get(v) || 1) - 1;
      indeg.set(v, nextDeg);
      rec.swaps++;
      if (nextDeg === 0) {
        q.push(v);
        unlocked.push(v);
      }
    }

    rec.push(
      `Complete ${u} => break dependencies.${unlocked.length ? ` Unlocked [${unlocked.join(", ")}] (indegree=0)!` : ""}`,
      lineMap(5, 6, 5, 5),
      snap(u),
      { predictQuestion: predict },
    );
  }

  rec.push(
    `Topological ordering complete: [${order.join(" → ")}].`,
    lineMap(7, 6, 7, 7),
    snap(null),
  );
  return rec.steps;
}

export function generateNumIslands(rawInput: string): AlgoStep[] {
  const rows = rawInput
    .split(/[\s,]+/)
    .map((s) => s.replace(/[^01]/g, ""))
    .filter(Boolean)
    .slice(0, 5);
  const grid =
    rows.length >= 2 && rows[0].length >= 2
      ? rows.map((r) => [...r.slice(0, 5).padEnd(rows[0].slice(0, 5).length, "0")].map((ch) => ch === "1"))
      : [
          [true, true, false, false],
          [true, true, false, false],
          [false, false, true, false],
          [false, false, false, true],
        ];
  const R = grid.length;
  const C = grid[0].length;
  const seen = Array.from({ length: R }, () => Array(C).fill(false));
  const rec = new StepRecorder();
  let islands = 0;
  let asked = false;

  const snap = (cur?: [number, number]) => {
    const gridCells: Array<{
      r: number;
      c: number;
      isLand: boolean;
      state: AlgoColorState;
      label?: string;
    }> = [];
    for (let r = 0; r < R; r++) {
      for (let c = 0; c < C; c++) {
        const isCur = cur && cur[0] === r && cur[1] === c;
        gridCells.push({
          r,
          c,
          isLand: grid[r][c],
          label: grid[r][c] ? "1" : "0",
          state: isCur ? "active" : seen[r][c] ? "sorted" : grid[r][c] ? "swapping" : "default",
        });
      }
    }
    return {
      kind: "graph" as const,
      variant: "islands" as const,
      nodes: [],
      edges: [],
      gridCells,
      gridSize: { rows: R, cols: C },
      auxiliaryList: { title: "Islands Discovered", items: [`Count: ${islands}`] },
    };
  };

  rec.push(`Scan ${R}×${C} archipelago grid. Each unvisited '1' island triggers a flood-fill wave.`, lineMap(1, 1, 1, 1), snap());

  function flood(r: number, c: number) {
    if (r < 0 || c < 0 || r >= R || c >= C || !grid[r][c] || seen[r][c]) return;
    seen[r][c] = true;
    rec.swaps++;
    rec.stackDepth++;
    rec.push(`Flood-fill land cell (${r}, ${c}) into Island #${islands}.`, lineMap(4, 4, 4, 4), snap([r, c]));
    flood(r + 1, c);
    flood(r - 1, c);
    flood(r, c + 1);
    flood(r, c - 1);
    rec.stackDepth = Math.max(0, rec.stackDepth - 1);
  }

  for (let r = 0; r < R; r++) {
    for (let c = 0; c < C; c++) {
      rec.comparisons++;
      if (grid[r][c] && !seen[r][c]) {
        const predict =
          !asked && islands === 1
            ? {
                id: `island-${r}-${c}`,
                prompt: `Cell (${r}, ${c}) is an unvisited '1' disconnected from Island #1. Why wasn't it marked during Island #1's flood-fill?`,
                options: [
                  "Ocean water ('0') separated it cleanly from Island #1's 4-directional flood-fill!",
                  "Flood-fill only checks 1 cell per island",
                ],
                correctIndex: 0,
                explanation: "Water ('0') acts as a boundary barrier so each connected land mass gets counted exactly once!",
                xpReward: 15,
              }
            : undefined;
        if (predict) asked = true;

        islands++;
        rec.push(`Found new unvisited land at (${r}, ${c})! Island count = ${islands}.`, lineMap(3, 3, 3, 3), snap([r, c]), {
          predictQuestion: predict,
        });
        flood(r, c);
      }
    }
  }

  rec.push(`Grid scan finished: Total Number of Islands = ${islands}.`, lineMap(6, 5, 6, 6), snap());
  return rec.steps;
}

export function generateDp1D(rawInput: string): AlgoStep[] {
  const lower = rawInput.toLowerCase();
  const isStairs = lower.includes("stairs");
  const { arr } = parseArrayAndParam(
    rawInput.includes("|") ? rawInput.split("|")[1] : rawInput,
    isStairs ? [6] : [2, 7, 9, 3, 1],
    6,
    9,
  );
  const rec = new StepRecorder();

  if (isStairs) {
    const n = Math.max(3, Math.min(arr[0] || 6, 8));
    const dp = Array(n + 1).fill(0);
    dp[0] = 1;
    dp[1] = 1;
    const cols = n + 1;

    const snap = (cur = -1, beams: Array<{ from: [number, number]; to: [number, number] }> = []) => ({
      kind: "dp" as const,
      rows: 1,
      cols,
      colLabels: Array.from({ length: cols }, (_, i) => `s${i}`),
      cells: dp.map((v, c) => ({
        r: 0,
        c,
        value: v || (c <= cur ? v : "?"),
        state: (c === cur ? "active" : c < cur || v > 0 ? "sorted" : "default") as AlgoColorState,
      })),
      dependencyBeams: beams,
    });

    rec.push(`Climbing Stairs (n=${n}): base cases dp[0]=1, dp[1]=1.`, lineMap(1, 1, 1, 1), snap(1));

    for (let i = 2; i <= n; i++) {
      dp[i] = dp[i - 1] + dp[i - 2];
      rec.comparisons++;
      rec.swaps++;
      const beams: Array<{ from: [number, number]; to: [number, number] }> = [
        { from: [0, i - 1], to: [0, i] },
        { from: [0, i - 2], to: [0, i] },
      ];
      const predict =
        i === 4
          ? {
              id: `stairs-${i}`,
              prompt: `Ways to reach step 3 = ${dp[3]}, step 2 = ${dp[2]}. What do dependency beams sum to for dp[4]?`,
              options: [`${dp[3]} + ${dp[2]} = ${dp[4]}`, `${dp[3]} * ${dp[2]}`],
              correctIndex: 0,
              explanation: "You can step onto stone i from either stone i-1 (+1 step) or stone i-2 (+2 steps), so dp[i] = dp[i-1] + dp[i-2]!",
              xpReward: 15,
            }
          : undefined;
      rec.push(
        `Step ${i}: beams from dp[${i - 1}]=${dp[i - 1]} & dp[${i - 2}]=${dp[i - 2]} => dp[${i}]=${dp[i]}.`,
        lineMap(5, 5, 5, 5),
        snap(i, beams),
        { predictQuestion: predict },
      );
    }
    return rec.steps;
  }

  // House Robber 1D
  const vals = arr.length >= 3 ? arr : [2, 7, 9, 3, 1];
  const dp = Array(vals.length).fill(0);
  dp[0] = vals[0];
  dp[1] = Math.max(vals[0], vals[1]);
  let asked = false;

  const snapRob = (cur = -1, beams: Array<{ from: [number, number]; to: [number, number] }> = []) => ({
    kind: "dp" as const,
    rows: 2,
    cols: vals.length,
    rowLabels: ["Loot", "DP"],
    colLabels: vals.map((_, i) => `H${i}`),
    cells: [
      ...vals.map((v, c) => ({ r: 0, c, value: v, state: (c === cur ? "swapping" : "default") as AlgoColorState })),
      ...dp.map((v, c) => ({
        r: 1,
        c,
        value: c <= cur || c <= 1 ? v : "?",
        state: (c === cur ? "active" : c < cur || c <= 1 ? "sorted" : "default") as AlgoColorState,
      })),
    ],
    dependencyBeams: beams,
  });

  rec.push(
    `House Robber DP: base stones dp[0]=${dp[0]}, dp[1]=max(${vals[0]}, ${vals[1]})=${dp[1]}.`,
    lineMap(1, 1, 1, 1),
    snapRob(1),
  );

  for (let i = 2; i < vals.length; i++) {
    const skip = dp[i - 1];
    const rob = dp[i - 2] + vals[i];
    dp[i] = Math.max(skip, rob);
    rec.comparisons++;
    rec.swaps++;

    const predict =
      !asked
        ? {
            id: `rob-${i}`,
            prompt: `At house H${i} (loot ${vals[i]}): Skip yields dp[${i - 1}]=${skip}; Robbing yields dp[${i - 2}]+${vals[i]}=${rob}. Optimal choice?`,
            options: [`${Math.max(skip, rob)} (${rob > skip ? "Rob H" + i : "Skip H" + i})`, `${Math.min(skip, rob)}`],
            correctIndex: 0,
            explanation: `DP takes max(skip=${skip}, dp[i-2]+loot=${rob}) = ${dp[i]} without touching adjacent houses!`,
            xpReward: 15,
          }
        : undefined;
    if (predict) asked = true;

    rec.push(
      `H${i} (${vals[i]}): beams compare Skip=${skip} vs Rob=${rob} => dp[${i}]=${dp[i]}.`,
      lineMap(5, 5, 5, 5),
      snapRob(i, [
        { from: [1, i - 1], to: [1, i] },
        { from: [1, i - 2], to: [1, i] },
        { from: [0, i], to: [1, i] },
      ]),
      { predictQuestion: predict },
    );
  }
  return rec.steps;
}

export function generateKnapsack01(rawInput: string): AlgoStep[] {
  const { param } = parseArrayAndParam(rawInput, [5], 5, 6);
  const W = Math.max(3, Math.min(param || 5, 6));
  const tupleMatches = [...rawInput.matchAll(/\((\d+)\s*,\s*(\d+)\)/g)].map((m) => ({
    wt: Math.max(1, Number(m[1])),
    val: Math.max(1, Number(m[2])),
  }));
  const items =
    tupleMatches.length >= 2
      ? tupleMatches.slice(0, 4)
      : [
          { wt: 1, val: 1 },
          { wt: 3, val: 4 },
          { wt: 4, val: 5 },
        ];
  const n = items.length;
  const dp = Array.from({ length: n + 1 }, () => Array(W + 1).fill(0));
  const filled = new Set<string>(Array.from({ length: W + 1 }, (_, w) => `0-${w}`));
  const rec = new StepRecorder();
  let asked = false;

  const snap = (cur?: [number, number], beams: Array<{ from: [number, number]; to: [number, number] }> = []) => ({
    kind: "dp" as const,
    rows: n + 1,
    cols: W + 1,
    rowLabels: ["∅", ...items.map((it, idx) => `#${idx + 1}(w${it.wt},v${it.val})`)],
    colLabels: Array.from({ length: W + 1 }, (_, w) => `W=${w}`),
    cells: dp.flatMap((row, r) =>
      row.map((v, c) => ({
        r,
        c,
        value: filled.has(`${r}-${c}`) ? v : "·",
        state: (cur && cur[0] === r && cur[1] === c
          ? "active"
          : beams.some((b) => b.from[0] === r && b.from[1] === c)
          ? "swapping"
          : filled.has(`${r}-${c}`)
          ? "sorted"
          : "default") as AlgoColorState,
      })),
    ),
    dependencyBeams: beams,
  });

  rec.push(`0/1 Knapsack 2D Grid: ${n} items, max bag capacity W=${W}. Row 0 initialized to 0.`, lineMap(1, 1, 1, 1), snap());

  for (let i = 1; i <= n; i++) {
    const { wt, val } = items[i - 1];
    for (let w = 0; w <= W; w++) {
      filled.add(`${i}-${w}`);
      const skip = dp[i - 1][w];
      const canTake = wt <= w;
      const take = canTake ? val + dp[i - 1][w - wt] : -1;
      dp[i][w] = canTake ? Math.max(skip, take) : skip;
      rec.comparisons++;
      rec.swaps++;

      const beams: Array<{ from: [number, number]; to: [number, number] }> = [{ from: [i - 1, w], to: [i, w] }];
      if (canTake) beams.push({ from: [i - 1, w - wt], to: [i, w] });

      // Emit interesting keyframes cleanly to keep total steps super crisp
      if (w === W || canTake) {
        const predict =
          !asked && i === 2 && canTake && take > skip
            ? {
                id: `ks-${i}-${w}`,
                prompt: `Item #${i} (wt=${wt}, val=${val}) at capacity W=${w}: Skip=${skip}, Take (${val} + dp[${i - 1}][${w - wt}])=${take}. Best value for dp[${i}][${w}]?`,
                options: [`${take} (Take item #${i})`, `${skip} (Skip item #${i})`],
                correctIndex: 0,
                explanation: `Since wt=${wt} <= W=${w}, diagonal beam adds val=${val} onto remaining capacity ${w - wt} = ${take}!`,
                xpReward: 15,
              }
            : undefined;
        if (predict) asked = true;

        rec.push(
          canTake
            ? `Cell [${i}][${w}]: max(skip=${skip}, val(${val}) + dp[${i - 1}][${w - wt}]) = ${dp[i][w]}.`
            : `Cell [${i}][${w}]: wt=${wt} > W=${w}, copy top cell dp[${i - 1}][${w}] = ${skip}.`,
          lineMap(canTake ? 5 : 3, canTake ? 5 : 3, canTake ? 5 : 3, canTake ? 5 : 3),
          snap([i, w], beams),
          { predictQuestion: predict },
        );
      }
    }
  }

  rec.push(`Optimal Knapsack value at bottom-right dp[${n}][${W}] = ${dp[n][W]}!`, lineMap(6, 6, 6, 6), snap([n, W]));
  return rec.steps;
}

export function generateLcsDp(rawInput: string): AlgoStep[] {
  const parts = rawInput.split("|");
  const a = (parts[0] || "abcde").replace(/[^a-zA-Z0-9]/g, "").slice(0, 6) || "abcde";
  const b = (parts[1] || "ace").replace(/[^a-zA-Z0-9]/g, "").slice(0, 6) || "ace";
  const m = a.length;
  const n = b.length;
  const dp = Array.from({ length: m + 1 }, () => Array(n + 1).fill(0));
  const filled = new Set<string>();
  for (let r = 0; r <= m; r++) filled.add(`${r}-0`);
  for (let c = 0; c <= n; c++) filled.add(`0-${c}`);
  const rec = new StepRecorder();
  let asked = false;

  const snap = (cur?: [number, number], beams: Array<{ from: [number, number]; to: [number, number] }> = []) => ({
    kind: "dp" as const,
    rows: m + 1,
    cols: n + 1,
    rowLabels: ["∅", ...[...a]],
    colLabels: ["∅", ...[...b]],
    cells: dp.flatMap((row, r) =>
      row.map((v, c) => ({
        r,
        c,
        value: filled.has(`${r}-${c}`) ? v : "·",
        state: (cur && cur[0] === r && cur[1] === c
          ? "active"
          : beams.some((beam) => beam.from[0] === r && beam.from[1] === c)
          ? "swapping"
          : filled.has(`${r}-${c}`)
          ? "sorted"
          : "default") as AlgoColorState,
      })),
    ),
    dependencyBeams: beams,
  });

  rec.push(`Longest Common Subsequence matrix for "${a}" vs "${b}".`, lineMap(1, 1, 1, 1), snap());

  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      filled.add(`${i}-${j}`);
      rec.comparisons++;
      rec.swaps++;
      const matched = a[i - 1] === b[j - 1];
      if (matched) {
        dp[i][j] = 1 + dp[i - 1][j - 1];
      } else {
        dp[i][j] = Math.max(dp[i - 1][j], dp[i][j - 1]);
      }

      const beams: Array<{ from: [number, number]; to: [number, number] }> = matched
        ? [{ from: [i - 1, j - 1], to: [i, j] }]
        : [
            { from: [i - 1, j], to: [i, j] },
            { from: [i, j - 1], to: [i, j] },
          ];

      const predict =
        !asked && matched && i > 1
          ? {
              id: `lcs-${i}-${j}`,
              prompt: `Characters match: '${a[i - 1]}' == '${b[j - 1]}'! Which neighbor beam builds dp[${i}][${j}]?`,
              options: [
                `Diagonal 1 + dp[${i - 1}][${j - 1}] = ${dp[i][j]}`,
                `Copy max(top, left) without +1`,
              ],
              correctIndex: 0,
              explanation: "Matching characters extend the earlier subsequence before both indices, adding +1 diagonally!",
              xpReward: 15,
            }
          : undefined;
      if (predict) asked = true;

      if (matched || j === n) {
        rec.push(
          matched
            ? `Match '${a[i - 1]}' == '${b[j - 1]}': diagonal beam 1 + dp[${i - 1}][${j - 1}] = ${dp[i][j]}.`
            : `'${a[i - 1]}' != '${b[j - 1]}': max(up=${dp[i - 1][j]}, left=${dp[i][j - 1]}) = ${dp[i][j]}.`,
          lineMap(matched ? 3 : 4, matched ? 3 : 4, matched ? 3 : 4, matched ? 3 : 4),
          snap([i, j], beams),
          { predictQuestion: predict },
        );
      }
    }
  }

  rec.push(`Longest Common Subsequence length = ${dp[m][n]}!`, lineMap(5, 5, 5, 5), snap([m, n]));
  return rec.steps;
}
