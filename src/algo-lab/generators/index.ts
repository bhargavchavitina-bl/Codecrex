import { SIMULATIONS } from "../modulesCatalog";
import type { AlgoStep, PresetKind } from "../types";
import {
  generateContainerWater,
  generateDutchFlag,
  generateKadaneMax,
  generateLongestUniqueSubstr,
  generateMaxSumK,
  generateTwoSumSorted,
} from "./arraysAndWindow";
import {
  generateBfsDfsRace,
  generateDijkstra,
  generateDp1D,
  generateKnapsack01,
  generateLcsDp,
  generateNumIslands,
  generateTopoKahn,
} from "./graphsAndDp";
import {
  generateBubbleSort,
  generateHeapBubble,
  generateInsertionSort,
  generateKthLargest,
  generateMergeSort,
  generateQuickSort,
  generateTopKFrequent,
} from "./heapsAndSorting";
import {
  generateFloydCycle,
  generateMergeTwoLists,
  generateNextGreater,
  generateReverseLinkedList,
  generateSlidingWindowMax,
  generateValidParentheses,
} from "./linkedAndStack";
import {
  generateBstOps,
  generateLevelZigzag,
  generateNQueens,
  generateRatMaze,
  generateSubsetsBacktrack,
  generateTreeDfs,
  generateTreeLca,
} from "./recursionAndTrees";
import {
  generateClassicBinarySearch,
  generateGroupAnagrams,
  generateKokoBananas,
  generateLongestConsecutive,
  generateRotatedBinarySearch,
  generateTwoSumHash,
} from "./searchAndHash";

const GENERATOR_MAP: Record<string, (rawInput: string) => AlgoStep[]> = {
  "two-sum-sorted": generateTwoSumSorted,
  "container-water": generateContainerWater,
  "dutch-flag": generateDutchFlag,
  "kadane-max": generateKadaneMax,
  "max-sum-k": generateMaxSumK,
  "longest-unique-substr": generateLongestUniqueSubstr,
  "classic-binary-search": generateClassicBinarySearch,
  "rotated-binary-search": generateRotatedBinarySearch,
  "koko-bananas": generateKokoBananas,
  "two-sum-hash": generateTwoSumHash,
  "group-anagrams": generateGroupAnagrams,
  "longest-consecutive": generateLongestConsecutive,
  "reverse-linked-list": generateReverseLinkedList,
  "floyd-cycle": generateFloydCycle,
  "merge-two-lists": generateMergeTwoLists,
  "valid-parentheses": generateValidParentheses,
  "next-greater": generateNextGreater,
  "sliding-window-max": generateSlidingWindowMax,
  "n-queens": generateNQueens,
  "subsets-backtrack": generateSubsetsBacktrack,
  "rat-maze": generateRatMaze,
  "tree-dfs": generateTreeDfs,
  "tree-level-zigzag": generateLevelZigzag,
  "bst-ops": generateBstOps,
  "tree-lca": generateTreeLca,
  "heap-bubble": generateHeapBubble,
  "kth-largest": generateKthLargest,
  "top-k-frequent": generateTopKFrequent,
  "bubble-sort": generateBubbleSort,
  "insertion-sort": generateInsertionSort,
  "merge-sort": generateMergeSort,
  "quick-sort": generateQuickSort,
  "bfs-dfs-race": generateBfsDfsRace,
  "dijkstra": generateDijkstra,
  "topo-kahn": generateTopoKahn,
  "num-islands": generateNumIslands,
  "dp-1d": generateDp1D,
  "knapsack-01": generateKnapsack01,
  "lcs-dp": generateLcsDp,
};

export function generateAlgoTrace(simId: string, customInput?: string): AlgoStep[] {
  const sim = SIMULATIONS[simId];
  const fn = GENERATOR_MAP[simId];
  if (!fn || !sim) return [];
  return fn(customInput && customInput.trim() ? customInput : sim.defaultInput);
}

function randomNums(count: number, min: number, max: number): number[] {
  return Array.from({ length: count }, () => Math.floor(Math.random() * (max - min + 1)) + min);
}

export function getPresetInput(simId: string, preset: PresetKind): string {
  const sim = SIMULATIONS[simId];
  if (!sim) return "";

  if (preset === "best") {
    switch (simId) {
      case "two-sum-sorted":
        return "nums: 2, 4, 8, 12, 16 | target: 18";
      case "classic-binary-search":
        return "nums: 5, 10, 15, 20, 25, 30, 35 | target: 20";
      case "bubble-sort":
      case "insertion-sort":
      case "merge-sort":
        return "5, 10, 15, 22, 30, 40";
      case "quick-sort":
        return "20, 10, 40, 5, 15, 35, 25";
      case "longest-unique-substr":
        return "abcdefg";
      case "valid-parentheses":
        return "()[]{}";
      case "rat-maze":
        return "best";
      case "bfs-dfs-race":
        return "mode: bfs | edges: A-B, A-C, B-D, C-E, E-F";
      case "dp-1d":
        return "mode: stairs | vals: 5";
      default:
        return sim.defaultInput;
    }
  }

  if (preset === "worst") {
    switch (simId) {
      case "two-sum-sorted":
        return "nums: 1, 2, 3, 4, 5, 9, 15 | target: 99";
      case "classic-binary-search":
        return "nums: 3, 7, 12, 18, 24, 31, 42, 56, 68 | target: 99";
      case "bubble-sort":
      case "insertion-sort":
      case "quick-sort":
      case "merge-sort":
        return "55, 45, 36, 28, 19, 11, 5";
      case "longest-unique-substr":
        return "aaaaabcd";
      case "valid-parentheses":
        return "((((()))]";
      case "floyd-cycle":
        return "nodes: 1, 2, 3, 4, 5, 6 | cycleAt: -1";
      case "rat-maze":
        return "worst";
      case "n-queens":
        return "5";
      case "bfs-dfs-race":
        return "mode: dfs | edges: A-B, A-C, B-D, B-E, C-F, E-G";
      default:
        return sim.defaultInput;
    }
  }

  // Random preset
  switch (simId) {
    case "two-sum-sorted": {
      const a = randomNums(6, 2, 24).sort((x, y) => x - y);
      return `nums: ${a.join(", ")} | target: ${a[1] + a[4]}`;
    }
    case "container-water":
    case "bubble-sort":
    case "insertion-sort":
    case "merge-sort":
    case "quick-sort":
      return randomNums(7, 4, 50).join(", ");
    case "dutch-flag":
      return Array.from({ length: 8 }, () => Math.floor(Math.random() * 3)).join(", ");
    case "kadane-max":
      return randomNums(8, -6, 9).join(", ");
    case "max-sum-k":
      return `nums: ${randomNums(8, 1, 12).join(", ")} | k: 3`;
    case "longest-unique-substr":
      return Array.from({ length: 8 }, () => "abcde"[Math.floor(Math.random() * 5)]).join("");
    case "classic-binary-search": {
      const a = Array.from(new Set(randomNums(8, 3, 60))).sort((x, y) => x - y);
      return `nums: ${a.join(", ")} | target: ${a[Math.floor(Math.random() * a.length)]}`;
    }
    case "heap-bubble":
      return `heap: 5, 11, 14, 22, 18, 25 | push: ${Math.floor(Math.random() * 12) + 1}`;
    case "dp-1d":
      return `mode: robber | vals: ${randomNums(5, 2, 12).join(", ")}`;
    default:
      return sim.defaultInput;
  }
}
