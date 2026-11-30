import type { AlgoColorState, AlgoStep } from "../types";
import { lineMap, makePedestalItems, parseArrayAndParam, parseNumberList, StepRecorder } from "./shared";

function layoutHeapNodes(
  arr: Array<{ val: number | string; label?: string }>,
  activeIdx = -1,
  swapIdx = -1,
  sortedSet = new Set<number>(),
) {
  return arr.map((item, i) => {
    const depth = Math.floor(Math.log2(i + 1));
    const idxInLevel = i - (2 ** depth - 1);
    const totalInLevel = 2 ** depth;
    const width = 6.4 / totalInLevel;
    const x = (idxInLevel - (totalInLevel - 1) / 2) * width;
    const y = 2.5 - depth * 1.35;
    const parentIdx = i > 0 ? Math.floor((i - 1) / 2) : -1;
    return {
      id: `h${i}`,
      value: item.val,
      badge: item.label,
      x,
      y,
      parentId: parentIdx >= 0 ? `h${parentIdx}` : undefined,
      state: (i === activeIdx || i === swapIdx
        ? "swapping"
        : sortedSet.has(i)
        ? "sorted"
        : "default") as AlgoColorState,
    };
  });
}

function heapifyBubbleUp(arr: number[], startArrLen: number) {
  const rec = new StepRecorder();
  const heap = arr.slice(0, Math.max(2, startArrLen));
  // Ensure existing prefix satisfies min-heap first silently so push animates cleanly
  const buildBase = heap.slice(0, -1).sort((a, b) => a - b);
  const pushed = heap[heap.length - 1];
  const h = [...buildBase, pushed];
  let idx = h.length - 1;
  let asked = false;

  rec.push(
    `Push ${pushed} onto end of Min-Heap (index ${idx}). Prepare Bubble-Up check against parent!`,
    lineMap(1, 1, 1, 1),
    {
      kind: "tree-heap",
      nodes: layoutHeapNodes(h.map((v) => ({ val: v })), idx),
      syncedTitle: "Synced Heap Array [0..n-1]",
      syncedArray: h.map((v, i) => ({ value: v, label: `[${i}]`, state: i === idx ? "active" : "default" })),
    },
  );

  while (idx > 0) {
    const p = Math.floor((idx - 1) / 2);
    rec.comparisons++;
    const shouldSwap = h[idx] < h[p];

    const predict =
      !asked && shouldSwap
        ? {
            id: `heap-up-${idx}`,
            prompt: `New child ${h[idx]} (idx ${idx}) is smaller than parent ${h[p]} (idx ${p}) in a Min-Heap. What happens next?`,
            options: [
              `Swap ${h[idx]} upward with parent ${h[p]} and repeat`,
              "Stop here — children can stay smaller than parents",
            ],
            correctIndex: 0,
            explanation: "Min-Heap rule requires Parent <= Children, so smaller nodes float upward toward root!",
            xpReward: 15,
          }
        : undefined;
    if (predict) asked = true;

    rec.push(
      `Compare child [${idx}]=${h[idx]} with parent [${p}]=${h[p]}.`,
      lineMap(3, 3, 3, 3),
      {
        kind: "tree-heap",
        nodes: layoutHeapNodes(h.map((v) => ({ val: v })), idx, p),
        swapPair: shouldSwap ? [`h${idx}`, `h${p}`] : undefined,
        syncedTitle: "Synced Heap Array",
        syncedArray: h.map((v, i) => ({
          value: v,
          label: `[${i}]`,
          state: i === idx || i === p ? "active" : "default",
        })),
      },
      { predictQuestion: predict },
    );

    if (!shouldSwap) break;

    [h[idx], h[p]] = [h[p], h[idx]];
    rec.swaps++;
    rec.push(
      `Bubble Up! Swap ${h[p]} up to index ${p} (and sink ${h[idx]} down to ${idx}).`,
      lineMap(4, 4, 4, 4),
      {
        kind: "tree-heap",
        nodes: layoutHeapNodes(h.map((v) => ({ val: v })), p, idx),
        swapPair: [`h${p}`, `h${idx}`],
        syncedTitle: "Synced Heap Array",
        syncedArray: h.map((v, i) => ({
          value: v,
          label: `[${i}]`,
          state: i === p || i === idx ? "swapping" : "default",
        })),
      },
    );
    idx = p;
  }

  rec.push(
    `Min-Heap restored! Smallest element ${h[0]} sits securely on top root.`,
    lineMap(6, 6, 6, 6),
    {
      kind: "tree-heap",
      nodes: layoutHeapNodes(h.map((v) => ({ val: v })), -1, -1, new Set([0, idx])),
      syncedTitle: "Synced Heap Array",
      syncedArray: h.map((v, i) => ({ value: v, label: `[${i}]`, state: i === 0 ? "sorted" : "default" })),
    },
  );
  return rec.steps;
}

export function generateHeapBubble(rawInput: string): AlgoStep[] {
  const { arr, param: pushedVal } = parseArrayAndParam(rawInput, [4, 9, 12, 18, 15, 20], 2, 7);
  return heapifyBubbleUp([...arr, pushedVal], arr.length + 1);
}

export function generateKthLargest(rawInput: string): AlgoStep[] {
  const { arr: nums, param } = parseArrayAndParam(rawInput, [3, 2, 1, 5, 6, 4], 2, 8);
  const k = Math.max(1, Math.min(param, nums.length));
  const rec = new StepRecorder();
  const heap: number[] = [];
  let asked = false;

  const pushMin = (val: number) => {
    heap.push(val);
    let i = heap.length - 1;
    while (i > 0) {
      const p = Math.floor((i - 1) / 2);
      if (heap[i] < heap[p]) {
        [heap[i], heap[p]] = [heap[p], heap[i]];
        i = p;
      } else break;
    }
  };

  const popMin = () => {
    const out = heap[0];
    const last = heap.pop()!;
    if (heap.length > 0) {
      heap[0] = last;
      let i = 0;
      while (true) {
        const l = 2 * i + 1;
        const r = 2 * i + 2;
        let sm = i;
        if (l < heap.length && heap[l] < heap[sm]) sm = l;
        if (r < heap.length && heap[r] < heap[sm]) sm = r;
        if (sm === i) break;
        [heap[i], heap[sm]] = [heap[sm], heap[i]];
        i = sm;
      }
    }
    return out;
  };

  rec.push(
    `Find #${k} Largest in [${nums.join(", ")}] using a size-${k} Min-Heap.`,
    lineMap(1, 1, 1, 1),
    {
      kind: "tree-heap",
      nodes: [],
      syncedTitle: "Input Stream",
      syncedArray: nums.map((v) => ({ value: v, state: "default" })),
    },
  );

  for (let i = 0; i < nums.length; i++) {
    const x = nums[i];
    pushMin(x);
    rec.comparisons++;
    rec.swaps++;

    const overSize = heap.length > k;
    const predict =
      !asked && overSize
        ? {
            id: `kth-${i}`,
            prompt: `Min-Heap grew to size ${heap.length} (> k=${k}). Why do we pop the ROOT (${heap[0]}) instead of the largest value?`,
            options: [
              `Evicting the smallest root keeps the ${k} LARGEST elements alive, so the root is the Kth largest!`,
              "Because popping max would keep sorting ascending",
            ],
            correctIndex: 0,
            explanation: `Keeping size <= k and popping the smallest at root leaves the top k largest inside the heap, putting Kth largest right at root[0]!`,
            xpReward: 15,
          }
        : undefined;
    if (predict) asked = true;

    let poppedVal: number | null = null;
    if (overSize) {
      poppedVal = popMin();
      rec.swaps++;
    }

    rec.push(
      poppedVal !== null
        ? `Push ${x}, heap exceeded k=${k} => pop smallest root (${poppedVal}). Current Kth candidate = ${heap[0]}.`
        : `Push ${x} into Min-Heap (size ${heap.length}/${k}). Root = ${heap[0]}.`,
      lineMap(overSize ? 4 : 3, overSize ? 4 : 3, overSize ? 4 : 3, overSize ? 4 : 3),
      {
        kind: "tree-heap",
        nodes: layoutHeapNodes(heap.map((v) => ({ val: v })), 0, -1, new Set([0])),
        syncedTitle: "Stream Progress",
        syncedArray: nums.map((v, idx) => ({
          value: v,
          state: idx === i ? "active" : idx < i ? "sorted" : "default",
        })),
      },
      { note: poppedVal !== null ? `Evicted ${poppedVal}` : undefined, predictQuestion: predict },
    );
  }

  rec.push(
    `Stream finished! Root of size-${k} Min-Heap is ${heap[0]} => ${k}th largest element!`,
    lineMap(6, 5, 6, 6),
    {
      kind: "tree-heap",
      nodes: layoutHeapNodes(heap.map((v, idx) => ({ val: v, label: idx === 0 ? `#${k} Max` : undefined })), -1, -1, new Set([0])),
      syncedTitle: "Top K Survivors",
      syncedArray: heap.map((v, i) => ({ value: v, state: i === 0 ? "sorted" : "swapping" })),
    },
  );
  return rec.steps;
}

export function generateTopKFrequent(rawInput: string): AlgoStep[] {
  const { arr: nums, param } = parseArrayAndParam(rawInput, [1, 1, 1, 2, 2, 3, 4, 4, 4, 4], 2, 12);
  const k = Math.max(1, Math.min(param, 4));
  const freqMap = new Map<number, number>();
  for (const x of nums) freqMap.set(x, (freqMap.get(x) || 0) + 1);
  const entries = [...freqMap.entries()];
  const rec = new StepRecorder();
  const pq: Array<{ val: number; cnt: number }> = [];
  let asked = false;

  rec.push(
    `Counted frequencies: ${entries.map(([v, c]) => `${v}:${c}x`).join(", ")}. Now keep top k=${k} in Min-Heap by count.`,
    lineMap(1, 1, 1, 1),
    {
      kind: "tree-heap",
      nodes: [],
      syncedTitle: "Frequencies [value:count]",
      syncedArray: entries.map(([v, c]) => ({ value: `${v} (${c}x)`, state: "default" })),
    },
  );

  for (let i = 0; i < entries.length; i++) {
    const [val, cnt] = entries[i];
    pq.push({ val, cnt });
    pq.sort((a, b) => a.cnt - b.cnt);
    rec.comparisons++;
    let evicted: { val: number; cnt: number } | null = null;
    if (pq.length > k) {
      evicted = pq.shift()!;
      rec.swaps++;
    }

    const predict =
      !asked && evicted
        ? {
            id: `topk-${i}`,
            prompt: `Heap has ${k + 1} items ordered by frequency count. Which element gets popped?`,
            options: [
              `Lowest-frequency item (${evicted.val} with ${evicted.cnt}x)`,
              `Highest-frequency item (${pq[pq.length - 1].val} with ${pq[pq.length - 1].cnt}x)`,
            ],
            correctIndex: 0,
            explanation: "A Min-Heap keyed on frequency evicts the rarest item so only the k most frequent stay!",
            xpReward: 15,
          }
        : undefined;
    if (predict) asked = true;

    rec.push(
      evicted
        ? `Push (${val}: ${cnt}x), pop lowest count (${evicted.val}: ${evicted.cnt}x).`
        : `Push (${val}: ${cnt}x) into frequency heap.`,
      lineMap(5, 4, 5, 5),
      {
        kind: "tree-heap",
        nodes: layoutHeapNodes(
          pq.map((item) => ({ val: `${item.val}`, label: `${item.cnt}x` })),
          0,
          -1,
          new Set(pq.map((_, idx) => idx)),
        ),
        syncedTitle: "Frequencies Processed",
        syncedArray: entries.map(([v, c], idx) => ({
          value: `${v}:${c}x`,
          state: idx <= i ? "sorted" : "default",
        })),
      },
      { predictQuestion: predict },
    );
  }

  rec.push(
    `Top ${k} most frequent elements: [${pq.map((p) => p.val).join(", ")}].`,
    lineMap(6, 5, 6, 6),
    {
      kind: "tree-heap",
      nodes: layoutHeapNodes(pq.map((p) => ({ val: p.val, label: `${p.cnt}x ✓` })), -1, -1, new Set(pq.map((_, idx) => idx))),
      syncedTitle: `Top ${k} Frequent Output`,
      syncedArray: pq.map((p) => ({ value: p.val, label: `${p.cnt}x`, state: "sorted" })),
    },
  );
  return rec.steps;
}

export function generateBubbleSort(rawInput: string): AlgoStep[] {
  const arr = parseNumberList(rawInput, [34, 18, 52, 11, 45, 26, 9], 9);
  const n = arr.length;
  const rec = new StepRecorder();
  const sortedFrom = new Set<number>();
  let asked = false;

  rec.push(`Bubble Sort on [${arr.join(", ")}]: swap adjacent bars left-to-right so max floats right.`, lineMap(1, 1, 1, 1), {
    kind: "pedestals",
    mode: "bars",
    items: makePedestalItems(arr),
    pointers: [],
  });

  for (let i = 0; i < n - 1; i++) {
    let swappedInPass = false;
    for (let j = 0; j < n - i - 1; j++) {
      rec.comparisons++;
      const needSwap = arr[j] > arr[j + 1];

      const predict =
        !asked && needSwap && i === 0
          ? {
              id: `bubble-${i}-${j}`,
              prompt: `Comparing adjacent bars ${arr[j]} (idx ${j}) and ${arr[j + 1]} (idx ${j + 1}). What happens next?`,
              options: [`Lift & swap ${arr[j]} and ${arr[j + 1]} because ${arr[j]} > ${arr[j + 1]}`, "Keep order unchanged"],
              correctIndex: 0,
              explanation: `${arr[j]} > ${arr[j + 1]}, so Bubble Sort swaps them to float larger bars rightward.`,
              xpReward: 15,
            }
          : undefined;
      if (predict) asked = true;

      if (needSwap) {
        [arr[j], arr[j + 1]] = [arr[j + 1], arr[j]];
        swappedInPass = true;
        rec.swaps++;
        rec.push(
          `${arr[j + 1]} > ${arr[j]}: lift & swap adjacent bars at [${j}, ${j + 1}].`,
          lineMap(4, 4, 4, 4),
          {
            kind: "pedestals",
            mode: "bars",
            items: makePedestalItems(
              arr,
              arr.map((_, k) => (sortedFrom.has(k) ? "sorted" : k === j || k === j + 1 ? "swapping" : "default")),
              { [j]: { yLift: 0.4 }, [j + 1]: { yLift: 0.4 } },
            ),
            pointers: [{ label: "j", index: j, color: "active" }],
            comparePair: [j, j + 1],
          },
          { predictQuestion: predict },
        );
      } else {
        rec.push(
          `${arr[j]} <= ${arr[j + 1]}: already ordered, step right.`,
          lineMap(3, 3, 3, 3),
          {
            kind: "pedestals",
            mode: "bars",
            items: makePedestalItems(
              arr,
              arr.map((_, k) => (sortedFrom.has(k) ? "sorted" : k === j || k === j + 1 ? "active" : "default")),
            ),
            pointers: [{ label: "j", index: j, color: "active" }],
            comparePair: [j, j + 1],
          },
        );
      }
    }
    sortedFrom.add(n - 1 - i);
    if (!swappedInPass) break;
  }

  rec.push(
    `Bubble Sort complete! Sorted: [${arr.join(", ")}].`,
    lineMap(7, 5, 7, 7),
    {
      kind: "pedestals",
      mode: "bars",
      items: makePedestalItems(arr, arr.map(() => "sorted")),
      pointers: [],
    },
  );
  return rec.steps;
}

export function generateInsertionSort(rawInput: string): AlgoStep[] {
  const arr = parseNumberList(rawInput, [29, 14, 47, 8, 36, 21], 9);
  const rec = new StepRecorder();
  let asked = false;

  rec.push(`Insertion Sort builds a sorted left prefix one bar at a time.`, lineMap(1, 1, 1, 1), {
    kind: "pedestals",
    mode: "bars",
    items: makePedestalItems(arr, arr.map((_, k) => (k === 0 ? "sorted" : "default"))),
    pointers: [{ label: "sorted", index: 0, color: "sorted" }],
  });

  for (let i = 1; i < arr.length; i++) {
    const key = arr[i];
    let j = i - 1;
    rec.comparisons++;

    const predict =
      !asked && j >= 0 && arr[j] > key
        ? {
            id: `ins-${i}`,
            prompt: `Lifting key bar ${key} from index ${i}. Since left bar ${arr[j]} > ${key}, what happens?`,
            options: [
              `Shift ${arr[j]} rightward to make room, and continue checking left`,
              `Swap ${key} directly to index 0 ignoring middle bars`,
            ],
            correctIndex: 0,
            explanation: "Insertion sort shifts all sorted bars > key one slot rightward to slide key into its exact sorted position!",
            xpReward: 15,
          }
        : undefined;
    if (predict) asked = true;

    rec.push(
      `Pick up key bar arr[${i}] = ${key}. Compare backward into sorted prefix [0..${i - 1}].`,
      lineMap(2, 2, 2, 2),
      {
        kind: "pedestals",
        mode: "bars",
        items: makePedestalItems(
          arr,
          arr.map((_, k) => (k === i ? "active" : k < i ? "sorted" : "default")),
          { [i]: { yLift: 0.6 } },
        ),
        pointers: [{ label: `key=${key}`, index: i, color: "active" }],
      },
      { predictQuestion: predict },
    );

    while (j >= 0 && arr[j] > key) {
      rec.comparisons++;
      rec.swaps++;
      arr[j + 1] = arr[j];
      arr[j] = key;
      rec.push(
        `Shift ${arr[j + 1]} right to slot ${j + 1} as key ${key} glides left to index ${j}.`,
        lineMap(4, 4, 4, 4),
        {
          kind: "pedestals",
          mode: "bars",
          items: makePedestalItems(
            arr,
            arr.map((_, k) => (k === j ? "swapping" : k <= i ? "sorted" : "default")),
            { [j]: { yLift: 0.55 } },
          ),
          pointers: [{ label: "j", index: j, color: "swapping" }],
        },
      );
      j--;
    }
  }

  rec.push(`Insertion Sort complete! [${arr.join(", ")}].`, lineMap(7, 6, 7, 7), {
    kind: "pedestals",
    mode: "bars",
    items: makePedestalItems(arr, arr.map(() => "sorted")),
    pointers: [],
  });
  return rec.steps;
}

export function generateMergeSort(rawInput: string): AlgoStep[] {
  const arr = parseNumberList(rawInput, [38, 27, 43, 3, 9, 82, 10], 8);
  const rec = new StepRecorder();
  let asked = false;

  rec.push(
    `Merge Sort (Divide & Conquer): split onto elevated platforms, then zip halves together cleanly.`,
    lineMap(1, 1, 1, 1),
    { kind: "pedestals", mode: "bars", items: makePedestalItems(arr), pointers: [] },
  );

  function mergeSort(l: number, r: number, depth: number) {
    rec.stackDepth = depth;
    if (l >= r) return;
    const mid = Math.floor((l + r) / 2);

    const splitExtras: Record<number, { yLift?: number; zOffset?: number }> = {};
    for (let k = l; k <= r; k++) {
      splitExtras[k] = { yLift: Math.min(1.0, depth * 0.25), zOffset: k <= mid ? -0.45 : 0.45 };
    }

    rec.push(
      `Split [${l}..${r}] at mid=${mid} onto sub-platforms (left [${l}..${mid}], right [${mid + 1}..${r}]).`,
      lineMap(3, 3, 3, 3),
      {
        kind: "pedestals",
        mode: "bars",
        items: makePedestalItems(
          arr,
          arr.map((_, i) => (i >= l && i <= mid ? "active" : i > mid && i <= r ? "swapping" : "default")),
          splitExtras,
        ),
        pointers: [
          { label: "L", index: l, color: "active" },
          { label: "Mid", index: mid, color: "swapping" },
          { label: "R", index: r, color: "active" },
        ],
      },
    );

    mergeSort(l, mid, depth + 1);
    mergeSort(mid + 1, r, depth + 1);

    // Merge [l..mid] and [mid+1..r]
    const leftSlice = arr.slice(l, mid + 1);
    const rightSlice = arr.slice(mid + 1, r + 1);
    let i = 0;
    let j = 0;
    let k = l;
    while (i < leftSlice.length && j < rightSlice.length) {
      rec.comparisons++;
      rec.swaps++;
      if (leftSlice[i] <= rightSlice[j]) {
        arr[k++] = leftSlice[i++];
      } else {
        arr[k++] = rightSlice[j++];
      }
    }
    while (i < leftSlice.length) {
      arr[k++] = leftSlice[i++];
      rec.swaps++;
    }
    while (j < rightSlice.length) {
      arr[k++] = rightSlice[j++];
      rec.swaps++;
    }

    const predict =
      !asked && depth === 1
        ? {
            id: `ms-merge-${l}-${r}`,
            prompt: `Left & right halves of [${l}..${r}] are individually sorted. How long does zipping them together take?`,
            options: [
              "Linear O(r - l + 1) using two pointers from left & right halves",
              "Quadratic O(n²) nested swaps",
            ],
            correctIndex: 0,
            explanation: "Because each half is already sorted, a single two-pointer pass merges them cleanly in linear O(n) per level!",
            xpReward: 15,
          }
        : undefined;
    if (predict) asked = true;

    rec.push(
      `Merged [${l}..${r}] back down cleanly: [${arr.slice(l, r + 1).join(", ")}].`,
      lineMap(5, 5, 5, 5),
      {
        kind: "pedestals",
        mode: "bars",
        items: makePedestalItems(
          arr,
          arr.map((_, idx) => (idx >= l && idx <= r ? "sorted" : "default")),
        ),
        pointers: [
          { label: "L", index: l, color: "sorted" },
          { label: "R", index: r, color: "sorted" },
        ],
      },
      { predictQuestion: predict },
    );
  }

  mergeSort(0, arr.length - 1, 1);
  return rec.steps;
}

export function generateQuickSort(rawInput: string): AlgoStep[] {
  const arr = parseNumberList(rawInput, [32, 12, 48, 8, 24, 55, 20], 9);
  const rec = new StepRecorder();
  const locked = new Set<number>();
  let asked = false;

  rec.push(
    `Quick Sort: choose a Pivot Laser, partition smaller bars left and larger bars right.`,
    lineMap(1, 1, 1, 1),
    { kind: "pedestals", mode: "bars", items: makePedestalItems(arr), pointers: [] },
  );

  function qs(l: number, r: number, depth: number) {
    rec.stackDepth = depth;
    if (l > r) return;
    if (l === r) {
      locked.add(l);
      return;
    }

    const pivot = arr[r];
    let i = l - 1;
    const maxArrVal = Math.max(...arr.map(Math.abs), 1);
    const pivotScale = 0.45 + (Math.abs(pivot) / maxArrVal) * 1.45;

    rec.push(
      `Activate Pivot Laser at arr[${r}] = ${pivot} for range [${l}..${r}].`,
      lineMap(2, 2, 2, 2),
      {
        kind: "pedestals",
        mode: "bars",
        items: makePedestalItems(
          arr,
          arr.map((_, idx) => (locked.has(idx) ? "sorted" : idx === r ? "active" : "default")),
        ),
        pointers: [{ label: `Pivot=${pivot}`, index: r, color: "active" }],
        pivotThreshold: pivotScale,
      },
    );

    for (let j = l; j < r; j++) {
      rec.comparisons++;
      if (arr[j] < pivot) {
        i++;
        if (i !== j) {
          [arr[i], arr[j]] = [arr[j], arr[i]];
          rec.swaps++;
        }
        rec.push(
          `${arr[i]} < Pivot (${pivot}): swap into left zone index ${i}.`,
          lineMap(4, 4, 4, 4),
          {
            kind: "pedestals",
            mode: "bars",
            items: makePedestalItems(
              arr,
              arr.map((_, idx) =>
                locked.has(idx) ? "sorted" : idx === r ? "active" : idx === i || idx === j ? "swapping" : "default",
              ),
              { [i]: { yLift: 0.35 } },
            ),
            pointers: [
              { label: "i", index: i, color: "swapping" },
              { label: "j", index: j, color: "default" },
              { label: "Pivot", index: r, color: "active" },
            ],
            pivotThreshold: pivotScale,
          },
        );
      }
    }

    const pivotPos = i + 1;
    const predict =
      !asked && depth === 1
        ? {
            id: `qs-piv-${l}-${r}`,
            prompt: `All bars < ${pivot} are now to index ${i}. Where does Pivot (${pivot}) snap into its permanent sorted spot?`,
            options: [`Index ${pivotPos} (right after the < pivot boundary)`, "Index 0 always"],
            correctIndex: 0,
            explanation: `Swapping Pivot with index i+1 (${pivotPos}) locks Pivot permanently: left <= Pivot <= right!`,
            xpReward: 15,
          }
        : undefined;
    if (predict) asked = true;

    [arr[pivotPos], arr[r]] = [arr[r], arr[pivotPos]];
    rec.swaps++;
    locked.add(pivotPos);

    rec.push(
      `Lock Pivot ${pivot} permanently at index ${pivotPos}! Recurse on [${l}..${pivotPos - 1}] and [${pivotPos + 1}..${r}].`,
      lineMap(6, 5, 6, 6),
      {
        kind: "pedestals",
        mode: "bars",
        items: makePedestalItems(
          arr,
          arr.map((_, idx) => (locked.has(idx) ? "sorted" : "default")),
        ),
        pointers: [{ label: `Locked ${pivot}`, index: pivotPos, color: "sorted" }],
      },
      { predictQuestion: predict },
    );

    qs(l, pivotPos - 1, depth + 1);
    qs(pivotPos + 1, r, depth + 1);
  }

  qs(0, arr.length - 1, 1);
  rec.push(`Quick Sort complete! [${arr.join(", ")}].`, lineMap(6, 6, 6, 6), {
    kind: "pedestals",
    mode: "bars",
    items: makePedestalItems(arr, arr.map(() => "sorted")),
    pointers: [],
  });
  return rec.steps;
}
