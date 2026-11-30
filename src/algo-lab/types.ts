export type AlgoModuleId =
  | "arrays-two-pointers"
  | "sliding-window"
  | "binary-search"
  | "hashing"
  | "linked-lists"
  | "stacks-queues"
  | "recursion-backtracking"
  | "trees-bst"
  | "heaps"
  | "sorting"
  | "graphs"
  | "dynamic-programming";

export type AlgoColorState =
  | "default"
  | "active"
  | "swapping"
  | "sorted"
  | "eliminated";

export type CodeLanguage = "cpp" | "python" | "java" | "js";

export type PresetKind = "best" | "worst" | "random";

export interface PredictQuestion {
  id: string;
  prompt: string;
  options: string[];
  correctIndex: number;
  explanation: string;
  xpReward: number;
}

export interface PedestalItem {
  id: string;
  value: number | string;
  heightScale?: number;
  state: AlgoColorState;
  badge?: string;
  yDrop?: number;
  yLift?: number;
  zOffset?: number;
}

export interface PedestalPointer {
  label: string;
  index: number;
  color: AlgoColorState;
}

export type SceneFrame =
  | {
      kind: "pedestals";
      mode: "pedestals" | "water" | "window" | "bridge" | "bars";
      items: PedestalItem[];
      pointers: PedestalPointer[];
      comparePair?: [number, number];
      windowRange?: {
        left: number;
        right: number;
        status: "valid" | "invalid" | "active";
        label?: string;
      };
      waterLevel?: number;
      floatingOrbs?: Array<{ label: string; value: string | number; state: AlgoColorState }>;
      pivotThreshold?: number;
      extraStrip?: Array<{ label: string; state: AlgoColorState }>;
    }
  | {
      kind: "hash";
      incoming: { key: string; targetBucket: number; formula: string } | null;
      bucketCount: number;
      buckets: Array<{
        index: number;
        state: AlgoColorState;
        chain: Array<{ key: string; value: string; state: AlgoColorState }>;
      }>;
      radarBeam?: { fromKey: string; targetBucket: number; hit: boolean };
    }
  | {
      kind: "linked-list";
      pods: Array<{
        id: string;
        value: string | number;
        x: number;
        z: number;
        state: AlgoColorState;
      }>;
      links: Array<{
        fromId: string;
        toId: string;
        reversed?: boolean;
        state: AlgoColorState;
      }>;
      drones: Array<{
        label: string;
        targetId: string | null;
        color: AlgoColorState;
      }>;
      isCycleTrack?: boolean;
    }
  | {
      kind: "stack-queue";
      variant: "stack" | "queue" | "deque";
      inputItems: Array<{ value: string | number; state: AlgoColorState }>;
      inputCursor: number;
      container: Array<{
        id: string;
        value: string | number;
        sublabel?: string;
        state: AlgoColorState;
      }>;
      laserCutIndex?: number;
      output: Array<{ value: string | number; state: AlgoColorState }>;
    }
  | {
      kind: "recursion-maze";
      variant: "nqueens" | "maze" | "tree";
      callStack: Array<{
        id: string;
        label: string;
        detail: string;
        state: AlgoColorState;
      }>;
      boardSize?: number;
      cells?: Array<{
        row: number;
        col: number;
        kind: "empty" | "wall" | "queen" | "orb" | "path" | "dead" | "goal";
        state: AlgoColorState;
        label?: string;
      }>;
      attackLines?: Array<{ from: [number, number]; to: [number, number] }>;
      decisionNodes?: Array<{
        id: string;
        label: string;
        x: number;
        y: number;
        parentId?: string;
        state: AlgoColorState;
      }>;
    }
  | {
      kind: "tree-heap";
      nodes: Array<{
        id: string;
        value: number | string;
        x: number;
        y: number;
        parentId?: string;
        state: AlgoColorState;
        badge?: string;
      }>;
      pulsePath?: string[];
      scannerPlaneY?: number | null;
      zigzagDir?: "L→R" | "R→L";
      dualBeacons?: string[];
      syncedArray?: Array<{ value: number | string; state: AlgoColorState; label?: string }>;
      syncedTitle?: string;
      swapPair?: [string, string];
    }
  | {
      kind: "graph";
      variant?: "network" | "islands";
      nodes: Array<{
        id: string;
        label: string;
        x: number;
        y: number;
        z: number;
        state: AlgoColorState;
        badge?: string;
      }>;
      edges: Array<{
        from: string;
        to: string;
        weight?: number;
        directed?: boolean;
        state: AlgoColorState;
      }>;
      bfsWaveRadius?: number | null;
      bfsOrigin?: [number, number, number];
      runnerNodeId?: string | null;
      gridCells?: Array<{
        r: number;
        c: number;
        isLand: boolean;
        state: AlgoColorState;
        label?: string;
      }>;
      gridSize?: { rows: number; cols: number };
      auxiliaryList?: { title: string; items: string[] };
    }
  | {
      kind: "dp";
      rows: number;
      cols: number;
      rowLabels?: string[];
      colLabels?: string[];
      cells: Array<{
        r: number;
        c: number;
        value: string | number;
        state: AlgoColorState;
      }>;
      dependencyBeams?: Array<{ from: [number, number]; to: [number, number] }>;
    };

export interface AlgoStep {
  index: number;
  narration: string;
  activeLines: Record<CodeLanguage, number>;
  telemetry: {
    comparisons: number;
    swaps: number;
    stackDepth: number;
    note?: string;
  };
  scene: SceneFrame;
  predictQuestion?: PredictQuestion;
}

export interface SimulationDefinition {
  id: string;
  moduleId: AlgoModuleId;
  title: string;
  shortDesc: string;
  timeComplexity: string;
  spaceComplexity: string;
  defaultInput: string;
  inputHint: string;
  inputLabel: string;
  code: Record<CodeLanguage, string[]>;
}

export interface AlgoModuleDefinition {
  id: AlgoModuleId;
  order: string;
  title: string;
  hook: string;
  iconName:
    | "ArrowLeftRight"
    | "PanelLeftOpen"
    | "Split"
    | "Hash"
    | "Link2"
    | "Layers"
    | "GitBranch"
    | "Network"
    | "Triangle"
    | "BarChart3"
    | "Share2"
    | "Grid3X3";
  easyExplanation: string;
  analogy: string;
  simulationIds: string[];
}
