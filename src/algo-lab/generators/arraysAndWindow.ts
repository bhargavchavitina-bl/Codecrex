import type { AlgoColorState, AlgoStep } from "../types";
import { lineMap, makePedestalItems, parseArrayAndParam, parseNumberList, StepRecorder } from "./shared";

export function generateTwoSumSorted(rawInput: string): AlgoStep[] {
  const { arr: unsorted, param: target } = parseArrayAndParam(rawInput, [2, 5, 7, 11, 15, 19], 18, 10);
  const nums = [...unsorted].sort((a, b) => a - b);
  const rec = new StepRecorder();

  let l = 0;
  let r = nums.length - 1;

  rec.push(
    `Initialize converging Left (0) and Right (${r}) drones targeting sum ${target}.`,
    lineMap(1, 1, 1, 1),
    {
      kind: "pedestals",
      mode: "pedestals",
      items: makePedestalItems(nums),
      pointers: [
        { label: "L", index: l, color: "active" },
        { label: "R", index: r, color: "swapping" },
      ],
    },
  );

  let predDone = false;
  while (l < r) {
    const sum = nums[l] + nums[r];
    rec.comparisons++;
    const states: AlgoColorState[] = nums.map((_, idx) =>
      idx < l || idx > r ? "eliminated" : idx === l || idx === r ? "active" : "default",
    );

    const willMoveRight = sum > target;
    const predict =
      !predDone && sum !== target
        ? {
            id: `two-sum-${l}-${r}`,
            prompt: `nums[L] (${nums[l]}) + nums[R] (${nums[r]}) = ${sum}, while target is ${target}. Which way should pointers move?`,
            options: [
              "Move Left drone right (L++) to get a larger sum",
              "Move Right drone left (R--) to get a smaller sum",
              "Both match already — stop now",
            ],
            correctIndex: willMoveRight ? 1 : 0,
            explanation: willMoveRight
              ? `${sum} > ${target}, so stepping Right inward reduces the sum because the array is sorted.`
              : `${sum} < ${target}, so stepping Left inward increases the sum because the array is sorted.`,
            xpReward: 15,
          }
        : undefined;
    if (predict) predDone = true;

    rec.push(
      `Compare nums[${l}] + nums[${r}] = ${nums[l]} + ${nums[r]} = ${sum} against target ${target}.`,
      lineMap(3, 3, 3, 3),
      {
        kind: "pedestals",
        mode: "pedestals",
        items: makePedestalItems(nums, states),
        pointers: [
          { label: "L", index: l, color: "active" },
          { label: "R", index: r, color: "active" },
        ],
        comparePair: [l, r],
      },
      { note: `Current Sum = ${sum}`, predictQuestion: predict },
    );

    if (sum === target) {
      const winStates = nums.map((_, idx) =>
        idx === l || idx === r ? "sorted" : ("eliminated" as AlgoColorState),
      );
      rec.push(
        `Match found! Indices [${l}, ${r}] (${nums[l]} + ${nums[r]}) equal target ${target}.`,
        lineMap(4, 4, 4, 4),
        {
          kind: "pedestals",
          mode: "pedestals",
          items: makePedestalItems(nums, winStates),
          pointers: [
            { label: "L ✓", index: l, color: "sorted" },
            { label: "R ✓", index: r, color: "sorted" },
          ],
          comparePair: [l, r],
        },
        { note: `Pair Found: [${l}, ${r}]` },
      );
      return rec.steps;
    }

    if (sum < target) {
      l++;
      rec.push(
        `${sum} < ${target}: sum is too small, advance Left drone right to index ${l}.`,
        lineMap(5, 5, 5, 5),
        {
          kind: "pedestals",
          mode: "pedestals",
          items: makePedestalItems(
            nums,
            nums.map((_, i) => (i < l || i > r ? "eliminated" : "default")),
          ),
          pointers: [
            { label: "L", index: l, color: "swapping" },
            { label: "R", index: r, color: "default" },
          ],
        },
      );
    } else {
      r--;
      rec.push(
        `${sum} > ${target}: sum is too large, step Right drone left to index ${r}.`,
        lineMap(6, 6, 6, 6),
        {
          kind: "pedestals",
          mode: "pedestals",
          items: makePedestalItems(
            nums,
            nums.map((_, i) => (i < l || i > r ? "eliminated" : "default")),
          ),
          pointers: [
            { label: "L", index: l, color: "default" },
            { label: "R", index: r, color: "swapping" },
          ],
        },
      );
    }
  }

  rec.push(
    `Pointers met with no pair summing to ${target}.`,
    lineMap(7, 7, 7, 7),
    {
      kind: "pedestals",
      mode: "pedestals",
      items: makePedestalItems(nums, nums.map(() => "eliminated")),
      pointers: [],
    },
  );
  return rec.steps;
}

export function generateContainerWater(rawInput: string): AlgoStep[] {
  const heights = parseNumberList(rawInput, [1, 8, 6, 2, 5, 4, 8, 3, 7], 10).map((n) =>
    Math.max(1, Math.min(n, 15)),
  );
  const rec = new StepRecorder();
  let l = 0;
  let r = heights.length - 1;
  let bestArea = 0;
  let bestPair: [number, number] = [0, r];
  let asked = false;

  rec.push(
    `Place Left and Right drones on outermost walls [0, ${r}] to maximize water volume.`,
    lineMap(1, 1, 1, 1),
    {
      kind: "pedestals",
      mode: "water",
      items: makePedestalItems(heights),
      pointers: [
        { label: "L", index: l, color: "active" },
        { label: "R", index: r, color: "active" },
      ],
    },
  );

  while (l < r) {
    rec.comparisons++;
    const h = Math.min(heights[l], heights[r]);
    const area = (r - l) * h;
    if (area > bestArea) {
      bestArea = area;
      bestPair = [l, r];
    }

    const leftShorter = heights[l] < heights[r];
    const predict =
      !asked && heights[l] !== heights[r]
        ? {
            id: `water-${l}-${r}`,
            prompt: `Left wall h[L]=${heights[l]} and Right wall h[R]=${heights[r]}. Which pillar should move inward to hunt a taller water wall?`,
            options: [
              `Move Left inward (L++) because h[L]=${heights[l]} limits height`,
              `Move Right inward (R--) because h[R]=${heights[r]} limits height`,
              "Always move both pointers at once",
            ],
            correctIndex: leftShorter ? 0 : 1,
            explanation:
              "Moving the taller wall can only shrink width without increasing min-height. Only advancing the shorter wall gives a chance at a taller wall.",
            xpReward: 15,
          }
        : undefined;
    if (predict) asked = true;

    const states: AlgoColorState[] = heights.map((_, idx) =>
      idx === l || idx === r ? "active" : idx > l && idx < r ? "default" : "eliminated",
    );

    rec.push(
      `Width = ${r - l}, bottleneck height = min(${heights[l]}, ${heights[r]}) = ${h} => Water Area = ${area} (Best: ${bestArea}).`,
      lineMap(3, 3, 3, 3),
      {
        kind: "pedestals",
        mode: "water",
        items: makePedestalItems(heights, states),
        pointers: [
          { label: "L", index: l, color: "active" },
          { label: "R", index: r, color: "active" },
        ],
        comparePair: [l, r],
        windowRange: {
          left: l,
          right: r,
          status: area === bestArea ? "valid" : "active",
          label: `Area ${area}`,
        },
        waterLevel: h,
      },
      { note: `Best Area = ${bestArea}`, predictQuestion: predict },
    );

    if (leftShorter) {
      l++;
      rec.push(`Left wall is shorter, move L inward to ${l}.`, lineMap(4, 4, 4, 4), {
        kind: "pedestals",
        mode: "water",
        items: makePedestalItems(heights, states),
        pointers: [
          { label: "L", index: l, color: "swapping" },
          { label: "R", index: r, color: "default" },
        ],
      });
    } else {
      r--;
      rec.push(`Right wall is shorter/equal, move R inward to ${r}.`, lineMap(5, 5, 5, 5), {
        kind: "pedestals",
        mode: "water",
        items: makePedestalItems(heights, states),
        pointers: [
          { label: "L", index: l, color: "default" },
          { label: "R", index: r, color: "swapping" },
        ],
      });
    }
  }

  rec.push(
    `Scan complete! Maximum container volume is ${bestArea} between walls [${bestPair[0]}, ${bestPair[1]}].`,
    lineMap(7, 6, 7, 7),
    {
      kind: "pedestals",
      mode: "water",
      items: makePedestalItems(
        heights,
        heights.map((_, i) => (i === bestPair[0] || i === bestPair[1] ? "sorted" : "default")),
      ),
      pointers: [
        { label: "Best L", index: bestPair[0], color: "sorted" },
        { label: "Best R", index: bestPair[1], color: "sorted" },
      ],
      windowRange: {
        left: bestPair[0],
        right: bestPair[1],
        status: "valid",
        label: `Max ${bestArea}`,
      },
      waterLevel: Math.min(heights[bestPair[0]], heights[bestPair[1]]),
    },
    { note: `Final Max Area = ${bestArea}` },
  );

  return rec.steps;
}

export function generateDutchFlag(rawInput: string): AlgoStep[] {
  const arr = parseNumberList(rawInput, [2, 0, 2, 1, 1, 0, 2, 1], 10).map((n) =>
    Math.abs(n) % 3,
  );
  const rec = new StepRecorder();
  let low = 0;
  let mid = 0;
  let high = arr.length - 1;
  let asked = false;

  const mapColorState = (val: number, sortedEdge: boolean): AlgoColorState => {
    if (sortedEdge) return "sorted";
    if (val === 0) return "swapping";
    if (val === 1) return "active";
    return "eliminated";
  };

  rec.push(
    `Start 3-way Dutch Flag partition: low=0, mid=0, high=${high}.`,
    lineMap(1, 1, 1, 1),
    {
      kind: "pedestals",
      mode: "pedestals",
      items: makePedestalItems(arr, arr.map((v) => mapColorState(v, false))),
      pointers: [
        { label: "low", index: low, color: "swapping" },
        { label: "mid", index: mid, color: "active" },
        { label: "high", index: high, color: "eliminated" },
      ],
    },
  );

  while (mid <= high) {
    rec.comparisons++;
    const val = arr[mid];
    const predict =
      !asked && val !== 1
        ? {
            id: `dnf-${mid}`,
            prompt: `mid=${mid} sees value ${val}. What does Dutch National Flag do next?`,
            options: [
              "Swap a[mid] with a[low], increment low and mid",
              "Leave it and advance mid++ only",
              "Swap a[mid] with a[high] and decrement high-- (keep mid steady)",
            ],
            correctIndex: val === 0 ? 0 : 2,
            explanation:
              val === 0
                ? "0 belongs in the left zone, so swap into a[low] and advance both low and mid."
                : "2 belongs at the right end, so swap with a[high] and decrement high. Keep mid steady to inspect the newly arrived value!",
            xpReward: 15,
          }
        : undefined;
    if (predict) asked = true;

    if (val === 0) {
      rec.swaps++;
      [arr[low], arr[mid]] = [arr[mid], arr[low]];
      rec.push(
        `a[${mid}] == 0: lift & swap into left zone (low=${low}), advance low & mid.`,
        lineMap(3, 3, 3, 3),
        {
          kind: "pedestals",
          mode: "pedestals",
          items: makePedestalItems(
            arr,
            arr.map((v, i) => (i === low || i === mid ? "swapping" : mapColorState(v, i < low || i > high))),
            { [low]: { yLift: 0.45 }, [mid]: { yLift: 0.45 } },
          ),
          pointers: [
            { label: "low", index: low + 1 < arr.length ? low + 1 : low, color: "swapping" },
            { label: "mid", index: mid + 1 < arr.length ? mid + 1 : mid, color: "active" },
            { label: "high", index: high, color: "eliminated" },
          ],
          comparePair: [low, mid],
        },
        { predictQuestion: predict },
      );
      low++;
      mid++;
    } else if (val === 1) {
      rec.push(
        `a[${mid}] == 1: already belongs in middle band, advance mid to ${mid + 1}.`,
        lineMap(4, 4, 4, 4),
        {
          kind: "pedestals",
          mode: "pedestals",
          items: makePedestalItems(
            arr,
            arr.map((v, i) => (i === mid ? "active" : mapColorState(v, i < low || i > high))),
          ),
          pointers: [
            { label: "low", index: low, color: "swapping" },
            { label: "mid", index: mid + 1 < arr.length ? mid + 1 : mid, color: "active" },
            { label: "high", index: high, color: "eliminated" },
          ],
        },
      );
      mid++;
    } else {
      rec.swaps++;
      [arr[mid], arr[high]] = [arr[high], arr[mid]];
      rec.push(
        `a[${mid}] == 2: swap into right zone (high=${high}), decrement high (keep mid=${mid} to inspect swapped element).`,
        lineMap(5, 5, 5, 5),
        {
          kind: "pedestals",
          mode: "pedestals",
          items: makePedestalItems(
            arr,
            arr.map((v, i) => (i === mid || i === high ? "swapping" : mapColorState(v, i < low || i > high))),
            { [mid]: { yLift: 0.45 }, [high]: { yLift: 0.45 } },
          ),
          pointers: [
            { label: "low", index: low, color: "swapping" },
            { label: "mid", index: mid, color: "active" },
            { label: "high", index: Math.max(0, high - 1), color: "eliminated" },
          ],
          comparePair: [mid, high],
        },
        { predictQuestion: predict },
      );
      high--;
    }
  }

  rec.push(
    `Partition complete! Array cleanly grouped into 0s, 1s, and 2s: [${arr.join(", ")}].`,
    lineMap(6, 6, 6, 6),
    {
      kind: "pedestals",
      mode: "pedestals",
      items: makePedestalItems(arr, arr.map(() => "sorted")),
      pointers: [],
    },
  );

  return rec.steps;
}

export function generateKadaneMax(rawInput: string): AlgoStep[] {
  const nums = parseNumberList(rawInput, [-2, 1, -3, 4, -1, 2, 1, -5, 4], 10);
  const rec = new StepRecorder();
  let cur = nums[0];
  let best = nums[0];
  let start = 0;
  let bestRange: [number, number] = [0, 0];
  let asked = false;

  rec.push(
    `Initialize running energy cur=${cur} and global best=${best} at index 0.`,
    lineMap(1, 1, 1, 1),
    {
      kind: "pedestals",
      mode: "window",
      items: makePedestalItems(nums, nums.map((_, i) => (i === 0 ? "active" : "default"))),
      pointers: [{ label: "i", index: 0, color: "active" }],
      windowRange: { left: 0, right: 0, status: "active", label: `cur=${cur}` },
      floatingOrbs: [
        { label: "Current", value: cur, state: "active" },
        { label: "Max Subarray", value: best, state: "sorted" },
      ],
    },
  );

  for (let i = 1; i < nums.length; i++) {
    rec.comparisons++;
    const extendSum = cur + nums[i];
    const shouldReset = nums[i] > extendSum;
    const predict =
      !asked && shouldReset
        ? {
            id: `kadane-${i}`,
            prompt: `Prior running sum is ${cur}, and current element is ${nums[i]}. Should Kadane extend (${cur} + ${nums[i]} = ${extendSum}) or reset at ${nums[i]}?`,
            options: [
              `Reset subarray to start fresh at ${nums[i]}`,
              `Extend existing subarray to ${extendSum}`,
            ],
            correctIndex: 0,
            explanation: `Because prior running sum ${cur} < 0, carrying it hurts ${nums[i]}. Resetting maximizes future subarray energy!`,
            xpReward: 15,
          }
        : undefined;
    if (predict) asked = true;

    if (shouldReset) {
      cur = nums[i];
      start = i;
    } else {
      cur = extendSum;
    }

    if (cur > best) {
      best = cur;
      bestRange = [start, i];
    }

    rec.push(
      shouldReset
        ? `Index ${i} (${nums[i]}): prior prefix hurt us, reset energy window here => cur=${cur}, best=${best}.`
        : `Index ${i} (${nums[i]}): extend glowing energy bar => cur=${cur}, best=${best}.`,
      lineMap(3, 3, 3, 3),
      {
        kind: "pedestals",
        mode: "window",
        items: makePedestalItems(
          nums,
          nums.map((_, idx) =>
            idx === i
              ? "active"
              : idx >= start && idx <= i
              ? cur >= best
                ? "sorted"
                : "swapping"
              : "default",
          ),
        ),
        pointers: [{ label: "i", index: i, color: "active" }],
        windowRange: {
          left: start,
          right: i,
          status: shouldReset ? "invalid" : cur === best ? "valid" : "active",
          label: shouldReset ? `Reset cur=${cur}` : `Sum=${cur}`,
        },
        floatingOrbs: [
          { label: "Current", value: cur, state: shouldReset ? "eliminated" : "active" },
          { label: "Best", value: best, state: "sorted" },
        ],
      },
      { note: `cur = ${cur}, best = ${best}`, predictQuestion: predict },
    );
  }

  rec.push(
    `Finished linear scan! Maximum Subarray Sum = ${best} across [${bestRange[0]}..${bestRange[1]}].`,
    lineMap(6, 5, 6, 6),
    {
      kind: "pedestals",
      mode: "window",
      items: makePedestalItems(
        nums,
        nums.map((_, idx) =>
          idx >= bestRange[0] && idx <= bestRange[1] ? "sorted" : "eliminated",
        ),
      ),
      pointers: [],
      windowRange: { left: bestRange[0], right: bestRange[1], status: "valid", label: `Best=${best}` },
      floatingOrbs: [{ label: "Best Subarray", value: best, state: "sorted" }],
    },
  );
  return rec.steps;
}

export function generateMaxSumK(rawInput: string): AlgoStep[] {
  const { arr, param } = parseArrayAndParam(rawInput, [4, 2, 1, 7, 8, 1, 2, 8, 1], 3, 10);
  const k = Math.max(1, Math.min(param, arr.length));
  const rec = new StepRecorder();
  let winSum = 0;
  let best = -Infinity;
  let bestLeft = 0;
  let l = 0;
  let asked = false;

  rec.push(
    `Prepare sliding glass frame of fixed width k=${k}.`,
    lineMap(1, 1, 1, 1),
    {
      kind: "pedestals",
      mode: "window",
      items: makePedestalItems(arr),
      pointers: [
        { label: "L", index: 0, color: "active" },
        { label: "R", index: 0, color: "swapping" },
      ],
      floatingOrbs: [{ label: "Window k", value: k, state: "active" }],
    },
  );

  for (let r = 0; r < arr.length; r++) {
    winSum += arr[r];
    rec.comparisons++;

    if (r - l + 1 < k) {
      rec.push(
        `Right glass wall extends to index ${r} (+${arr[r]}): current frame sum = ${winSum} (growing to size ${k}).`,
        lineMap(3, 3, 3, 3),
        {
          kind: "pedestals",
          mode: "window",
          items: makePedestalItems(arr, arr.map((_, i) => (i >= l && i <= r ? "swapping" : "default"))),
          pointers: [
            { label: "L", index: l, color: "default" },
            { label: "R", index: r, color: "swapping" },
          ],
          windowRange: { left: l, right: r, status: "active", label: `Sum=${winSum}` },
          floatingOrbs: [{ label: "Sum", value: winSum, state: "active" }],
        },
      );
      continue;
    }

    if (winSum > best) {
      best = winSum;
      bestLeft = l;
    }

    const predict =
      !asked && r + 1 < arr.length
        ? {
            id: `win-k-${r}`,
            prompt: `Before sliding the frame one step right to include arr[${r + 1}] (${arr[r + 1]}), how do we update Window Sum (${winSum}) in O(1)?`,
            options: [
              `Add incoming ${arr[r + 1]} and subtract outgoing ${arr[l]}`,
              "Re-add all k elements inside the frame with a loop",
              "Reset sum to 0 and start over",
            ],
            correctIndex: 0,
            explanation: "Sliding Window avoids O(k) re-summation by adding the newly entered element on the right and subtracting the departing left element.",
            xpReward: 15,
          }
        : undefined;
    if (predict) asked = true;

    rec.push(
      `Frame [${l}..${r}] has size ${k}: Sum = ${winSum}. Best recorded = ${best}.`,
      lineMap(5, 5, 5, 5),
      {
        kind: "pedestals",
        mode: "window",
        items: makePedestalItems(
          arr,
          arr.map((_, i) => (i >= l && i <= r ? (winSum === best ? "sorted" : "active") : "default")),
        ),
        pointers: [
          { label: "L", index: l, color: "active" },
          { label: "R", index: r, color: "active" },
        ],
        windowRange: {
          left: l,
          right: r,
          status: winSum === best ? "valid" : "active",
          label: `Sum=${winSum}`,
        },
        floatingOrbs: [
          { label: "Win Sum", value: winSum, state: "active" },
          { label: "Best", value: best, state: "sorted" },
        ],
      },
      { predictQuestion: predict },
    );

    winSum -= arr[l];
    l++;
  }

  rec.push(
    `Maximum subarray sum of size ${k} is ${best} at window [${bestLeft}..${bestLeft + k - 1}].`,
    lineMap(8, 7, 8, 8),
    {
      kind: "pedestals",
      mode: "window",
      items: makePedestalItems(
        arr,
        arr.map((_, i) => (i >= bestLeft && i < bestLeft + k ? "sorted" : "eliminated")),
      ),
      pointers: [],
      windowRange: { left: bestLeft, right: bestLeft + k - 1, status: "valid", label: `Max ${best}` },
      floatingOrbs: [{ label: "Max Sum", value: best, state: "sorted" }],
    },
  );
  return rec.steps;
}

export function generateLongestUniqueSubstr(rawInput: string): AlgoStep[] {
  const cleaned = rawInput.replace(/[^a-zA-Z0-9]/g, "").slice(0, 11) || "abcabcbb";
  const chars = [...cleaned];
  const rec = new StepRecorder();
  const seen = new Set<string>();
  let l = 0;
  let best = 0;
  let bestRange: [number, number] = [0, 0];
  let asked = false;

  rec.push(
    `Slide glowing frame across "${cleaned}" keeping floating frequency orbs unique (count <= 1).`,
    lineMap(1, 1, 1, 1),
    {
      kind: "pedestals",
      mode: "window",
      items: makePedestalItems(chars),
      pointers: [
        { label: "L", index: 0, color: "active" },
        { label: "R", index: 0, color: "swapping" },
      ],
    },
  );

  for (let r = 0; r < chars.length; r++) {
    const ch = chars[r];
    rec.comparisons++;

    if (seen.has(ch)) {
      const predict = !asked
        ? {
            id: `uniq-${r}`,
            prompt: `Incoming '${ch}' at index ${r} breaks uniqueness inside the frame! How should the window recover?`,
            options: [
              `Shrink Left wall forward (removing chars) until '${ch}' leaves the frame`,
              "Skip index r without updating Left",
              "Clear the entire window back to empty",
            ],
            correctIndex: 0,
            explanation: `The window frame shrinks forward from Left until the earlier copy of '${ch}' is evicted.`,
            xpReward: 15,
          }
        : undefined;
      if (predict) asked = true;

      rec.push(
        `Duplicate '${ch}' detected! Frame flashes red — Left wall must shrink forward until '${ch}' is evicted.`,
        lineMap(3, 3, 3, 3),
        {
          kind: "pedestals",
          mode: "window",
          items: makePedestalItems(
            chars,
            chars.map((c, i) =>
              i === r ? "eliminated" : i >= l && i < r && c === ch ? "eliminated" : i >= l && i < r ? "active" : "default",
            ),
          ),
          pointers: [
            { label: "L", index: l, color: "eliminated" },
            { label: "R", index: r, color: "eliminated" },
          ],
          windowRange: { left: l, right: r, status: "invalid", label: `Duplicate '${ch}'` },
          floatingOrbs: [...seen].map((c) => ({
            label: c,
            value: c === ch ? "2!" : "1",
            state: c === ch ? "eliminated" : "active",
          })),
        },
        { predictQuestion: predict },
      );

      while (seen.has(ch)) {
        seen.delete(chars[l]);
        l++;
      }
    }

    seen.add(ch);
    const len = r - l + 1;
    if (len > best) {
      best = len;
      bestRange = [l, r];
    }

    rec.push(
      `Window [${l}..${r}] "${chars.slice(l, r + 1).join("")}" is valid! Length=${len} (Best=${best}).`,
      lineMap(5, 5, 5, 5),
      {
        kind: "pedestals",
        mode: "window",
        items: makePedestalItems(
          chars,
          chars.map((_, i) => (i >= l && i <= r ? "sorted" : i < l ? "eliminated" : "default")),
        ),
        pointers: [
          { label: "L", index: l, color: "swapping" },
          { label: "R", index: r, color: "sorted" },
        ],
        windowRange: { left: l, right: r, status: "valid", label: `Len=${len}` },
        floatingOrbs: [...seen].map((c) => ({ label: c, value: 1, state: "sorted" })),
      },
      { note: `Unique Best = ${best}` },
    );
  }

  rec.push(
    `Longest substring without repeating characters has length ${best}: "${chars.slice(bestRange[0], bestRange[1] + 1).join("")}".`,
    lineMap(7, 6, 7, 7),
    {
      kind: "pedestals",
      mode: "window",
      items: makePedestalItems(
        chars,
        chars.map((_, i) => (i >= bestRange[0] && i <= bestRange[1] ? "sorted" : "default")),
      ),
      pointers: [],
      windowRange: { left: bestRange[0], right: bestRange[1], status: "valid", label: `Max ${best}` },
      floatingOrbs: chars
        .slice(bestRange[0], bestRange[1] + 1)
        .map((c) => ({ label: c, value: "✓", state: "sorted" })),
    },
  );
  return rec.steps;
}
