import type { AlgoColorState, AlgoStep } from "../types";
import { lineMap, makePedestalItems, parseArrayAndParam, parseNumberList, StepRecorder } from "./shared";

export function generateClassicBinarySearch(rawInput: string): AlgoStep[] {
  const { arr: unsorted, param: target } = parseArrayAndParam(
    rawInput,
    [3, 7, 12, 18, 24, 31, 42, 56, 68],
    42,
    11,
  );
  const nums = [...unsorted].sort((a, b) => a - b);
  const rec = new StepRecorder();
  let lo = 0;
  let hi = nums.length - 1;
  const dropped = new Set<number>();
  let asked = false;

  rec.push(
    `Sorted suspension bridge of ${nums.length} tiles ready. Search target = ${target}.`,
    lineMap(1, 1, 1, 1),
    {
      kind: "pedestals",
      mode: "bridge",
      items: makePedestalItems(nums),
      pointers: [
        { label: "Low", index: lo, color: "swapping" },
        { label: "High", index: hi, color: "swapping" },
      ],
    },
  );

  while (lo <= hi) {
    const mid = Math.floor((lo + hi) / 2);
    rec.comparisons++;

    const predict =
      !asked && nums[mid] !== target
        ? {
            id: `bs-${mid}`,
            prompt: `Mid beacon landed on index ${mid} (value ${nums[mid]}). Target is ${target}. Which half of the bridge drops into mist?`,
            options: [
              "Drop Left half (indices <= mid) and search right",
              "Drop Right half (indices >= mid) and search left",
              "Target found here!",
            ],
            correctIndex: nums[mid] < target ? 0 : 1,
            explanation:
              nums[mid] < target
                ? `Since ${nums[mid]} < ${target}, every tile <= mid is too small and drops away.`
                : `Since ${nums[mid]} > ${target}, every tile >= mid is too large and drops away.`,
            xpReward: 15,
          }
        : undefined;
    if (predict) asked = true;

    rec.push(
      `Drop Mid beacon at index ${mid} (${nums[mid]}). Compare with target ${target}.`,
      lineMap(3, 3, 3, 3),
      {
        kind: "pedestals",
        mode: "bridge",
        items: makePedestalItems(
          nums,
          nums.map((_, i) => (dropped.has(i) ? "eliminated" : i === mid ? "active" : "default")),
          Object.fromEntries([...dropped].map((i) => [i, { yDrop: -1.3 }])),
        ),
        pointers: [
          { label: "Low", index: lo, color: "swapping" },
          { label: "Mid", index: mid, color: "active" },
          { label: "High", index: hi, color: "swapping" },
        ],
      },
      { note: `Mid=${nums[mid]} vs Target=${target}`, predictQuestion: predict },
    );

    if (nums[mid] === target) {
      rec.push(
        `Target ${target} found at tile ${mid} in just ${rec.comparisons} comparison(s)!`,
        lineMap(4, 4, 4, 4),
        {
          kind: "pedestals",
          mode: "bridge",
          items: makePedestalItems(
            nums,
            nums.map((_, i) => (i === mid ? "sorted" : "eliminated")),
            Object.fromEntries(
              nums.map((_, i) => [i, i === mid ? { yLift: 0.4 } : { yDrop: -1.3 }]),
            ),
          ),
          pointers: [{ label: "Found ✓", index: mid, color: "sorted" }],
        },
        { note: `Found at index ${mid}` },
      );
      return rec.steps;
    }

    if (nums[mid] < target) {
      for (let k = lo; k <= mid; k++) dropped.add(k);
      lo = mid + 1;
      rec.push(
        `${nums[mid]} < ${target}: drop left half [${0}..${mid}] into mist, move Low to ${lo}.`,
        lineMap(5, 5, 5, 5),
        {
          kind: "pedestals",
          mode: "bridge",
          items: makePedestalItems(
            nums,
            nums.map((_, i) => (dropped.has(i) ? "eliminated" : "default")),
            Object.fromEntries([...dropped].map((i) => [i, { yDrop: -1.3 }])),
          ),
          pointers: lo <= hi ? [{ label: "Low", index: lo, color: "swapping" }, { label: "High", index: hi, color: "swapping" }] : [],
        },
      );
    } else {
      for (let k = mid; k <= hi; k++) dropped.add(k);
      hi = mid - 1;
      rec.push(
        `${nums[mid]} > ${target}: drop right half [${mid}..${nums.length - 1}] into mist, move High to ${hi}.`,
        lineMap(6, 6, 6, 6),
        {
          kind: "pedestals",
          mode: "bridge",
          items: makePedestalItems(
            nums,
            nums.map((_, i) => (dropped.has(i) ? "eliminated" : "default")),
            Object.fromEntries([...dropped].map((i) => [i, { yDrop: -1.3 }])),
          ),
          pointers: lo <= hi ? [{ label: "Low", index: lo, color: "swapping" }, { label: "High", index: hi, color: "swapping" }] : [],
        },
      );
    }
  }

  rec.push(
    `Target ${target} does not exist on the bridge (Low > High).`,
    lineMap(7, 7, 7, 7),
    {
      kind: "pedestals",
      mode: "bridge",
      items: makePedestalItems(
        nums,
        nums.map(() => "eliminated"),
        Object.fromEntries(nums.map((_, i) => [i, { yDrop: -1.3 }])),
      ),
      pointers: [],
    },
  );
  return rec.steps;
}

export function generateRotatedBinarySearch(rawInput: string): AlgoStep[] {
  const { arr, param: target } = parseArrayAndParam(
    rawInput,
    [15, 19, 24, 31, 3, 7, 11, 13],
    7,
    10,
  );
  const rec = new StepRecorder();
  let lo = 0;
  let hi = arr.length - 1;
  const dropped = new Set<number>();
  let asked = false;

  rec.push(
    `Rotated sorted array of ${arr.length} tiles. Target = ${target}. Notice one half at Mid is always sorted.`,
    lineMap(1, 1, 1, 1),
    {
      kind: "pedestals",
      mode: "bridge",
      items: makePedestalItems(arr),
      pointers: [
        { label: "Lo", index: lo, color: "swapping" },
        { label: "Hi", index: hi, color: "swapping" },
      ],
    },
  );

  while (lo <= hi) {
    const mid = Math.floor((lo + hi) / 2);
    rec.comparisons++;
    const leftSorted = arr[lo] <= arr[mid];

    const predict =
      !asked && arr[mid] !== target
        ? {
            id: `rot-bs-${mid}`,
            prompt: `Lo=${arr[lo]}, Mid=${arr[mid]}, Hi=${arr[hi]}. Which half is guaranteed sorted here?`,
            options: [
              `Left half [${lo}..${mid}] because a[Lo] (${arr[lo]}) <= a[Mid] (${arr[mid]})`,
              `Right half [${mid}..${hi}] because a[Lo] (${arr[lo]}) > a[Mid] (${arr[mid]})`,
            ],
            correctIndex: leftSorted ? 0 : 1,
            explanation: leftSorted
              ? "Because a[Lo] <= a[Mid], the rotation pivot isn't inside [Lo..Mid], so the left half is strictly sorted."
              : "Because a[Lo] > a[Mid], the pivot sits in the left half, guaranteeing [Mid..Hi] is strictly sorted.",
            xpReward: 15,
          }
        : undefined;
    if (predict) asked = true;

    rec.push(
      `Inspect Mid=${mid} (${arr[mid]}): ${leftSorted ? `Left half [${lo}..${mid}] is sorted` : `Right half [${mid}..${hi}] is sorted`}.`,
      lineMap(3, 3, 3, 3),
      {
        kind: "pedestals",
        mode: "bridge",
        items: makePedestalItems(
          arr,
          arr.map((_, i) => (dropped.has(i) ? "eliminated" : i === mid ? "active" : "default")),
          Object.fromEntries([...dropped].map((i) => [i, { yDrop: -1.25 }])),
        ),
        pointers: [
          { label: "Lo", index: lo, color: "swapping" },
          { label: "Mid", index: mid, color: "active" },
          { label: "Hi", index: hi, color: "swapping" },
        ],
      },
      { predictQuestion: predict },
    );

    if (arr[mid] === target) {
      rec.push(
        `Target ${target} found at index ${mid}!`,
        lineMap(4, 4, 4, 4),
        {
          kind: "pedestals",
          mode: "bridge",
          items: makePedestalItems(
            arr,
            arr.map((_, i) => (i === mid ? "sorted" : "eliminated")),
            Object.fromEntries(arr.map((_, i) => [i, i === mid ? { yLift: 0.4 } : { yDrop: -1.25 }])),
          ),
          pointers: [{ label: "Found ✓", index: mid, color: "sorted" }],
        },
      );
      return rec.steps;
    }

    if (leftSorted) {
      if (target >= arr[lo] && target < arr[mid]) {
        for (let k = mid; k <= hi; k++) dropped.add(k);
        hi = mid - 1;
      } else {
        for (let k = lo; k <= mid; k++) dropped.add(k);
        lo = mid + 1;
      }
    } else {
      if (target > arr[mid] && target <= arr[hi]) {
        for (let k = lo; k <= mid; k++) dropped.add(k);
        lo = mid + 1;
      } else {
        for (let k = mid; k <= hi; k++) dropped.add(k);
        hi = mid - 1;
      }
    }
  }

  rec.push(
    `Target ${target} not found in rotated array.`,
    lineMap(7, 7, 7, 7),
    {
      kind: "pedestals",
      mode: "bridge",
      items: makePedestalItems(arr, arr.map(() => "eliminated")),
      pointers: [],
    },
  );
  return rec.steps;
}

export function generateKokoBananas(rawInput: string): AlgoStep[] {
  const { arr: rawPiles, param } = parseArrayAndParam(rawInput, [3, 6, 7, 11], 8, 6);
  const piles = rawPiles.map((p) => Math.max(1, Math.min(p, 24)));
  const maxPile = Math.max(...piles);
  const h = Math.max(piles.length, param);
  // Build candidate speed space [1..maxPile] sampled up to 11 steps on bridge
  const speeds = Array.from({ length: maxPile }, (_, i) => i + 1);
  const rec = new StepRecorder();
  let lo = 0;
  let hi = speeds.length - 1;
  let ansIdx = hi;
  const dropped = new Set<number>();
  let asked = false;

  rec.push(
    `Binary Search on Answer: find minimum eating speed k in [1..${maxPile}] to finish piles [${piles.join(",")}] within h=${h} hours.`,
    lineMap(1, 1, 1, 1),
    {
      kind: "pedestals",
      mode: "bridge",
      items: makePedestalItems(speeds),
      pointers: [
        { label: "Lo=1", index: lo, color: "swapping" },
        { label: `Hi=${maxPile}`, index: hi, color: "swapping" },
      ],
      floatingOrbs: piles.map((p, idx) => ({ label: `Pile ${idx + 1}`, value: p, state: "default" })),
    },
  );

  while (lo <= hi) {
    const mid = Math.floor((lo + hi) / 2);
    const speed = speeds[mid];
    const hoursNeeded = piles.reduce((sum, p) => sum + Math.ceil(p / speed), 0);
    rec.comparisons++;
    const feasible = hoursNeeded <= h;

    const predict = !asked
      ? {
          id: `koko-${speed}`,
          prompt: `At speed k=${speed}/hr, Koko needs ${hoursNeeded}h (budget h=${h}h). Which direction searches for the MINIMUM valid speed?`,
          options: [
            "Try slower speeds left (hi = mid - 1) since k works",
            "Must speed up right (lo = mid + 1) since time exceeded h",
          ],
          correctIndex: feasible ? 0 : 1,
          explanation: feasible
            ? `${hoursNeeded} <= ${h}: speed ${speed} works! Record it and try even slower speeds on the left.`
            : `${hoursNeeded} > ${h}: too slow! Discard [lo..mid] and speed up on the right.`,
          xpReward: 15,
        }
      : undefined;
    if (predict) asked = true;

    if (feasible) {
      ansIdx = mid;
      for (let k = mid + 1; k <= hi; k++) dropped.add(k);
      hi = mid - 1;
    } else {
      for (let k = lo; k <= mid; k++) dropped.add(k);
      lo = mid + 1;
    }

    rec.push(
      `Test k=${speed}: total hours = ${hoursNeeded} vs budget h=${h} => ${feasible ? "Feasible ✓ (try slower)" : "Too slow ✕ (speed up)"}.`,
      lineMap(feasible ? 5 : 6, feasible ? 5 : 6, feasible ? 5 : 6, feasible ? 5 : 6),
      {
        kind: "pedestals",
        mode: "bridge",
        items: makePedestalItems(
          speeds,
          speeds.map((_, i) =>
            i === ansIdx ? "sorted" : dropped.has(i) ? "eliminated" : i === mid ? "active" : "default",
          ),
          Object.fromEntries([...dropped].map((i) => [i, { yDrop: -1.1 }])),
        ),
        pointers: [{ label: `k=${speed}`, index: mid, color: feasible ? "sorted" : "eliminated" }],
        floatingOrbs: [
          { label: "Hours", value: `${hoursNeeded}/${h}`, state: feasible ? "sorted" : "eliminated" },
          { label: "Best k", value: speeds[ansIdx], state: "sorted" },
        ],
      },
      { note: `Best k=${speeds[ansIdx]}`, predictQuestion: predict },
    );
  }

  rec.push(
    `Minimum eating speed found: k = ${speeds[ansIdx]} bananas/hour!`,
    lineMap(5, 7, 5, 5),
    {
      kind: "pedestals",
      mode: "bridge",
      items: makePedestalItems(
        speeds,
        speeds.map((_, i) => (i === ansIdx ? "sorted" : "eliminated")),
      ),
      pointers: [{ label: `Min k=${speeds[ansIdx]}`, index: ansIdx, color: "sorted" }],
    },
  );
  return rec.steps;
}

export function generateTwoSumHash(rawInput: string): AlgoStep[] {
  const { arr, param: target } = parseArrayAndParam(rawInput, [7, 2, 11, 15, 3, 6], 9, 8);
  const bucketCount = 7;
  const rec = new StepRecorder();
  const table: Array<Array<{ key: string; value: string; state: AlgoColorState }>> = Array.from(
    { length: bucketCount },
    () => [],
  );
  const seenMap = new Map<number, number>();
  let asked = false;

  const cloneBuckets = (highlightIdx = -1, state: AlgoColorState = "default") =>
    table.map((chain, index) => ({
      index,
      state: index === highlightIdx ? state : "default",
      chain: chain.map((c) => ({ ...c })),
    }));

  const hashFn = (n: number) => ((n % bucketCount) + bucketCount) % bucketCount;

  rec.push(
    `Open ${bucketCount}-locker Hash Table and Hash Portal targeting sum ${target}.`,
    lineMap(1, 1, 1, 1),
    {
      kind: "hash",
      incoming: null,
      bucketCount,
      buckets: cloneBuckets(),
    },
  );

  for (let i = 0; i < arr.length; i++) {
    const val = arr[i];
    const need = target - val;
    const needBucket = hashFn(need);
    const valBucket = hashFn(val);
    rec.comparisons++;

    const hit = seenMap.has(need);
    const predict =
      !asked && i > 0
        ? {
            id: `hash-2sum-${i}`,
            prompt: `Cube ${val} arrives. Complement radar calculates need = ${target} - ${val} = ${need}. Which locker shelf does O(1) lookup inspect?`,
            options: [
              `Locker #${needBucket} (hash(${need}) % ${bucketCount}) directly`,
              "Scan all 7 lockers sequentially from 0 to 6",
            ],
            correctIndex: 0,
            explanation: `Hash Map directly computes bucket index ${need} mod ${bucketCount} = ${needBucket} in O(1) average time!`,
            xpReward: 15,
          }
        : undefined;
    if (predict) asked = true;

    rec.push(
      `Element ${val} (index ${i}) scans complement ${need} => radar beams to Locker #${needBucket}.`,
      lineMap(3, 3, 3, 3),
      {
        kind: "hash",
        incoming: { key: String(val), targetBucket: valBucket, formula: `h(${val}) % 7 = ${valBucket}` },
        bucketCount,
        buckets: cloneBuckets(needBucket, hit ? "sorted" : "active"),
        radarBeam: { fromKey: String(val), targetBucket: needBucket, hit },
      },
      { predictQuestion: predict },
    );

    if (hit) {
      const pairIdx = seenMap.get(need)!;
      const winBuckets = cloneBuckets(needBucket, "sorted");
      winBuckets[needBucket].chain = winBuckets[needBucket].chain.map((c) =>
        c.key === String(need) ? { ...c, state: "sorted" } : c,
      );
      rec.push(
        `Radar HIT! Found complement ${need} at index ${pairIdx} in Locker #${needBucket}. Answer: [${pairIdx}, ${i}].`,
        lineMap(4, 4, 4, 4),
        {
          kind: "hash",
          incoming: null,
          bucketCount,
          buckets: winBuckets,
          radarBeam: { fromKey: String(val), targetBucket: needBucket, hit: true },
        },
        { note: `Pair [${pairIdx}, ${i}] in O(1)!` },
      );
      return rec.steps;
    }

    seenMap.set(val, i);
    table[valBucket].push({ key: String(val), value: `idx ${i}`, state: "swapping" });
    rec.swaps++;

    rec.push(
      `${need} not seen yet. Teleport (${val} → idx ${i}) through Hash Portal into Locker #${valBucket}.`,
      lineMap(5, 5, 5, 5),
      {
        kind: "hash",
        incoming: null,
        bucketCount,
        buckets: cloneBuckets(valBucket, "swapping"),
      },
    );
  }

  rec.push(`Completed scan with no complement pair summing to ${target}.`, lineMap(6, 6, 6, 6), {
    kind: "hash",
    incoming: null,
    bucketCount,
    buckets: cloneBuckets(),
  });
  return rec.steps;
}

export function generateGroupAnagrams(rawInput: string): AlgoStep[] {
  const words = rawInput
    .split(/[\s,]+/)
    .map((w) => w.trim().toLowerCase())
    .filter(Boolean)
    .slice(0, 8);
  const list = words.length >= 2 ? words : ["eat", "tea", "tan", "ate", "nat", "bat"];
  const bucketCount = 5;
  const rec = new StepRecorder();
  const sigBucketMap = new Map<string, number>();
  let nextSlot = 0;
  const table: Array<Array<{ key: string; value: string; state: AlgoColorState }>> = Array.from(
    { length: bucketCount },
    () => [],
  );
  let asked = false;

  const cloneBuckets = (highlight = -1) =>
    table.map((chain, index) => ({
      index,
      state: index === highlight ? ("sorted" as AlgoColorState) : ("default" as AlgoColorState),
      chain: chain.map((c) => ({ ...c })),
    }));

  rec.push(
    `Sort each word's characters into its canonical hash signature so anagrams chain into the same locker.`,
    lineMap(1, 1, 1, 1),
    { kind: "hash", incoming: null, bucketCount, buckets: cloneBuckets() },
  );

  for (let i = 0; i < list.length; i++) {
    const word = list[i];
    const sig = [...word].sort().join("");
    rec.comparisons++;
    let slot = sigBucketMap.get(sig);
    const isExisting = slot !== undefined;
    if (slot === undefined) {
      slot = nextSlot % bucketCount;
      sigBucketMap.set(sig, slot);
      nextSlot++;
    }

    const predict =
      !asked && isExisting
        ? {
            id: `anagram-${i}`,
            prompt: `"${word}" hashes via sorted signature "${sig}". Which locker does it teleport into?`,
            options: [
              `Chains onto Locker #${slot} alongside matching "${sig}" anagrams`,
              "Creates an unrelated brand-new locker every time",
            ],
            correctIndex: 0,
            explanation: `Sorting letters converts every anagram into identical signature "${sig}", colliding cleanly into Locker #${slot}!`,
            xpReward: 15,
          }
        : undefined;
    if (predict) asked = true;

    table[slot].push({ key: word, value: sig, state: isExisting ? "sorted" : "swapping" });
    rec.swaps++;

    rec.push(
      `"${word}" → signature "${sig}" → ${isExisting ? `chains with existing group in Locker #${slot}` : `opens group in Locker #${slot}`}.`,
      lineMap(4, 4, 4, 4),
      {
        kind: "hash",
        incoming: { key: word, targetBucket: slot, formula: `sort("${word}")="${sig}" → #${slot}` },
        bucketCount,
        buckets: cloneBuckets(slot),
      },
      { predictQuestion: predict },
    );
  }

  rec.push(
    `Grouped ${list.length} words into ${sigBucketMap.size} anagram pods!`,
    lineMap(6, 5, 6, 6),
    { kind: "hash", incoming: null, bucketCount, buckets: cloneBuckets() },
  );
  return rec.steps;
}

export function generateLongestConsecutive(rawInput: string): AlgoStep[] {
  const nums = parseNumberList(rawInput, [100, 4, 200, 1, 3, 2], 8);
  const bucketCount = 6;
  const set = new Set(nums);
  const rec = new StepRecorder();
  const hashFn = (n: number) => ((n % bucketCount) + bucketCount) % bucketCount;

  const makeSetBuckets = (activeVal?: number, streakSet?: Set<number>) => {
    const table: Array<Array<{ key: string; value: string; state: AlgoColorState }>> = Array.from(
      { length: bucketCount },
      () => [],
    );
    for (const x of set) {
      const b = hashFn(x);
      const st: AlgoColorState = streakSet?.has(x)
        ? "sorted"
        : x === activeVal
        ? "active"
        : "default";
      table[b].push({ key: String(x), value: `set`, state: st });
    }
    return table.map((chain, index) => ({
      index,
      state: activeVal !== undefined && hashFn(activeVal) === index ? ("active" as AlgoColorState) : ("default" as AlgoColorState),
      chain,
    }));
  };

  rec.push(
    `Loaded ${set.size} unique values into Hash Set lockers for O(1) membership checks.`,
    lineMap(1, 1, 1, 1),
    { kind: "hash", incoming: null, bucketCount, buckets: makeSetBuckets() },
  );

  let best = 0;
  let asked = false;
  for (const x of set) {
    rec.comparisons++;
    const hasPrev = set.has(x - 1);
    const predict =
      !asked && hasPrev
        ? {
            id: `lconsec-${x}`,
            prompt: `Checking ${x}: ${x - 1} already exists in our Hash Set. Should we count upward from ${x}?`,
            options: [
              `Skip ${x} — it is NOT the start of a sequence`,
              `Count upward from ${x} anyway`,
            ],
            correctIndex: 0,
            explanation: `Skipping any x where (x-1) exists guarantees each element is only scanned once, keeping runtime strictly O(n)!`,
            xpReward: 15,
          }
        : undefined;
    if (predict) asked = true;

    if (hasPrev) {
      rec.push(
        `Check ${x}: (${x - 1}) exists in Locker #${hashFn(x - 1)}, so ${x} is not a streak start — skip in O(1).`,
        lineMap(3, 3, 3, 3),
        {
          kind: "hash",
          incoming: null,
          bucketCount,
          buckets: makeSetBuckets(x),
          radarBeam: { fromKey: String(x), targetBucket: hashFn(x - 1), hit: true },
        },
        { predictQuestion: predict },
      );
      continue;
    }

    let cur = x;
    const streak = new Set<number>([cur]);
    while (set.has(cur + 1)) {
      rec.comparisons++;
      cur++;
      streak.add(cur);
    }
    const len = cur - x + 1;
    best = Math.max(best, len);

    rec.push(
      `Streak start found at ${x} (no ${x - 1})! Climbed consecutive sequence [${[...streak].join(" → ")}] (length ${len}, best=${best}).`,
      lineMap(6, 6, 6, 6),
      {
        kind: "hash",
        incoming: { key: `${x}..${cur}`, targetBucket: hashFn(x), formula: `Len=${len}` },
        bucketCount,
        buckets: makeSetBuckets(x, streak),
      },
      { note: `Best Streak = ${best}` },
    );
  }

  rec.push(
    `Longest consecutive sequence length is ${best}!`,
    lineMap(6, 7, 6, 6),
    { kind: "hash", incoming: null, bucketCount, buckets: makeSetBuckets() },
  );
  return rec.steps;
}
