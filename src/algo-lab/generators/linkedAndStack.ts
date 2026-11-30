import type { AlgoColorState, AlgoStep } from "../types";
import { lineMap, parseArrayAndParam, parseNumberList, StepRecorder } from "./shared";

export function generateReverseLinkedList(rawInput: string): AlgoStep[] {
  const vals = parseNumberList(rawInput, [10, 20, 30, 40, 50], 7);
  const rec = new StepRecorder();
  const n = vals.length;
  const xPos = (i: number) => (i - (n - 1) / 2) * 2.1;

  // nextPtr[i] points forward initially
  const nextPtr: Array<number | null> = vals.map((_, i) => (i + 1 < n ? i + 1 : null));

  const buildScene = (
    prevIdx: number | null,
    currIdx: number | null,
    nextIdx: number | null,
    reversingLink?: number,
    allDone = false,
  ) => ({
    kind: "linked-list" as const,
    pods: vals.map((v, i) => {
      const state: AlgoColorState = allDone
        ? "sorted"
        : i === currIdx
        ? "active"
        : i === nextIdx
        ? "swapping"
        : prevIdx !== null && i <= prevIdx
        ? "sorted"
        : "default";
      return { id: `p${i}`, value: v, x: xPos(i), z: 0, state };
    }),
    links: nextPtr
      .map((to, from) =>
        to === null
          ? null
          : {
              fromId: `p${from}`,
              toId: `p${to}`,
              reversed: to < from,
              state: (from === reversingLink ? "swapping" : to < from ? "sorted" : "default") as AlgoColorState,
            },
      )
      .filter((x): x is NonNullable<typeof x> => Boolean(x)),
    drones: [
      { label: "prev", targetId: prevIdx !== null ? `p${prevIdx}` : null, color: "sorted" as AlgoColorState },
      { label: "curr", targetId: currIdx !== null ? `p${currIdx}` : null, color: "active" as AlgoColorState },
      { label: "next", targetId: nextIdx !== null ? `p${nextIdx}` : null, color: "swapping" as AlgoColorState },
    ],
  });

  rec.push(
    `Initialize prev = null, curr = head (${vals[0]}). Each pod links forward.`,
    lineMap(1, 1, 1, 1),
    buildScene(null, 0, null),
  );

  let prev: number | null = null;
  let curr: number | null = 0;
  let asked = false;

  while (curr !== null) {
    const nxt: number | null = curr + 1 < n ? curr + 1 : null;
    rec.comparisons++;

    const predict =
      !asked && nxt !== null
        ? {
            id: `rev-ll-${curr}`,
            prompt: `Before snapping curr (${vals[curr]})'s tether backward to prev, why MUST we save nxt = curr.next (${vals[nxt]}) first?`,
            options: [
              "Otherwise redirecting curr.next drops our reference to the rest of the list!",
              "Because prev needs to point forward immediately",
              "Just to increment the counter",
            ],
            correctIndex: 0,
            explanation: "Storing nxt before flipping curr.next prevents losing access to the remaining nodes.",
            xpReward: 15,
          }
        : undefined;
    if (predict) asked = true;

    rec.push(
      `Save next = ${nxt !== null ? vals[nxt] : "null"} before detaching curr (${vals[curr]}) tether.`,
      lineMap(3, 3, 3, 3),
      buildScene(prev, curr, nxt),
      { predictQuestion: predict },
    );

    nextPtr[curr] = prev;
    rec.swaps++;

    rec.push(
      `Flip tether: node ${vals[curr]} now snaps backward toward ${prev !== null ? vals[prev] : "null"}!`,
      lineMap(4, 4, 4, 4),
      buildScene(prev, curr, nxt, curr),
    );

    prev = curr;
    curr = nxt;
    rec.push(
      `Advance drones: prev → ${vals[prev]}, curr → ${curr !== null ? vals[curr] : "null"}.`,
      lineMap(5, 5, 5, 5),
      buildScene(prev, curr, null),
    );
  }

  rec.push(
    `Reversal complete! New head is ${prev !== null ? vals[prev] : "null"}.`,
    lineMap(7, 6, 7, 7),
    buildScene(prev, null, null, undefined, true),
  );
  return rec.steps;
}

export function generateFloydCycle(rawInput: string): AlgoStep[] {
  const { arr: vals, param: rawCycleAt } = parseArrayAndParam(rawInput, [1, 2, 3, 4, 5, 6], 2, 8);
  const n = vals.length;
  const cycleTarget = rawCycleAt < 0 ? -1 : rawCycleAt % Math.max(1, n - 1);
  const rec = new StepRecorder();

  const nextOf = (i: number): number | null => {
    if (i + 1 < n) return i + 1;
    return cycleTarget >= 0 ? cycleTarget : null;
  };

  // Layout cycle nodes in a clean 3D loop if cyclic, or straight line if acyclic
  const podsLayout = vals.map((v, i) => {
    if (cycleTarget < 0 || i < cycleTarget) {
      return { id: `c${i}`, value: v, x: -4.2 + i * 1.5, z: 0 };
    }
    const loopLen = n - cycleTarget;
    const idxInLoop = i - cycleTarget;
    const angle = (idxInLoop / loopLen) * Math.PI * 2 - Math.PI / 2;
    const radius = 2.0;
    const centerOffset = cycleTarget * 1.3 - 1.5;
    return {
      id: `c${i}`,
      value: v,
      x: centerOffset + Math.cos(angle) * radius,
      z: Math.sin(angle) * radius,
    };
  });

  const buildScene = (slow: number | null, fast: number | null, met = false) => {
    const links: Array<{ fromId: string; toId: string; state: AlgoColorState }> = [];
    for (let i = 0; i < n; i++) {
      const nxt = nextOf(i);
      if (nxt !== null) {
        links.push({
          fromId: `c${i}`,
          toId: `c${nxt}`,
          state: met ? "sorted" : i === slow || i === fast ? "active" : "default",
        });
      }
    }
    return {
      kind: "linked-list" as const,
      isCycleTrack: cycleTarget >= 0,
      pods: podsLayout.map((p, i) => ({
        ...p,
        state: (met && i === slow
          ? "sorted"
          : i === slow && i === fast
          ? "active"
          : i === slow
          ? "swapping"
          : i === fast
          ? "active"
          : "default") as AlgoColorState,
      })),
      links,
      drones: [
        { label: "Tortoise 1x", targetId: slow !== null ? `c${slow}` : null, color: "swapping" as AlgoColorState },
        { label: "Hare 2x", targetId: fast !== null ? `c${fast}` : null, color: "active" as AlgoColorState },
      ],
    };
  };

  let slow: number | null = 0;
  let fast: number | null = 0;
  let asked = false;

  rec.push(
    `Launch Tortoise (1 step/turn) and Hare (2 steps/turn) from head node ${vals[0]}.`,
    lineMap(1, 1, 1, 1),
    buildScene(slow, fast),
  );

  for (let step = 0; step < 14; step++) {
    const f1: number | null = fast !== null ? nextOf(fast) : null;
    const f2: number | null = f1 !== null ? nextOf(f1) : null;
    if (fast === null || f1 === null || slow === null) break;

    slow = nextOf(slow);
    fast = f2;
    rec.comparisons++;

    const collided = slow !== null && slow === fast;
    const predict =
      !asked && step === 1
        ? {
            id: `floyd-${step}`,
            prompt: "Why does Hare (2x speed) guarantee catching Tortoise (1x speed) if a cycle exists?",
            options: [
              "Inside a loop, Hare closes the gap by 1 node every step so it can never jump over Tortoise",
              "Because Hare runs backwards occasionally",
              "Only works when cycle length is even",
            ],
            correctIndex: 0,
            explanation: "Each step reduces distance (Hare→Tortoise) by exactly +2 - 1 = 1 node until distance hits 0.",
            xpReward: 15,
          }
        : undefined;
    if (predict) asked = true;

    rec.push(
      collided
        ? `Collision at node ${vals[slow!]}! Tortoise and Hare meet — cycle confirmed in O(1) space!`
        : `Tortoise steps to ${slow !== null ? vals[slow] : "null"}, Hare leaps 2x to ${fast !== null ? vals[fast] : "null"}.`,
      lineMap(collided ? 5 : 4, collided ? 5 : 4, collided ? 5 : 4, collided ? 5 : 4),
      buildScene(slow, fast, collided),
      { predictQuestion: predict },
    );

    if (collided) return rec.steps;
  }

  rec.push(
    `Hare reached null — no cycle exists in this Linked List!`,
    lineMap(7, 6, 7, 7),
    buildScene(slow, null),
  );
  return rec.steps;
}

export function generateMergeTwoLists(rawInput: string): AlgoStep[] {
  const parts = rawInput.split("|");
  const l1 = parseNumberList((parts[0] || "").replace(/^[a-zA-Z0-9]+:/, ""), [1, 4, 7], 5).sort(
    (a, b) => a - b,
  );
  const l2 = parseNumberList((parts[1] || "").replace(/^[a-zA-Z0-9]+:/, ""), [2, 3, 6, 9], 5).sort(
    (a, b) => a - b,
  );
  const rec = new StepRecorder();
  let i = 0;
  let j = 0;
  const merged: Array<{ origin: "A" | "B"; idx: number; val: number }> = [];
  let asked = false;

  const buildScene = (picking?: "A" | "B") => {
    const pods = [
      ...l1.map((v, idx) => {
        const mergedIdx = merged.findIndex((m) => m.origin === "A" && m.idx === idx);
        return {
          id: `A${idx}`,
          value: v,
          x: mergedIdx >= 0 ? -4.2 + mergedIdx * 1.4 : -3.8 + idx * 1.5,
          z: mergedIdx >= 0 ? 0 : -1.5,
          state: (mergedIdx >= 0 ? "sorted" : idx === i && picking === "A" ? "swapping" : idx === i ? "active" : "default") as AlgoColorState,
        };
      }),
      ...l2.map((v, idx) => {
        const mergedIdx = merged.findIndex((m) => m.origin === "B" && m.idx === idx);
        return {
          id: `B${idx}`,
          value: v,
          x: mergedIdx >= 0 ? -4.2 + mergedIdx * 1.4 : -3.8 + idx * 1.5,
          z: mergedIdx >= 0 ? 0 : 1.5,
          state: (mergedIdx >= 0 ? "sorted" : idx === j && picking === "B" ? "swapping" : idx === j ? "active" : "default") as AlgoColorState,
        };
      }),
    ];
    const links: Array<{ fromId: string; toId: string; state: AlgoColorState }> = [];
    for (let k = 0; k + 1 < merged.length; k++) {
      links.push({
        fromId: `${merged[k].origin}${merged[k].idx}`,
        toId: `${merged[k + 1].origin}${merged[k + 1].idx}`,
        state: "sorted",
      });
    }
    return {
      kind: "linked-list" as const,
      pods,
      links,
      drones: [
        { label: "L1", targetId: i < l1.length ? `A${i}` : null, color: "active" as AlgoColorState },
        { label: "L2", targetId: j < l2.length ? `B${j}` : null, color: "swapping" as AlgoColorState },
      ],
    };
  };

  rec.push(
    `Splice sorted lists L1 [${l1.join(",")}] and L2 [${l2.join(",")}] onto unified center chain.`,
    lineMap(1, 1, 1, 1),
    buildScene(),
  );

  while (i < l1.length && j < l2.length) {
    rec.comparisons++;
    const pickA = l1[i] <= l2[j];
    const predict = !asked
      ? {
          id: `merge-ll-${i}-${j}`,
          prompt: `L1 points to ${l1[i]} and L2 points to ${l2[j]}. Which pod splices next onto tail.next?`,
          options: [`L1 pod (${l1[i]})`, `L2 pod (${l2[j]})`],
          correctIndex: pickA ? 0 : 1,
          explanation: `Always splice the smaller head value (${Math.min(l1[i], l2[j])}) to preserve sorted order in O(1) extra space.`,
          xpReward: 15,
        }
      : undefined;
    if (predict) asked = true;

    if (pickA) {
      merged.push({ origin: "A", idx: i, val: l1[i] });
      rec.swaps++;
      rec.push(`L1 (${l1[i]}) <= L2 (${l2[j]}): attach L1 pod to tail.`, lineMap(3, 3, 3, 3), buildScene("A"), {
        predictQuestion: predict,
      });
      i++;
    } else {
      merged.push({ origin: "B", idx: j, val: l2[j] });
      rec.swaps++;
      rec.push(`L2 (${l2[j]}) < L1 (${l1[i]}): attach L2 pod to tail.`, lineMap(4, 4, 4, 4), buildScene("B"), {
        predictQuestion: predict,
      });
      j++;
    }
  }

  while (i < l1.length) {
    merged.push({ origin: "A", idx: i, val: l1[i] });
    i++;
  }
  while (j < l2.length) {
    merged.push({ origin: "B", idx: j, val: l2[j] });
    j++;
  }

  rec.push(
    `Attached remaining tail pods => merged list: [${merged.map((m) => m.val).join(" → ")}].`,
    lineMap(7, 7, 7, 7),
    buildScene(),
  );
  return rec.steps;
}

export function generateValidParentheses(rawInput: string): AlgoStep[] {
  const cleaned = rawInput.replace(/[^()[\]{}]/g, "").slice(0, 12) || "({[]})()";
  const chars = [...cleaned];
  const pairs: Record<string, string> = { ")": "(", "]": "[", "}": "{" };
  const st: Array<{ id: string; value: string; state: AlgoColorState }> = [];
  const rec = new StepRecorder();
  let asked = false;

  const makeItems = (cursor: number) =>
    chars.map((c, idx) => ({
      value: c,
      state: (idx < cursor ? "sorted" : idx === cursor ? "active" : "default") as AlgoColorState,
    }));

  rec.push(
    `Open vertical LIFO glass cylinder for bracket sequence "${cleaned}".`,
    lineMap(1, 1, 1, 1),
    { kind: "stack-queue", variant: "stack", inputItems: makeItems(-1), inputCursor: 0, container: [], output: [] },
  );

  for (let i = 0; i < chars.length; i++) {
    const ch = chars[i];
    rec.comparisons++;
    if ("([{".includes(ch)) {
      st.push({ id: `br-${i}`, value: ch, state: "swapping" });
      rec.swaps++;
      rec.stackDepth = st.length;
      rec.push(
        `Opening bracket '${ch}' drops onto Stack top (height ${st.length}).`,
        lineMap(3, 3, 3, 3),
        {
          kind: "stack-queue",
          variant: "stack",
          inputItems: makeItems(i),
          inputCursor: i,
          container: st.map((x, idx) => ({ ...x, state: idx === st.length - 1 ? "active" : "default" })),
          output: [],
        },
      );
    } else {
      const top = st.at(-1);
      const matches = Boolean(top && top.value === pairs[ch]);
      const predict =
        !asked && st.length > 0
          ? {
              id: `paren-${i}`,
              prompt: `Closing '${ch}' meets stack top '${top?.value}'. Does it annihilate or fail?`,
              options: [
                `Matches '${pairs[ch]}'! Pop top & annihilate pair`,
                "Mismatch — immediately return false",
              ],
              correctIndex: matches ? 0 : 1,
              explanation: matches
                ? `'${top?.value}' opens what '${ch}' closes — LIFO top pops cleanly!`
                : `Expected '${pairs[ch]}' but stack top was '${top?.value}'.`,
              xpReward: 15,
            }
          : undefined;
      if (predict) asked = true;

      if (!matches) {
        rec.push(
          `Mismatch at index ${i}: '${ch}' cannot pair with ${top ? `'${top.value}'` : "empty stack"}!`,
          lineMap(5, 5, 5, 5),
          {
            kind: "stack-queue",
            variant: "stack",
            inputItems: chars.map((c, idx) => ({
              value: c,
              state: idx === i ? "eliminated" : idx < i ? "sorted" : "default",
            })),
            inputCursor: i,
            container: st.map((x) => ({ ...x, state: "eliminated" })),
            output: [{ value: "INVALID ✕", state: "eliminated" }],
          },
          { predictQuestion: predict },
        );
        return rec.steps;
      }

      st.pop();
      rec.swaps++;
      rec.stackDepth = st.length;
      rec.push(
        `Pair burst! '${top?.value}${ch}' match and pop off the glass stack.`,
        lineMap(4, 4, 4, 4),
        {
          kind: "stack-queue",
          variant: "stack",
          inputItems: makeItems(i),
          inputCursor: i,
          container: st.map((x) => ({ ...x, state: "default" })),
          output: [{ value: `${top?.value}${ch} ✓`, state: "sorted" }],
        },
        { predictQuestion: predict },
      );
    }
  }

  const valid = st.length === 0;
  rec.push(
    valid ? `Cylinder empty! "${cleaned}" is completely valid.` : `Leftover unclosed brackets on stack => invalid!`,
    lineMap(7, 6, 7, 7),
    {
      kind: "stack-queue",
      variant: "stack",
      inputItems: chars.map((c) => ({ value: c, state: valid ? "sorted" : "eliminated" })),
      inputCursor: chars.length,
      container: st.map((x) => ({ ...x, state: "eliminated" })),
      output: [{ value: valid ? "VALID ✓" : "INVALID ✕", state: valid ? "sorted" : "eliminated" }],
    },
  );
  return rec.steps;
}

export function generateNextGreater(rawInput: string): AlgoStep[] {
  const nums = parseNumberList(rawInput, [4, 2, 6, 3, 8, 5], 8);
  const res = Array(nums.length).fill(-1);
  const st: Array<{ idx: number; val: number }> = [];
  const rec = new StepRecorder();
  let asked = false;

  const snapshot = (cursor: number, laserIdx?: number) => ({
    kind: "stack-queue" as const,
    variant: "stack" as const,
    inputItems: nums.map((v, idx) => ({
      value: v,
      state: (idx === cursor ? "active" : idx < cursor ? "sorted" : "default") as AlgoColorState,
    })),
    inputCursor: cursor,
    container: st.map((entry, sIdx) => ({
      id: `st-${entry.idx}`,
      value: entry.val,
      sublabel: `idx ${entry.idx}`,
      state: (laserIdx !== undefined && sIdx >= laserIdx ? "eliminated" : "swapping") as AlgoColorState,
    })),
    laserCutIndex: laserIdx,
    output: res.map((v) => ({
      value: v === -1 ? "?" : v,
      state: (v === -1 ? "default" : "sorted") as AlgoColorState,
    })),
  });

  rec.push(
    `Monotonic Decreasing Stack: incoming larger elements fire horizontal lasers to pop & resolve smaller elements.`,
    lineMap(1, 1, 1, 1),
    snapshot(0),
  );

  for (let i = 0; i < nums.length; i++) {
    const val = nums[i];
    const popCount = st.filter((x) => val > x.val).length;
    const predict =
      !asked && popCount > 0
        ? {
            id: `nge-${i}`,
            prompt: `Incoming value ${val} is larger than stack top ${st.at(-1)?.val}. How many smaller trapped blocks get laser-popped?`,
            options: [`${popCount} trapped block(s)`, "0 — push directly on top", "Pop the entire stack unconditionally"],
            correctIndex: 0,
            explanation: `${val} pops while stack top < ${val}: exactly ${popCount} element(s) receive ${val} as their Next Greater Element!`,
            xpReward: 15,
          }
        : undefined;
    if (predict) asked = true;

    while (st.length > 0 && val > st.at(-1)!.val) {
      rec.comparisons++;
      rec.swaps++;
      const popped = st.pop()!;
      res[popped.idx] = val;
      rec.stackDepth = st.length;
      rec.push(
        `Laser pop! ${val} > ${popped.val} (idx ${popped.idx}) => answer for idx ${popped.idx} is ${val}.`,
        lineMap(4, 4, 4, 4),
        snapshot(i, st.length),
        { predictQuestion: predict },
      );
    }

    st.push({ idx: i, val });
    rec.stackDepth = st.length;
    rec.push(
      `Drop ${val} (idx ${i}) onto Monotonic Stack.`,
      lineMap(6, 5, 6, 6),
      snapshot(i),
    );
  }

  rec.push(
    `Scan finished! Remaining items on stack have Next Greater = -1. Output: [${res.join(", ")}].`,
    lineMap(7, 6, 7, 7),
    {
      kind: "stack-queue",
      variant: "stack",
      inputItems: nums.map((v) => ({ value: v, state: "sorted" })),
      inputCursor: nums.length,
      container: st.map((x) => ({ id: `st-${x.idx}`, value: x.val, sublabel: "none (-1)", state: "eliminated" })),
      output: res.map((v) => ({ value: v, state: v === -1 ? "eliminated" : "sorted" })),
    },
  );
  return rec.steps;
}

export function generateSlidingWindowMax(rawInput: string): AlgoStep[] {
  const { arr: nums, param } = parseArrayAndParam(rawInput, [1, 3, -1, -3, 5, 3, 6, 7], 3, 9);
  const k = Math.max(1, Math.min(param, nums.length));
  const dq: number[] = [];
  const ans: number[] = [];
  const rec = new StepRecorder();
  let asked = false;

  const snap = (cursor: number) => ({
    kind: "stack-queue" as const,
    variant: "deque" as const,
    inputItems: nums.map((v, idx) => ({
      value: v,
      state: (idx === cursor
        ? "active"
        : idx >= Math.max(0, cursor - k + 1) && idx <= cursor
        ? "swapping"
        : "default") as AlgoColorState,
    })),
    inputCursor: cursor,
    container: dq.map((idx, pos) => ({
      id: `dq-${idx}`,
      value: nums[idx],
      sublabel: pos === 0 ? `Front #${idx}` : `#${idx}`,
      state: (pos === 0 ? "sorted" : "active") as AlgoColorState,
    })),
    output: ans.map((v) => ({ value: v, state: "sorted" as AlgoColorState })),
  });

  rec.push(
    `Deque Conveyor Tunnel (k=${k}): Front gate drops expired indices, Rear gate trims smaller values.`,
    lineMap(1, 1, 1, 1),
    snap(0),
  );

  for (let i = 0; i < nums.length; i++) {
    rec.comparisons++;
    if (dq.length > 0 && dq[0] <= i - k) {
      const outIdx = dq.shift()!;
      rec.swaps++;
      rec.push(
        `Front gate pops expired index ${outIdx} (${nums[outIdx]}) outside window [${i - k + 1}..${i}].`,
        lineMap(3, 3, 3, 3),
        snap(i),
      );
    }

    const willPopRear = dq.length > 0 && nums[dq[dq.length - 1]] <= nums[i];
    const predict =
      !asked && willPopRear
        ? {
            id: `dq-pop-${i}`,
            prompt: `Incoming ${nums[i]} >= Rear value ${nums[dq[dq.length - 1]]}. Why can we eject the Rear element?`,
            options: [
              `Since ${nums[i]} is larger AND stays in future windows longer, the older smaller element can never be window max`,
              "Rear gate always pops regardless of value",
            ],
            correctIndex: 0,
            explanation: "Monotonic Deque evicts weaker elements that expire earlier, keeping Front always at the true window maximum in O(1) amortized time!",
            xpReward: 15,
          }
        : undefined;
    if (predict) asked = true;

    while (dq.length > 0 && nums[dq[dq.length - 1]] <= nums[i]) {
      rec.comparisons++;
      rec.swaps++;
      dq.pop();
    }
    dq.push(i);
    if (i >= k - 1) ans.push(nums[dq[0]]);

    rec.push(
      `Pushed ${nums[i]} at Rear gate.${i >= k - 1 ? ` Window [${i - k + 1}..${i}] Front max = ${nums[dq[0]]}.` : ""}`,
      lineMap(i >= k - 1 ? 6 : 5, i >= k - 1 ? 6 : 5, i >= k - 1 ? 6 : 5, i >= k - 1 ? 6 : 5),
      snap(i),
      { predictQuestion: predict },
    );
  }

  return rec.steps;
}
