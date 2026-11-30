import type {
  AlgoColorState,
  AlgoStep,
  CodeLanguage,
  PedestalItem,
  PredictQuestion,
  SceneFrame,
} from "../types";

export function parseNumberList(raw: string, fallback: number[], maxLen = 10): number[] {
  const nums = raw
    .split(/[\s,]+/)
    .map((x) => Number(x.trim()))
    .filter((n) => Number.isFinite(n));
  if (nums.length < 2) return [...fallback];
  return nums.slice(0, maxLen).map((n) => Math.round(n));
}

export function parseArrayAndParam(
  raw: string,
  defaultArr: number[],
  defaultParam: number,
  maxLen = 10,
): { arr: number[]; param: number } {
  const parts = raw.split("|");
  const arrSource = (parts[0] || "").replace(/^[a-zA-Z]+:/, "");
  const arr = parseNumberList(arrSource, defaultArr, maxLen);
  let param = defaultParam;
  if (parts[1]) {
    const numMatch = parts[1].match(/-?\d+/);
    if (numMatch) param = Number(numMatch[0]);
  }
  return { arr, param };
}

export function lineMap(cpp: number, python: number, java: number, js: number): Record<CodeLanguage, number> {
  return { cpp, python, java, js };
}

export function makePedestalItems(
  arr: Array<number | string>,
  states: AlgoColorState[] = [],
  extras: Partial<Record<number, Partial<PedestalItem>>> = {},
): PedestalItem[] {
  const numericVals = arr.map((v) => (typeof v === "number" ? Math.abs(v) : 10));
  const maxVal = Math.max(...numericVals, 1);

  return arr.map((v, idx) => {
    const rawNum = typeof v === "number" ? Math.max(0.4, Math.abs(v) / maxVal) : 0.7;
    return {
      id: `item-${idx}`,
      value: v,
      heightScale: 0.45 + rawNum * 1.45,
      state: states[idx] || "default",
      ...(extras[idx] || {}),
    };
  });
}

export class StepRecorder {
  steps: AlgoStep[] = [];
  comparisons = 0;
  swaps = 0;
  stackDepth = 0;

  push(
    narration: string,
    activeLines: Record<CodeLanguage, number>,
    scene: SceneFrame,
    options?: { note?: string; predictQuestion?: PredictQuestion },
  ): void {
    this.steps.push({
      index: this.steps.length,
      narration,
      activeLines,
      telemetry: {
        comparisons: this.comparisons,
        swaps: this.swaps,
        stackDepth: this.stackDepth,
        note: options?.note,
      },
      scene,
      predictQuestion: options?.predictQuestion,
    });
  }
}
