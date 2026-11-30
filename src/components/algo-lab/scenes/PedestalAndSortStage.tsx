import React from "react";
import type { SceneFrame } from "../../../algo-lab/types";
import { CylinderBeam, FloatingLabel, SmoothGroup, STATE_STYLE } from "./sceneTheme";

type PedestalScene = Extract<SceneFrame, { kind: "pedestals" }>;

export const PedestalAndSortStage: React.FC<{ scene: PedestalScene }> = ({ scene }) => {
  const n = scene.items.length;
  const spacing = n > 8 ? 1.12 : 1.32;
  const xAt = (idx: number) => (idx - (n - 1) / 2) * spacing;
  const isBars = scene.mode === "bars" || scene.mode === "water";

  return (
    <group position={[0, -0.8, 0]}>
      {/* Architectural Grid Pedestal Base Plate */}
      <mesh position={[0, -0.08, 0]} receiveShadow>
        <boxGeometry args={[Math.max(10, n * spacing + 2.5), 0.12, 4.4]} />
        <meshStandardMaterial color="#E6F0FA" roughness={0.6} />
      </mesh>

      {/* Pedestals / Bars / Bridge Tiles */}
      {scene.items.map((item, idx) => {
        const st = STATE_STYLE[item.state];
        const barH = isBars
          ? Math.max(0.5, (item.heightScale || 1) * 1.45)
          : scene.mode === "bridge"
          ? 0.45
          : 0.7;
        const baseY =
          (item.yDrop ?? 0) + (item.yLift ?? 0) + (scene.mode === "bridge" ? 0.55 : barH / 2);
        const x = xAt(idx);
        const z = item.zOffset ?? 0;

        return (
          <SmoothGroup key={item.id} targetPosition={[x, baseY, z]}>
            {/* Glow base pad */}
            {scene.mode !== "bridge" && (
              <mesh position={[0, -barH / 2 + 0.04, 0]}>
                <boxGeometry args={[0.96, 0.08, 0.96]} />
                <meshStandardMaterial color="#BAE6FD" emissive="#0284C7" emissiveIntensity={0.12} />
              </mesh>
            )}

            {/* Main 3D Pedestal or Bar */}
            <mesh castShadow receiveShadow>
              <boxGeometry
                args={[
                  scene.mode === "bridge" ? 1.02 : 0.82,
                  barH,
                  scene.mode === "bridge" ? 1.45 : 0.82,
                ]}
              />
              <meshStandardMaterial
                color={st.mesh}
                emissive={st.emissive}
                emissiveIntensity={st.emissiveIntensity}
                roughness={0.32}
                metalness={0.08}
                transparent={item.state === "eliminated" && scene.mode === "bridge"}
                opacity={item.state === "eliminated" && scene.mode === "bridge" ? 0.45 : 1}
              />
            </mesh>

            {/* Value floating label */}
            <FloatingLabel
              position={[0, barH / 2 + 0.38, 0]}
              text={item.value}
              subtext={`#${idx}`}
              state={item.state}
              compact
            />
          </SmoothGroup>
        );
      })}

      {/* Robotic Pointer Drones hovering & projecting laser beams */}
      {scene.pointers.map((ptr, idx) => {
        const x = xAt(Math.max(0, Math.min(n - 1, ptr.index)));
        const targetItem = scene.items[Math.max(0, Math.min(n - 1, ptr.index))];
        const targetTop =
          (targetItem?.yDrop ?? 0) +
          (targetItem?.yLift ?? 0) +
          (isBars ? Math.max(0.5, (targetItem?.heightScale || 1) * 1.45) : 0.9);
        const droneY = Math.max(3.1, targetTop + 1.45) + (idx % 2) * 0.45;
        const st = STATE_STYLE[ptr.color];

        return (
          <SmoothGroup key={`${ptr.label}-${idx}`} targetPosition={[x, droneY, targetItem?.zOffset ?? 0]}>
            {/* Drone capsule */}
            <mesh rotation={[0, 0, Math.PI / 4]}>
              <octahedronGeometry args={[0.24, 0]} />
              <meshStandardMaterial
                color={st.mesh}
                emissive={st.emissive}
                emissiveIntensity={0.45}
                metalness={0.4}
                roughness={0.25}
              />
            </mesh>
            <FloatingLabel position={[0, 0.52, 0]} text={ptr.label} state={ptr.color} compact />
            {/* Downward laser beam to pedestal top */}
            <CylinderBeam
              start={[0, -0.22, 0]}
              end={[0, -(droneY - targetTop) + 0.05, 0]}
              radius={0.025}
              color={st.emissive}
              opacity={0.75}
            />
          </SmoothGroup>
        );
      })}

      {/* Pair comparison laser arc */}
      {scene.comparePair && (
        <CylinderBeam
          start={[xAt(scene.comparePair[0]), 2.2, 0]}
          end={[xAt(scene.comparePair[1]), 2.2, 0]}
          radius={0.032}
          color="#F59E0B"
          opacity={0.85}
        />
      )}

      {/* Translucent 3D Glass Window Frame (Sliding Window & Container Water Wall) */}
      {scene.windowRange && (
        <SmoothGroup
          targetPosition={[
            (xAt(scene.windowRange.left) + xAt(scene.windowRange.right)) / 2,
            scene.waterLevel ? (scene.waterLevel / 10) * 1.2 + 0.1 : 1.1,
            0,
          ]}
        >
          {(() => {
            const width =
              Math.abs(xAt(scene.windowRange!.right) - xAt(scene.windowRange!.left)) + spacing * 0.9;
            const height = scene.waterLevel ? Math.max(0.5, (scene.waterLevel / 10) * 2.1) : 2.1;
            const boxColor =
              scene.mode === "water"
                ? "#0EA5E9"
                : scene.windowRange!.status === "invalid"
                ? "#EF4444"
                : scene.windowRange!.status === "valid"
                ? "#10B981"
                : "#38BDF8";

            return (
              <group>
                <mesh>
                  <boxGeometry args={[width, height, 1.35]} />
                  <meshStandardMaterial
                    color={boxColor}
                    emissive={boxColor}
                    emissiveIntensity={0.22}
                    transparent
                    opacity={scene.mode === "water" ? 0.36 : 0.16}
                    roughness={0.1}
                  />
                </mesh>
                {scene.windowRange!.label && (
                  <FloatingLabel
                    position={[0, height / 2 + 0.48, 0]}
                    text={scene.windowRange!.label}
                    state={
                      scene.windowRange!.status === "invalid"
                        ? "eliminated"
                        : scene.windowRange!.status === "valid"
                        ? "sorted"
                        : "swapping"
                    }
                  />
                )}
              </group>
            );
          })()}
        </SmoothGroup>
      )}

      {/* Quick Sort Horizontal Pivot Laser Plane */}
      {scene.pivotThreshold !== undefined && (
        <mesh position={[0, scene.pivotThreshold * 1.45, 0]}>
          <boxGeometry args={[n * spacing + 0.6, 0.04, 1.45]} />
          <meshStandardMaterial
            color="#F59E0B"
            emissive="#F59E0B"
            emissiveIntensity={0.5}
            transparent
            opacity={0.75}
          />
        </mesh>
      )}

      {/* Floating Telemetry / Frequency Orbs */}
      {scene.floatingOrbs && scene.floatingOrbs.length > 0 && (
        <group position={[0, 4.15, -0.7]}>
          {scene.floatingOrbs.slice(0, 7).map((orb, idx) => {
            const ox = (idx - (Math.min(scene.floatingOrbs!.length, 7) - 1) / 2) * 1.35;
            const st = STATE_STYLE[orb.state];
            return (
              <group key={`${orb.label}-${idx}`} position={[ox, 0, 0]}>
                <mesh>
                  <sphereGeometry args={[0.24, 18, 18]} />
                  <meshStandardMaterial color={st.mesh} emissive={st.emissive} emissiveIntensity={0.4} />
                </mesh>
                <FloatingLabel position={[0, 0.48, 0]} text={`${orb.label}: ${orb.value}`} state={orb.state} compact />
              </group>
            );
          })}
        </group>
      )}
    </group>
  );
};
