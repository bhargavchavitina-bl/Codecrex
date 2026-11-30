import React, { Component, useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useThree } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";
import { Box, RotateCcw } from "lucide-react";
import type { AlgoStep, SceneFrame } from "../../algo-lab/types";
import { PedestalAndSortStage } from "./scenes/PedestalAndSortStage";
import { HashAndLinearStage } from "./scenes/HashAndLinearStage";
import { TreeAndGraphStage } from "./scenes/TreeAndGraphStage";

function hasWebGLSupport(): boolean {
  if (typeof window === "undefined" || typeof document === "undefined") return false;
  try {
    const canvas = document.createElement("canvas");
    return Boolean(
      window.WebGLRenderingContext &&
        (canvas.getContext("webgl2") || canvas.getContext("webgl") || canvas.getContext("experimental-webgl")),
    );
  } catch {
    return false;
  }
}

function getCameraPreset(kind: SceneFrame["kind"]): {
  pos: [number, number, number];
  target: [number, number, number];
  floorY: number;
} {
  switch (kind) {
    case "dp":
      return { pos: [0, 7.6, 10.2], target: [0, -0.35, 0], floorY: -0.65 };
    case "recursion-maze":
      return { pos: [0.1, 6.6, 10.8], target: [-0.2, 0.3, 0], floorY: -0.65 };
    case "graph":
      return { pos: [0, 6.2, 10.6], target: [0, 0.25, 0], floorY: -0.65 };
    case "tree-heap":
      return { pos: [0, 1.8, 11.2], target: [0, 0.2, 0], floorY: -1.75 };
    case "hash":
      return { pos: [0.2, 3.4, 11.0], target: [0.2, 0.7, 0], floorY: -0.75 };
    case "linked-list":
      return { pos: [0.8, 3.5, 10.2], target: [0.8, 0.5, 0], floorY: -0.65 };
    case "stack-queue":
      return { pos: [0, 4.0, 10.4], target: [0, 0.55, 0], floorY: -0.65 };
    case "pedestals":
    default:
      return { pos: [0, 3.0, 10.8], target: [0, 0.85, 0], floorY: -0.65 };
  }
}

const CameraRig: React.FC<{
  resetSignal: number;
  kind: SceneFrame["kind"];
}> = ({ resetSignal, kind }) => {
  const controlsRef = useRef<React.ComponentRef<typeof OrbitControls>>(null);
  const { camera } = useThree();
  const preset = useMemo(() => getCameraPreset(kind), [kind]);

  useEffect(() => {
    camera.position.set(...preset.pos);
    if (controlsRef.current) {
      const ctrl = controlsRef.current as unknown as {
        target?: { set: (x: number, y: number, z: number) => void };
        update?: () => void;
      };
      ctrl.target?.set(...preset.target);
      ctrl.update?.();
    }
  }, [resetSignal, preset, camera]);

  return (
    <OrbitControls
      ref={controlsRef}
      makeDefault
      enableDamping
      dampingFactor={0.08}
      minDistance={4.2}
      maxDistance={20}
      maxPolarAngle={Math.PI / 2 - 0.05}
    />
  );
};

interface BoundaryState {
  hasError: boolean;
}

class CanvasErrorBoundary extends Component<
  { fallback: React.ReactNode; children: React.ReactNode },
  BoundaryState
> {
  state: BoundaryState = { hasError: false };

  static getDerivedStateFromError(): BoundaryState {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) return this.props.fallback;
    return this.props.children;
  }
}

const SceneContent: React.FC<{ frame: SceneFrame }> = ({ frame }) => {
  if (frame.kind === "pedestals") {
    return <PedestalAndSortStage scene={frame} />;
  }
  if (frame.kind === "hash" || frame.kind === "linked-list" || frame.kind === "stack-queue") {
    return <HashAndLinearStage frame={frame} />;
  }
  return <TreeAndGraphStage frame={frame} />;
};

const LEGEND_ITEMS = [
  { label: "Active / Comparing", dot: "#F59E0B", bg: "#FEF3C7", text: "#78350F", border: "#FCD34D" },
  { label: "Swapping / Visiting", dot: "#0284C7", bg: "#E0F2FE", text: "#082F49", border: "#7DD3FC" },
  { label: "Sorted / Found", dot: "#10B981", bg: "#D1FAE5", text: "#065F46", border: "#6EE7B7" },
  { label: "Eliminated", dot: "#EF4444", bg: "#FEE2E2", text: "#991B1B", border: "#FCA5A5" },
];

export const AlgoScene3D: React.FC<{
  step: AlgoStep;
  totalSteps: number;
  simId: string;
  simTitle: string;
}> = ({ step, totalSteps, simId, simTitle }) => {
  const [resetSignal, setResetSignal] = useState(0);
  const [webglReady] = useState(() => hasWebGLSupport());
  const preset = useMemo(() => getCameraPreset(step.scene.kind), [step.scene.kind]);

  // Reset camera framing when user switches simulation
  useEffect(() => {
    setResetSignal((n) => n + 1);
  }, [simId]);

  const fallbackView = (
    <div
      style={{
        height: "100%",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        padding: "24px",
        textAlign: "center",
        background: "linear-gradient(180deg, #F0F9FF 0%, #F8FAFC 100%)",
        color: "#0F172A",
      }}
    >
      <div
        style={{
          width: 48,
          height: 48,
          borderRadius: 12,
          backgroundColor: "#E0F2FE",
          color: "#0369A1",
          display: "grid",
          placeItems: "center",
          marginBottom: 12,
          border: "1px solid #BAE6FD",
        }}
      >
        <Box size={24} />
      </div>
      <div style={{ fontWeight: 700, fontSize: 15, marginBottom: 6 }}>
        3D Stage Preview ({simTitle})
      </div>
      <p style={{ fontSize: 13, color: "#475569", maxWidth: 420, margin: 0 }}>
        {step.narration}
      </p>
    </div>
  );

  return (
    <div
      className="algo-stage-card"
      style={{
        backgroundColor: "#FFFFFF",
        border: "1px solid #E2E8F0",
        borderRadius: 16,
        overflow: "hidden",
        boxShadow: "0 4px 20px -4px rgba(15, 23, 42, 0.06)",
      }}
    >
      {/* Top Bar: Legend & Camera Reset */}
      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 8,
          padding: "10px 14px",
          borderBottom: "1px solid #E2E8F0",
          backgroundColor: "#F8FAFC",
        }}
      >
        <div style={{ display: "flex", flexWrap: "wrap", gap: 6, alignItems: "center" }}>
          {LEGEND_ITEMS.map((item) => (
            <span
              key={item.label}
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 6,
                padding: "3px 9px",
                borderRadius: 999,
                fontSize: 11,
                fontWeight: 600,
                backgroundColor: item.bg,
                color: item.text,
                border: `1px solid ${item.border}`,
              }}
            >
              <span
                style={{
                  width: 8,
                  height: 8,
                  borderRadius: 999,
                  backgroundColor: item.dot,
                }}
              />
              {item.label}
            </span>
          ))}
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <span
            className="algo-orbit-hint"
            style={{ fontSize: 11, color: "#475569", fontWeight: 500 }}
          >
            Drag to orbit · Scroll to zoom · Right-drag to pan
          </span>
          <button
            type="button"
            onClick={() => setResetSignal((n) => n + 1)}
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 5,
              padding: "5px 10px",
              borderRadius: 8,
              border: "1px solid #CBD5E1",
              backgroundColor: "#FFFFFF",
              color: "#0F172A",
              fontSize: 12,
              fontWeight: 600,
              cursor: "pointer",
            }}
          >
            <RotateCcw size={13} />
            Reset camera
          </button>
        </div>
      </div>

      {/* 3D Canvas Area */}
      <div
        className="algo-canvas-wrap"
        style={{
          position: "relative",
          width: "100%",
          height: "clamp(290px, 42vh, 450px)",
          backgroundColor: "#F3F8FD",
        }}
      >
        {webglReady ? (
          <CanvasErrorBoundary fallback={fallbackView}>
            <Canvas
              dpr={[1, 2]}
              camera={{ position: preset.pos, fov: 46, near: 0.1, far: 100 }}
              gl={{ antialias: true, powerPreference: "high-performance" }}
            >
              <color attach="background" args={["#F3F8FD"]} />
              <fog attach="fog" args={["#F3F8FD", 20, 40]} />
              <ambientLight intensity={0.88} />
              <directionalLight position={[6, 12, 8]} intensity={1.15} />
              <directionalLight
                position={[-6, 7, -5]}
                intensity={0.45}
                color="#BAE6FD"
              />
              <gridHelper
                args={[24, 24, "#CBD5E1", "#E2E8F0"]}
                position={[0, preset.floorY, 0]}
              />
              <SceneContent frame={step.scene} />
              <CameraRig resetSignal={resetSignal} kind={step.scene.kind} />
            </Canvas>
          </CanvasErrorBoundary>
        ) : (
          fallbackView
        )}
      </div>

      {/* Bottom Narration Strip */}
      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 10,
          padding: "12px 16px",
          borderTop: "1px solid #E2E8F0",
          backgroundColor: "#FFFFFF",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 10, flex: "1 1 260px" }}>
          <span
            style={{
              padding: "3px 9px",
              borderRadius: 999,
              backgroundColor: "#E0F2FE",
              color: "#082F49",
              border: "1px solid #7DD3FC",
              fontSize: 11,
              fontWeight: 700,
              fontFamily: "var(--font-code, monospace)",
              whiteSpace: "nowrap",
            }}
          >
            Step {step.index + 1} / {Math.max(1, totalSteps)}
          </span>
          <span
            style={{
              fontSize: 14,
              fontWeight: 600,
              color: "#0F172A",
              lineHeight: 1.45,
            }}
          >
            {step.narration}
          </span>
        </div>

        {step.telemetry.note && (
          <span
            style={{
              fontSize: 12,
              fontWeight: 600,
              color: "#0369A1",
              backgroundColor: "#F0F9FF",
              border: "1px solid #BAE6FD",
              borderRadius: 8,
              padding: "4px 10px",
              fontFamily: "var(--font-code, monospace)",
            }}
          >
            {step.telemetry.note}
          </span>
        )}
      </div>
    </div>
  );
};
