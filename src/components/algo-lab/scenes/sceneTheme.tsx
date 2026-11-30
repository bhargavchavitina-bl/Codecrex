import React, { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { Html } from "@react-three/drei";
import * as THREE from "three";
import type { AlgoColorState } from "../../../algo-lab/types";

export const STATE_STYLE: Record<
  AlgoColorState,
  {
    mesh: string;
    emissive: string;
    emissiveIntensity: number;
    badgeBg: string;
    badgeText: string;
    badgeBorder: string;
  }
> = {
  default: {
    mesh: "#E2E8F0",
    emissive: "#94A3B8",
    emissiveIntensity: 0.08,
    badgeBg: "#FFFFFF",
    badgeText: "#0F172A",
    badgeBorder: "#CBD5E1",
  },
  active: {
    mesh: "#F59E0B",
    emissive: "#F59E0B",
    emissiveIntensity: 0.35,
    badgeBg: "#FEF3C7",
    badgeText: "#78350F",
    badgeBorder: "#F59E0B",
  },
  swapping: {
    mesh: "#38BDF8",
    emissive: "#0284C7",
    emissiveIntensity: 0.35,
    badgeBg: "#E0F2FE",
    badgeText: "#082F49",
    badgeBorder: "#0284C7",
  },
  sorted: {
    mesh: "#10B981",
    emissive: "#059669",
    emissiveIntensity: 0.32,
    badgeBg: "#D1FAE5",
    badgeText: "#065F46",
    badgeBorder: "#10B981",
  },
  eliminated: {
    mesh: "#F87171",
    emissive: "#EF4444",
    emissiveIntensity: 0.2,
    badgeBg: "#FEE2E2",
    badgeText: "#991B1B",
    badgeBorder: "#EF4444",
  },
};

export const SmoothGroup: React.FC<{
  targetPosition: [number, number, number];
  speed?: number;
  children: React.ReactNode;
}> = ({ targetPosition, speed = 8, children }) => {
  const ref = useRef<THREE.Group>(null);
  const vec = useMemo(() => new THREE.Vector3(), []);

  useFrame((_, delta) => {
    if (!ref.current) return;
    vec.set(targetPosition[0], targetPosition[1], targetPosition[2]);
    ref.current.position.lerp(vec, Math.min(1, delta * speed));
  });

  return (
    <group ref={ref} position={targetPosition}>
      {children}
    </group>
  );
};

export const CylinderBeam: React.FC<{
  start: [number, number, number];
  end: [number, number, number];
  radius?: number;
  color: string;
  opacity?: number;
  arrowHead?: boolean;
}> = ({ start, end, radius = 0.035, color, opacity = 0.9, arrowHead = false }) => {
  const { mid, length, quaternion, headPos } = useMemo(() => {
    const s = new THREE.Vector3(...start);
    const e = new THREE.Vector3(...end);
    const dir = e.clone().sub(s);
    const len = Math.max(dir.length(), 0.001);
    const m = s.clone().addScaledVector(dir, 0.5);
    const q = new THREE.Quaternion().setFromUnitVectors(
      new THREE.Vector3(0, 1, 0),
      dir.clone().normalize(),
    );
    const hp = s.clone().addScaledVector(dir, arrowHead ? 0.72 : 0.5);
    return {
      mid: [m.x, m.y, m.z] as [number, number, number],
      length: len,
      quaternion: q,
      headPos: [hp.x, hp.y, hp.z] as [number, number, number],
    };
  }, [start, end, arrowHead]);

  return (
    <group>
      <mesh position={mid} quaternion={quaternion}>
        <cylinderGeometry args={[radius, radius, length, 10]} />
        <meshStandardMaterial
          color={color}
          emissive={color}
          emissiveIntensity={0.4}
          transparent={opacity < 1}
          opacity={opacity}
        />
      </mesh>
      {arrowHead && (
        <mesh position={headPos} quaternion={quaternion}>
          <coneGeometry args={[radius * 3.1, radius * 7, 10]} />
          <meshStandardMaterial color={color} emissive={color} emissiveIntensity={0.45} />
        </mesh>
      )}
    </group>
  );
};

export const FloatingLabel: React.FC<{
  position: [number, number, number];
  text: string | number;
  subtext?: string;
  state?: AlgoColorState;
  compact?: boolean;
}> = ({ position, text, subtext, state = "default", compact = false }) => {
  const st = STATE_STYLE[state];
  return (
    <Html position={position} center distanceFactor={11} zIndexRange={[5, 0]}>
      <div
        style={{
          backgroundColor: st.badgeBg,
          color: st.badgeText,
          border: `1.5px solid ${st.badgeBorder}`,
          borderRadius: compact ? "6px" : "8px",
          padding: compact ? "1px 6px" : "3px 8px",
          fontFamily: "var(--font-code, monospace)",
          fontSize: compact ? "11px" : "12px",
          fontWeight: 700,
          lineHeight: 1.25,
          whiteSpace: "nowrap",
          boxShadow: "0 2px 8px rgba(15, 23, 42, 0.14)",
          pointerEvents: "none",
          textAlign: "center",
        }}
      >
        <div>{text}</div>
        {subtext && (
          <div style={{ fontSize: "9px", fontWeight: 600, opacity: 0.9 }}>{subtext}</div>
        )}
      </div>
    </Html>
  );
};
