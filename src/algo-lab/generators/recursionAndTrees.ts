import type { AlgoColorState, AlgoStep } from "../types";
import { lineMap, parseArrayAndParam, parseNumberList, StepRecorder } from "./shared";

export function generateNQueens(rawInput: string): AlgoStep[] {
  const parsed = parseInt(rawInput, 10);
  const n = parsed === 5 ? 5 : 4;
  const rec = new StepRecorder();
  const cols = new Set<number>();
  const diag1 = new Set<number>();
  const diag2 = new Set<number>();
  const board: number[] = Array(n).fill(-1);
  const stack: Array<{ id: string; label: string; detail: string; state: AlgoColorState }> = [];
  let solved = false;
  let asked = false;

  const snapBoard = (
    curRow = -1,
    tryCol = -1,
    bad = false,
    attacks: Array<{ from: [number, number]; to: [number, number] }> = [],
  ) => {
    const cells: Array<{
      row: number;
      col: number;
      kind: "empty" | "queen" | "dead";
      state: AlgoColorState;
    }> = [];
    for (let r = 0; r < n; r++) {
      for (let c = 0; c < n; c++) {
        const hasQ = board[r] === c || (r === curRow && c === tryCol && !bad);
        const isDead = r === curRow && c === tryCol && bad;
        cells.push({
          row: r,
          col: c,
          kind: isDead ? "dead" : hasQ ? "queen" : "empty",
          state: solved && hasQ ? "sorted" : isDead ? "eliminated" : r === curRow && c === tryCol ? "active" : hasQ ? "swapping" : "default",
        });
      }
    }
    return {
      kind: "recursion-maze" as const,
      variant: "nqueens" as const,
      boardSize: n,
      callStack: stack.map((f, i) => ({
        ...f,
        state: (i === stack.length - 1 ? "active" : "default") as AlgoColorState,
      })),
      cells,
      attackLines: attacks,
    };
  };

  rec.push(`Start ${n}-Queens backtracking. Goal: place ${n} queens with zero row/col/diagonal laser conflicts.`, lineMap(1, 1, 1, 1), snapBoard());

  function dfs(row: number): boolean {
    stack.push({ id: `f-${row}`, label: `solve(${row})`, detail: `row=${row}`, state: "active" });
    rec.stackDepth = stack.length;

    if (row === n) {
      solved = true;
      rec.push(`Base case reached (row=${n})! Valid ${n}-Queens arrangement discovered.`, lineMap(2, 2, 2, 2), snapBoard());
      return true;
    }

    for (let col = 0; col < n; col++) {
      if (rec.steps.length > 55) break;
      rec.comparisons++;
      const conflict = cols.has(col) || diag1.has(row - col) || diag2.has(row + col);

      const attacks: Array<{ from: [number, number]; to: [number, number] }> = [];
      if (conflict) {
        for (let prevR = 0; prevR < row; prevR++) {
          const prevC = board[prevR];
          if (prevC === col || prevR - prevC === row - col || prevR + prevC === row + col) {
            attacks.push({ from: [prevR, prevC], to: [row, col] });
          }
        }
      }

      const predict =
        !asked && conflict && row >= 1
          ? {
              id: `nq-${row}-${col}`,
              prompt: `Trying (${row}, ${col}) triggers a red Queen attack laser! What does Backtracking do?`,
              options: [
                "Skip this square and try the next column in the row",
                "Delete all previous queens immediately",
              ],
              correctIndex: 0,
              explanation: "When a square is under column or diagonal attack, prune that branch immediately and test col + 1.",
              xpReward: 15,
            }
          : undefined;
      if (predict) asked = true;

      if (conflict) {
        rec.push(
          `Conflict at (${row}, ${col})! Queen laser intersects — prune square.`,
          lineMap(4, 4, 4, 4),
          snapBoard(row, col, true, attacks),
          { predictQuestion: predict },
        );
        continue;
      }

      board[row] = col;
      cols.add(col);
      diag1.add(row - col);
      diag2.add(row + col);
      rec.swaps++;

      rec.push(`Place safe Queen at (${row}, ${col}) and recurse to row ${row + 1}.`, lineMap(5, 5, 5, 5), snapBoard(row, col));

      if (dfs(row + 1)) return true;

      board[row] = -1;
      cols.delete(col);
      diag1.delete(row - col);
      diag2.delete(row + col);
      rec.push(`Dead end below! Backtrack: remove Queen from (${row}, ${col}).`, lineMap(7, 7, 7, 7), snapBoard(row, col, true));
    }

    stack.pop();
    rec.stackDepth = stack.length;
    return false;
  }

  dfs(0);
  return rec.steps;
}

export function generateSubsetsBacktrack(rawInput: string): AlgoStep[] {
  const nums = parseNumberList(rawInput, [1, 2, 3], 4);
  const rec = new StepRecorder();
  const nodes: Array<{ id: string; label: string; x: number; y: number; parentId?: string; state: AlgoColorState }> = [
    { id: "root", label: "[]", x: 0, y: 2.6, state: "active" },
  ];
  const stack: Array<{ id: string; label: string; detail: string; state: AlgoColorState }> = [];
  let asked = false;

  const snap = () => ({
    kind: "recursion-maze" as const,
    variant: "tree" as const,
    callStack: stack.map((f, idx) => ({ ...f, state: (idx === stack.length - 1 ? "active" : "default") as AlgoColorState })),
    decisionNodes: nodes.map((nd) => ({ ...nd })),
  });

  rec.push(
    `Explore Subsets Decision Tree for [${nums.join(", ")}] synced live with 3D Call Stack frames.`,
    lineMap(1, 1, 1, 1),
    snap(),
  );

  function dfs(idx: number, path: number[], parentId: string, px: number, py: number, span: number) {
    stack.push({ id: `s-${parentId}`, label: `dfs(${idx})`, detail: `[${path.join(",")}]`, state: "active" });
    rec.stackDepth = stack.length;
    rec.comparisons++;

    const parentNode = nodes.find((n) => n.id === parentId);
    if (parentNode) parentNode.state = "sorted";

    rec.push(`Record subset [${path.join(", ")}] at frame dfs(idx=${idx}).`, lineMap(2, 2, 2, 2), snap());

    for (let i = idx; i < nums.length; i++) {
      if (rec.steps.length > 48) break;
      const nextPath = [...path, nums[i]];
      const childId = `${parentId}-${i}`;
      const offset = ((i - idx) - (nums.length - idx - 1) / 2) * span;
      nodes.push({
        id: childId,
        label: `[${nextPath.join(",")}]`,
        x: px + offset,
        y: py - 1.35,
        parentId,
        state: "swapping",
      });
      rec.swaps++;

      const predict =
        !asked && i === idx && path.length === 1
          ? {
              id: `sub-${childId}`,
              prompt: `After finishing recursion branch [${nextPath.join(", ")}], what happens before trying the sibling branch?`,
              options: [
                "Pop the last choice (backtrack) so the path cleanly restores",
                "Clear all previously recorded subsets",
              ],
              correctIndex: 0,
              explanation: "path.pop() restores the decision state cleanly so the loop can explore the next choice without pollution.",
              xpReward: 15,
            }
          : undefined;
      if (predict) asked = true;

      rec.push(`Include ${nums[i]} → push branch [${nextPath.join(",")}] onto Call Stack.`, lineMap(4, 4, 4, 4), snap(), {
        predictQuestion: predict,
      });

      dfs(i + 1, nextPath, childId, px + offset, py - 1.35, Math.max(0.85, span * 0.55));
    }

    stack.pop();
    rec.stackDepth = stack.length;
  }

  dfs(0, [], "root", 0, 2.6, 2.2);
  rec.push(`All ${nodes.length} subsets explored and Call Stack unwound!`, lineMap(7, 7, 7, 7), snap());
  return rec.steps;
}

export function generateRatMaze(rawInput: string): AlgoStep[] {
  const blockedPreset = rawInput.includes("worst")
    ? [
        [1, 1, 0, 1],
        [0, 1, 1, 0],
        [1, 0, 1, 0],
        [1, 1, 1, 1],
      ]
    : rawInput.includes("best")
    ? [
        [1, 1, 1, 1],
        [1, 0, 0, 1],
        [1, 1, 0, 1],
        [0, 1, 1, 1],
      ]
    : [
        [1, 1, 0, 1],
        [1, 1, 1, 0],
        [0, 0, 1, 0],
        [1, 1, 1, 1],
      ];
  const n = 4;
  const visited = Array.from({ length: n }, () => Array(n).fill(false));
  const dead = Array.from({ length: n }, () => Array(n).fill(false));
  const rec = new StepRecorder();
  const stack: Array<{ id: string; label: string; detail: string; state: AlgoColorState }> = [];
  let asked = false;

  const snap = (orbR = 0, orbC = 0, won = false) => {
    const cells: Array<{
      row: number;
      col: number;
      kind: "empty" | "wall" | "orb" | "path" | "dead" | "goal";
      state: AlgoColorState;
    }> = [];
    for (let r = 0; r < n; r++) {
      for (let c = 0; c < n; c++) {
        const isWall = blockedPreset[r][c] === 0;
        const isGoal = r === n - 1 && c === n - 1;
        const isOrb = r === orbR && c === orbC;
        const isDead = dead[r][c];
        const isPath = visited[r][c];
        cells.push({
          row: r,
          col: c,
          kind: isWall ? "wall" : isOrb ? "orb" : isDead ? "dead" : isGoal ? "goal" : isPath ? "path" : "empty",
          state: isWall
            ? "default"
            : isOrb
            ? won
              ? "sorted"
              : "active"
            : isDead
            ? "eliminated"
            : isPath
            ? won
              ? "sorted"
              : "swapping"
            : isGoal
            ? "sorted"
            : "default",
        });
      }
    }
    return {
      kind: "recursion-maze" as const,
      variant: "maze" as const,
      boardSize: n,
      callStack: stack.map((f, i) => ({ ...f, state: (i === stack.length - 1 ? "active" : "default") as AlgoColorState })),
      cells,
    };
  };

  rec.push(`Guide glowing orb from (0,0) to golden goal (3,3) while Call Stack tracks every turn.`, lineMap(1, 1, 1, 1), snap(0, 0));

  function walk(r: number, c: number): boolean {
    if (r < 0 || c < 0 || r >= n || c >= n || blockedPreset[r][c] === 0 || visited[r][c]) return false;
    stack.push({ id: `m-${r}-${c}`, label: `solve(${r},${c})`, detail: "explore", state: "active" });
    rec.stackDepth = stack.length;
    visited[r][c] = true;
    rec.comparisons++;

    if (r === n - 1 && c === n - 1) {
      rec.push(`Goal reached at (3,3)! Illuminating golden solution path.`, lineMap(2, 2, 2, 2), snap(r, c, true));
      return true;
    }

    rec.push(`Step into open cell (${r}, ${c}) — push solve(${r},${c}) frame.`, lineMap(4, 4, 4, 4), snap(r, c));

    if (walk(r + 1, c) || walk(r, c + 1)) return true;

    visited[r][c] = false;
    dead[r][c] = true;
    rec.swaps++;
    const predict = !asked
      ? {
          id: `maze-back-${r}-${c}`,
          prompt: `Cell (${r}, ${c}) cannot go Down or Right through blocked walls. What happens next?`,
          options: [
            "Mark dead-end red, unmark path, pop Call Stack & rewind",
            "Jump diagonally across the wall",
          ],
          correctIndex: 0,
          explanation: "Backtracking unwinds from dead ends, clearing the path bit so sibling corridors can try cleanly.",
          xpReward: 15,
        }
      : undefined;
    if (predict) asked = true;

    rec.push(`Dead end at (${r}, ${c})! Turn cell red and rewind Call Stack.`, lineMap(6, 6, 6, 6), snap(r, c), {
      predictQuestion: predict,
    });
    stack.pop();
    rec.stackDepth = stack.length;
    return false;
  }

  walk(0, 0);
  return rec.steps;
}

interface BNode {
  id: string;
  val: number;
  x: number;
  y: number;
  parentId?: string;
  left?: BNode;
  right?: BNode;
}

function buildTreeFromArray(vals: number[]): { root: BNode | null; flat: BNode[] } {
  const flat: BNode[] = [];
  if (!vals.length) return { root: null, flat };
  const nodeMap: Array<BNode | undefined> = [];
  for (let i = 0; i < vals.length; i++) {
    const depth = Math.floor(Math.log2(i + 1));
    const idxInLevel = i - (2 ** depth - 1);
    const totalInLevel = 2 ** depth;
    const width = 6.8 / totalInLevel;
    const x = (idxInLevel - (totalInLevel - 1) / 2) * width;
    const y = 2.4 - depth * 1.45;
    const parentIdx = i > 0 ? Math.floor((i - 1) / 2) : -1;
    const node: BNode = {
      id: `t${i}`,
      val: vals[i],
      x,
      y,
      parentId: parentIdx >= 0 ? `t${parentIdx}` : undefined,
    };
    nodeMap[i] = node;
    flat.push(node);
    if (parentIdx >= 0 && nodeMap[parentIdx]) {
      if (i % 2 === 1) nodeMap[parentIdx]!.left = node;
      else nodeMap[parentIdx]!.right = node;
    }
  }
  return { root: nodeMap[0] || null, flat };
}

export function generateTreeDfs(rawInput: string): AlgoStep[] {
  const lower = rawInput.toLowerCase();
  const mode = lower.includes("preorder") ? "preorder" : lower.includes("postorder") ? "postorder" : "inorder";
  const numsPart = rawInput.split("|").pop() || rawInput;
  const nums = parseNumberList(numsPart.replace(/^[a-zA-Z]+:/, ""), [10, 5, 15, 2, 7, 12, 20], 7);
  const { root, flat } = buildTreeFromArray(nums);
  const rec = new StepRecorder();
  const visitedOrder: number[] = [];
  const stateMap = new Map<string, AlgoColorState>();
  let asked = false;

  const snap = (curId?: string) => ({
    kind: "tree-heap" as const,
    nodes: flat.map((nd) => ({
      id: nd.id,
      value: nd.val,
      x: nd.x,
      y: nd.y,
      parentId: nd.parentId,
      state: nd.id === curId ? ("active" as AlgoColorState) : stateMap.get(nd.id) || "default",
    })),
    syncedTitle: `${mode.toUpperCase()} Output Queue`,
    syncedArray: visitedOrder.map((v) => ({ value: v, state: "sorted" as AlgoColorState })),
  });

  rec.push(
    `Start ${mode.toUpperCase()} DFS traversal from root (${root?.val}).`,
    lineMap(1, 1, 1, 1),
    snap(),
  );

  function walk(node: BNode | undefined) {
    if (!node) return;
    rec.stackDepth++;
    rec.comparisons++;

    if (mode === "preorder") {
      visitedOrder.push(node.val);
      stateMap.set(node.id, "sorted");
      rec.push(`Preorder visit ${node.val} BEFORE recursing left & right.`, lineMap(3, 3, 3, 3), snap(node.id));
    }

    if (node.left) {
      rec.push(`Pulse moves down to left child ${node.left.val} of ${node.val}.`, lineMap(4, 4, 4, 4), snap(node.left.id));
      walk(node.left);
    }

    if (mode === "inorder") {
      const predict =
        !asked && node === root
          ? {
              id: `dfs-in-${node.id}`,
              prompt: `Inorder DFS just finished the entire left subtree of root (${node.val}). What happens next?`,
              options: [
                `Visit root (${node.val}), then recurse into right subtree`,
                "Visit right child first, then root",
              ],
              correctIndex: 0,
              explanation: "Inorder always follows Left → Root → Right, producing sorted order on a valid BST!",
              xpReward: 15,
            }
          : undefined;
      if (predict) asked = true;

      visitedOrder.push(node.val);
      stateMap.set(node.id, "sorted");
      rec.push(`Inorder visit ${node.val} after finishing its left subtree.`, lineMap(5, 5, 5, 5), snap(node.id), {
        predictQuestion: predict,
      });
    }

    if (node.right) {
      rec.push(`Pulse moves down to right child ${node.right.val} of ${node.val}.`, lineMap(6, 6, 6, 6), snap(node.right.id));
      walk(node.right);
    }

    if (mode === "postorder") {
      visitedOrder.push(node.val);
      stateMap.set(node.id, "sorted");
      rec.push(`Postorder visit ${node.val} after both children finished.`, lineMap(7, 7, 7, 7), snap(node.id));
    }
    rec.stackDepth = Math.max(0, rec.stackDepth - 1);
  }

  walk(root || undefined);
  rec.push(`${mode.toUpperCase()} traversal complete: [${visitedOrder.join(", ")}].`, lineMap(8, 7, 8, 8), snap());
  return rec.steps;
}

export function generateLevelZigzag(rawInput: string): AlgoStep[] {
  const nums = parseNumberList(rawInput, [1, 2, 3, 4, 5, 6, 7], 7);
  const { root, flat } = buildTreeFromArray(nums);
  const rec = new StepRecorder();
  const stateMap = new Map<string, AlgoColorState>();
  const out: Array<{ value: number; state: AlgoColorState }> = [];
  let asked = false;

  if (!root) return rec.steps;
  const queue: BNode[] = [root];
  let ltr = true;
  let lvlNum = 0;

  rec.push(
    `Horizontal scanner plane ready for Level-Order Zigzag traversal.`,
    lineMap(1, 1, 1, 1),
    {
      kind: "tree-heap",
      nodes: flat.map((n) => ({
        id: n.id,
        value: n.val,
        x: n.x,
        y: n.y,
        parentId: n.parentId,
        state: "default",
      })),
      scannerPlaneY: 2.8,
      zigzagDir: "L→R",
    },
  );

  while (queue.length > 0) {
    const sz = queue.length;
    const planeY = 2.4 - lvlNum * 1.45;
    const levelNodes: BNode[] = [];
    for (let i = 0; i < sz; i++) {
      const node = queue.shift()!;
      levelNodes.push(node);
      if (node.left) queue.push(node.left);
      if (node.right) queue.push(node.right);
    }
    const ordered = ltr ? levelNodes : [...levelNodes].reverse();
    rec.comparisons += ordered.length;

    const predict =
      !asked && lvlNum === 1 && levelNodes.length > 1
        ? {
            id: `zigzag-lvl-${lvlNum}`,
            prompt: `Level 0 went L→R. Now on Level 1 with nodes [${levelNodes.map((n) => n.val).join(", ")}], which direction does Zigzag output?`,
            options: [
              `Right-to-Left (${[...levelNodes].reverse().map((n) => n.val).join(", ")})`,
              `Left-to-Right (${levelNodes.map((n) => n.val).join(", ")})`,
            ],
            correctIndex: 0,
            explanation: "Zigzag alternates horizontal sweep direction on every level: L→R, then R→L!",
            xpReward: 15,
          }
        : undefined;
    if (predict) asked = true;

    for (const nd of ordered) {
      stateMap.set(nd.id, "sorted");
      out.push({ value: nd.val, state: ltr ? "swapping" : "active" });
    }

    rec.push(
      `Level ${lvlNum} sweep (${ltr ? "L → R" : "R → L"}): [${ordered.map((n) => n.val).join(", ")}].`,
      lineMap(6, 8, 6, 6),
      {
        kind: "tree-heap",
        nodes: flat.map((nd) => ({
          id: nd.id,
          value: nd.val,
          x: nd.x,
          y: nd.y,
          parentId: nd.parentId,
          state: ordered.some((o) => o.id === nd.id) ? "active" : stateMap.get(nd.id) || "default",
        })),
        scannerPlaneY: planeY,
        zigzagDir: ltr ? "L→R" : "R→L",
        syncedTitle: "Zigzag Output Queue",
        syncedArray: out,
      },
      { predictQuestion: predict },
    );

    ltr = !ltr;
    lvlNum++;
  }

  return rec.steps;
}

export function generateBstOps(rawInput: string): AlgoStep[] {
  const { arr, param: insertKey } = parseArrayAndParam(rawInput, [20, 10, 30, 5, 15, 25, 35], 13, 7);
  // Ensure clean BST shape by taking sorted or structured 7-node base
  const sorted = [...arr].slice(0, 7).sort((a, b) => a - b);
  const bstVals =
    sorted.length === 7
      ? [sorted[3], sorted[1], sorted[5], sorted[0], sorted[2], sorted[4], sorted[6]]
      : [20, 10, 30, 5, 15, 25, 35];
  const { root, flat } = buildTreeFromArray(bstVals);
  const rec = new StepRecorder();
  const pathIds = new Set<string>();
  let asked = false;

  const snap = (curId?: string, extraNode?: { id: string; val: number; x: number; y: number; parentId: string }) => ({
    kind: "tree-heap" as const,
    nodes: [
      ...flat.map((nd) => ({
        id: nd.id,
        value: nd.val,
        x: nd.x,
        y: nd.y,
        parentId: nd.parentId,
        state: (nd.id === curId ? "active" : pathIds.has(nd.id) ? "swapping" : "default") as AlgoColorState,
      })),
      ...(extraNode
        ? [
            {
              id: extraNode.id,
              value: extraNode.val,
              x: extraNode.x,
              y: extraNode.y,
              parentId: extraNode.parentId,
              state: "sorted" as AlgoColorState,
              badge: "NEW",
            },
          ]
        : []),
    ],
    syncedTitle: `Inserting ${insertKey}`,
    syncedArray: [
      {
        value: insertKey,
        state: (extraNode ? "sorted" : "active") as AlgoColorState,
        label: extraNode ? "Inserted" : "Routing",
      },
    ],
  });

  rec.push(`Insert key ${insertKey} into Binary Search Tree using left (<) vs. right (>) routing.`, lineMap(1, 1, 1, 1), snap());

  let cur = root;
  let lastParent = root!;
  let goLeft = true;
  while (cur) {
    rec.comparisons++;
    pathIds.add(cur.id);
    const leftChoice = insertKey < cur.val;

    const predict = !asked
      ? {
          id: `bst-${cur.id}`,
          prompt: `At node ${cur.val}, inserting key ${insertKey}. Which subtree does BST route down?`,
          options: [
            `Left subtree (${insertKey} < ${cur.val})`,
            `Right subtree (${insertKey} > ${cur.val})`,
          ],
          correctIndex: leftChoice ? 0 : 1,
          explanation: leftChoice
            ? `Every node in the left subtree is smaller than ${cur.val}, so ${insertKey} branches left.`
            : `Every node in the right subtree is larger than ${cur.val}, so ${insertKey} branches right.`,
          xpReward: 15,
        }
      : undefined;
    if (predict) asked = true;

    rec.push(
      `Compare ${insertKey} vs node ${cur.val} => branch ${leftChoice ? "LEFT (<)" : "RIGHT (>)"}.`,
      lineMap(leftChoice ? 3 : 4, leftChoice ? 3 : 4, leftChoice ? 3 : 4, leftChoice ? 3 : 4),
      snap(cur.id),
      { predictQuestion: predict },
    );
    lastParent = cur;
    goLeft = leftChoice;
    cur = leftChoice ? cur.left || null : cur.right || null;
  }

  rec.swaps++;
  const newX = lastParent.x + (goLeft ? -0.68 : 0.68);
  const newY = lastParent.y - 1.3;
  rec.push(
    `Null slot reached! Attach new leaf node ${insertKey} as ${goLeft ? "left" : "right"} child of ${lastParent.val}.`,
    lineMap(2, 2, 2, 2),
    snap(undefined, { id: "new-leaf", val: insertKey, x: newX, y: newY, parentId: lastParent.id }),
  );
  return rec.steps;
}

export function generateTreeLca(rawInput: string): AlgoStep[] {
  const parts = rawInput.split("|");
  const nums = parseNumberList((parts[0] || "").replace(/^[a-zA-Z]+:/, ""), [3, 5, 1, 6, 2, 0, 8], 7);
  const pVal = Number(parts[1]?.match(/-?\d+/)?.[0] ?? nums[3] ?? 6);
  const qVal = Number(parts[2]?.match(/-?\d+/)?.[0] ?? nums[4] ?? 2);
  const { root, flat } = buildTreeFromArray(nums);
  const rec = new StepRecorder();
  const stateMap = new Map<string, AlgoColorState>();
  const beacons: string[] = flat.filter((n) => n.val === pVal || n.val === qVal).map((n) => n.id);
  let lcaId: string | null = null;
  let asked = false;

  const snap = (curId?: string) => ({
    kind: "tree-heap" as const,
    nodes: flat.map((nd) => ({
      id: nd.id,
      value: nd.val,
      x: nd.x,
      y: nd.y,
      parentId: nd.parentId,
      badge: nd.id === lcaId ? "LCA ✓" : nd.val === pVal ? "p" : nd.val === qVal ? "q" : undefined,
      state: (nd.id === lcaId ? "sorted" : nd.id === curId ? "active" : stateMap.get(nd.id) || "default") as AlgoColorState,
    })),
    dualBeacons: beacons,
  });

  rec.push(`Locate Lowest Common Ancestor of targets p=${pVal} and q=${qVal}.`, lineMap(1, 1, 1, 1), snap());

  function findLca(node: BNode | undefined): BNode | undefined {
    if (!node) return undefined;
    rec.comparisons++;
    rec.stackDepth++;
    stateMap.set(node.id, "swapping");
    rec.push(`Explore subtree rooted at ${node.val}.`, lineMap(1, 1, 1, 1), snap(node.id));

    if (node.val === pVal || node.val === qVal) {
      stateMap.set(node.id, "sorted");
      rec.push(`Beacon found target ${node.val}! Bubble signal upward.`, lineMap(2, 2, 2, 2), snap(node.id));
      rec.stackDepth = Math.max(0, rec.stackDepth - 1);
      return node;
    }

    const left = findLca(node.left);
    const right = findLca(node.right);

    const predict =
      !asked && left && right
        ? {
            id: `lca-${node.id}`,
            prompt: `Node ${node.val} received one target beacon from Left (${left.val}) AND one from Right (${right.val})! What does that mean?`,
            options: [
              `${node.val} IS the Lowest Common Ancestor (LCA)!`,
              "Keep searching deeper below left child",
            ],
            correctIndex: 0,
            explanation: `Because ${pVal} and ${qVal} came from opposite subtrees, ${node.val} is their lowest split ancestor!`,
            xpReward: 15,
          }
        : undefined;
    if (predict) asked = true;

    if (left && right) {
      lcaId = node.id;
      rec.push(
        `Dual beacons meet at node ${node.val}! LCA(${pVal}, ${qVal}) = ${node.val}.`,
        lineMap(5, 5, 5, 5),
        snap(node.id),
        { predictQuestion: predict },
      );
      rec.stackDepth = Math.max(0, rec.stackDepth - 1);
      return node;
    }

    const found = left || right;
    if (!found) stateMap.set(node.id, "eliminated");
    rec.stackDepth = Math.max(0, rec.stackDepth - 1);
    return found;
  }

  findLca(root || undefined);
  return rec.steps;
}
