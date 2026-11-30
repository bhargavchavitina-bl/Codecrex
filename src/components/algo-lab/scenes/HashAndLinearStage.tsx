import React, { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import type { SceneFrame } from "../../../algo-lab/types";
import {
  CylinderBeam,
  FloatingLabel,
  SmoothGroup,
  STATE_STYLE,
} from "./sceneTheme";

type HashFrame = Extract<SceneFrame, { kind: "hash" }>;
type LinkedListFrame = Extract<SceneFrame, { kind: "linked-list" }>;
type StackQueueFrame = Extract<SceneFrame, { kind: "stack-queue" }>;

const SpinningPortal: React.FC<{ position: [number, number, number] }> = ({
  position,
}) => {
  const outerRef = useRef<THREE.Mesh>(null);
  const innerRef = useRef<THREE.Mesh>(null);

  useFrame((_, delta) => {
    if (outerRef.current) outerRef.current.rotation.z += delta * 1.4;
    if (innerRef.current) innerRef.current.rotation.z -= delta * 2.1;
  });

  return (
    <group position={position}>
      <mesh ref={outerRef}>
        <torusGeometry args={[0.92, 0.08, 16, 48]} />
        <meshStandardMaterial
          color="#0284C7"
          emissive="#38BDF8"
          emissiveIntensity={0.6}
          roughness={0.25}
          metalness={0.35}
        />
      </mesh>
      <mesh ref={innerRef}>
        <torusGeometry args={[0.62, 0.05, 14, 36]} />
        <meshStandardMaterial
          color="#7DD3FC"
          emissive="#0284C7"
          emissiveIntensity={0.5}
          roughness={0.2}
        />
      </mesh>
      <mesh>
        <sphereGeometry args={[0.24, 20, 20]} />
        <meshStandardMaterial
          color="#E0F2FE"
          emissive="#38BDF8"
          emissiveIntensity={0.75}
          transparent
          opacity={0.85}
        />
      </mesh>
    </group>
  );
};

const HashStage: React.FC<{ frame: HashFrame }> = ({ frame }) => {
  const count = Math.max(1, frame.bucketCount);
  const spacing = Math.min(1.55, 7.6 / count);
  const startX = 1.6 - ((count - 1) * spacing) / 2;

  const getBucketX = (idx: number) => startX + idx * spacing;

  return (
    <group>
      {/* Hash Function Portal on left */}
      <SpinningPortal position={[-4.1, 1.35, 0]} />
      <FloatingLabel
        position={[-4.1, 2.7, 0]}
        text={`hash(k) % ${frame.bucketCount}`}
        subtext="Hash Portal"
        state="swapping"
      />

      {/* Incoming key block flying into portal */}
      {frame.incoming && (
        <SmoothGroup targetPosition={[-2.6, 1.35, 0.25]}>
          <mesh rotation={[0.25, 0.45, 0]}>
            <boxGeometry args={[0.72, 0.72, 0.72]} />
            <meshStandardMaterial
              color={STATE_STYLE.active.mesh}
              emissive={STATE_STYLE.active.emissive}
              emissiveIntensity={0.45}
              roughness={0.25}
            />
          </mesh>
          <FloatingLabel
            position={[0, 0.9, 0]}
            text={frame.incoming.key}
            subtext={frame.incoming.formula}
            state="active"
          />
          <CylinderBeam
            start={[0.45, 0, 0]}
            end={[
              getBucketX(frame.incoming.targetBucket) + 2.6 - 0.15,
              -1.1,
              -0.25,
            ]}
            color="#0284C7"
            radius={0.035}
            arrowHead
          />
        </SmoothGroup>
      )}

      {/* Radar search beam */}
      {frame.radarBeam && (
        <CylinderBeam
          start={[-3.3, 1.35, 0]}
          end={[getBucketX(frame.radarBeam.targetBucket), 0.15, 0]}
          color={frame.radarBeam.hit ? "#10B981" : "#F59E0B"}
          radius={0.045}
          arrowHead
        />
      )}
      {frame.radarBeam && (
        <FloatingLabel
          position={[
            (-3.3 + getBucketX(frame.radarBeam.targetBucket)) / 2,
            1.45,
            0.35,
          ]}
          text={frame.radarBeam.hit ? `HIT: ${frame.radarBeam.fromKey}` : `Lookup: ${frame.radarBeam.fromKey}`}
          subtext={`Bucket #${frame.radarBeam.targetBucket}`}
          state={frame.radarBeam.hit ? "sorted" : "active"}
          compact
        />
      )}

      {/* 3D Bucket Locker Wall */}
      {frame.buckets.map((bucket) => {
        const bx = getBucketX(bucket.index);
        const st = STATE_STYLE[bucket.state];
        return (
          <group key={bucket.index} position={[bx, 0, 0]}>
            {/* Locker base */}
            <mesh position={[0, -0.42, 0]}>
              <boxGeometry args={[spacing * 0.78, 0.34, 1.05]} />
              <meshStandardMaterial
                color={st.mesh}
                emissive={st.emissive}
                emissiveIntensity={st.emissiveIntensity}
                roughness={0.35}
              />
            </mesh>
            {/* Open slot frame back */}
            <mesh position={[0, 0.45, -0.48]}>
              <boxGeometry args={[spacing * 0.74, 1.55, 0.08]} />
              <meshStandardMaterial
                color="#E2E8F0"
                transparent
                opacity={0.45}
                roughness={0.4}
              />
            </mesh>
            <FloatingLabel
              position={[0, -0.92, 0.35]}
              text={`B${bucket.index}`}
              state={bucket.state}
              compact
            />

            {/* Chained collision nodes stacked upwards */}
            {bucket.chain.map((entry, cIdx) => {
              const est = STATE_STYLE[entry.state];
              const cy = 0.25 + cIdx * 0.85;
              return (
                <SmoothGroup
                  key={`${bucket.index}-${entry.key}-${cIdx}`}
                  targetPosition={[0, cy, 0]}
                >
                  {cIdx > 0 && (
                    <CylinderBeam
                      start={[0, -0.45, 0]}
                      end={[0, -0.05, 0]}
                      color="#64748B"
                      radius={0.028}
                    />
                  )}
                  <mesh>
                    <boxGeometry args={[spacing * 0.68, 0.52, 0.72]} />
                    <meshStandardMaterial
                      color={est.mesh}
                      emissive={est.emissive}
                      emissiveIntensity={est.emissiveIntensity}
                      roughness={0.28}
                    />
                  </mesh>
                  <FloatingLabel
                    position={[0, 0.44, 0.4]}
                    text={`${entry.key}${entry.value ? `: ${entry.value}` : ""}`}
                    state={entry.state}
                    compact
                  />
                </SmoothGroup>
              );
            })}
          </group>
        );
      })}
    </group>
  );
};

const LinkedListStage: React.FC<{ frame: LinkedListFrame }> = ({ frame }) => {
  const podMap = useMemo(() => {
    const map = new Map<string, LinkedListFrame["pods"][number]>();
    frame.pods.forEach((p) => map.set(p.id, p));
    return map;
  }, [frame.pods]);

  const maxX = useMemo(
    () =>
      frame.pods.reduce((acc, p) => Math.max(acc, p.x), 2.5),
    [frame.pods],
  );

  // Stack labels cleanly if multiple drones share the same targetId
  const droneOffsetMap = useMemo(() => {
    const counts = new Map<string, number>();
    return frame.drones.map((d) => {
      const k = d.targetId ?? "__NULL__";
      const count = counts.get(k) ?? 0;
      counts.set(k, count + 1);
      return count;
    });
  }, [frame.drones]);

  return (
    <group>
      {/* Cycle track floor ring when Floyd cycle track is active */}
      {frame.isCycleTrack && (
        <mesh position={[1.4, -0.48, 0.2]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[1.65, 1.92, 48]} />
          <meshStandardMaterial
            color="#38BDF8"
            emissive="#0284C7"
            emissiveIntensity={0.45}
            transparent
            opacity={0.45}
            side={THREE.DoubleSide}
          />
        </mesh>
      )}

      {/* NULL terminator pylon */}
      <group position={[maxX + 1.9, 0.15, 0]}>
        <mesh>
          <cylinderGeometry args={[0.12, 0.18, 0.85, 16]} />
          <meshStandardMaterial color="#94A3B8" roughness={0.4} />
        </mesh>
        <FloatingLabel
          position={[0, 0.82, 0]}
          text="NULL"
          state="default"
          compact
        />
      </group>

      {/* Pods */}
      {frame.pods.map((pod) => {
        const st = STATE_STYLE[pod.state];
        return (
          <SmoothGroup key={pod.id} targetPosition={[pod.x, 0.35, pod.z]}>
            <mesh>
              <sphereGeometry args={[0.42, 24, 24]} />
              <meshStandardMaterial
                color={st.mesh}
                emissive={st.emissive}
                emissiveIntensity={st.emissiveIntensity}
                roughness={0.26}
                metalness={0.18}
              />
            </mesh>
            <mesh rotation={[Math.PI / 2, 0, 0]}>
              <torusGeometry args={[0.52, 0.045, 12, 32]} />
              <meshStandardMaterial
                color={st.badgeBorder}
                emissive={st.emissive}
                emissiveIntensity={0.3}
              />
            </mesh>
            <FloatingLabel
              position={[0, 0.78, 0]}
              text={pod.value}
              state={pod.state}
            />
          </SmoothGroup>
        );
      })}

      {/* Links */}
      {frame.links.map((link, idx) => {
        const from = podMap.get(link.fromId);
        const to = podMap.get(link.toId);
        if (!from || !to) return null;
        const st = STATE_STYLE[link.state];
        const yOff = link.reversed ? 0.72 : 0.35;

        if (from.id === to.id) {
          return (
            <mesh key={`self-${idx}`} position={[from.x, 0.95, from.z]}>
              <torusGeometry args={[0.35, 0.035, 10, 24]} />
              <meshStandardMaterial color={st.badgeBorder} />
            </mesh>
          );
        }

        const dir = new THREE.Vector3(to.x - from.x, 0, to.z - from.z);
        const len = Math.max(0.01, dir.length());
        dir.normalize();
        const startPos: [number, number, number] = [
          from.x + dir.x * 0.48,
          yOff,
          from.z + dir.z * 0.48,
        ];
        const endPos: [number, number, number] = [
          from.x + dir.x * Math.max(0.55, len - 0.48),
          yOff,
          from.z + dir.z * Math.max(0.55, len - 0.48),
        ];

        return (
          <CylinderBeam
            key={`${link.fromId}-${link.toId}-${idx}`}
            start={startPos}
            end={endPos}
            color={link.state === "default" ? "#64748B" : st.badgeBorder}
            radius={0.04}
            arrowHead
          />
        );
      })}

      {/* Hovering Pointer Drones */}
      {frame.drones.map((drone, idx) => {
        const target = drone.targetId ? podMap.get(drone.targetId) : null;
        const dx = target ? target.x : maxX + 1.9;
        const dz = target ? target.z : 0;
        const dy = 1.85 + droneOffsetMap[idx] * 0.62;
        const st = STATE_STYLE[drone.color];

        return (
          <SmoothGroup key={drone.label} targetPosition={[dx, dy, dz]}>
            <mesh rotation={[Math.PI, 0, 0]}>
              <coneGeometry args={[0.18, 0.34, 6]} />
              <meshStandardMaterial
                color={st.mesh}
                emissive={st.emissive}
                emissiveIntensity={0.45}
              />
            </mesh>
            <CylinderBeam
              start={[0, -0.18, 0]}
              end={[0, -(dy - 0.8), 0]}
              color={st.badgeBorder}
              radius={0.018}
              opacity={0.75}
            />
            <FloatingLabel
              position={[0, 0.38, 0]}
              text={drone.label}
              state={drone.color}
              compact
            />
          </SmoothGroup>
        );
      })}
    </group>
  );
};

const StackQueueStage: React.FC<{ frame: StackQueueFrame }> = ({ frame }) => {
  const isStack = frame.variant === "stack";
  const inCount = frame.inputItems.length;
  const inStartX = -((inCount - 1) * 0.95) / 2;

  const contLen = Math.max(1, frame.container.length);
  const outLen = Math.max(1, frame.output.length);

  return (
    <group>
      {/* Back Input Conveyor */}
      <group position={[0, -0.35, -2.15]}>
        <mesh position={[0, -0.14, 0]}>
          <boxGeometry args={[Math.max(5.2, inCount * 1.05), 0.14, 1.1]} />
          <meshStandardMaterial color="#CBD5E1" roughness={0.5} />
        </mesh>
        <FloatingLabel
          position={[inStartX - 1.35, 0.25, 0]}
          text="INPUT"
          state="default"
          compact
        />
        {frame.inputItems.map((item, idx) => {
          const st = STATE_STYLE[item.state];
          const isCur = idx === frame.inputCursor;
          return (
            <group key={`in-${idx}`} position={[inStartX + idx * 0.95, 0.22, 0]}>
              <mesh>
                <boxGeometry args={[0.64, 0.44, 0.64]} />
                <meshStandardMaterial
                  color={st.mesh}
                  emissive={st.emissive}
                  emissiveIntensity={st.emissiveIntensity}
                />
              </mesh>
              <FloatingLabel
                position={[0, isCur ? 0.62 : 0.48, 0]}
                text={item.value}
                subtext={isCur ? "NEXT" : undefined}
                state={isCur ? "active" : item.state}
                compact
              />
            </group>
          );
        })}
      </group>

      {/* Center Container: Vertical LIFO Glass Tube or Horizontal Queue/Deque Track */}
      {isStack ? (
        <group position={[0, 0, 0]}>
          {/* Metallic floor ring */}
          <mesh position={[0, -0.45, 0]}>
            <cylinderGeometry args={[1.08, 1.16, 0.18, 32]} />
            <meshStandardMaterial color="#64748B" roughness={0.35} metalness={0.3} />
          </mesh>
          {/* Translucent LIFO glass cylinder */}
          <mesh position={[0, 1.35, 0]}>
            <cylinderGeometry args={[1.02, 1.02, 3.55, 32, 1, true]} />
            <meshStandardMaterial
              color="#7DD3FC"
              transparent
              opacity={0.18}
              roughness={0.15}
              side={THREE.DoubleSide}
            />
          </mesh>
          <FloatingLabel
            position={[-1.65, 1.35, 0]}
            text="LIFO STACK"
            state="swapping"
            compact
          />

          {frame.container.map((item, idx) => {
            const st = STATE_STYLE[item.state];
            const iy = -0.05 + idx * 0.68;
            return (
              <SmoothGroup key={item.id} targetPosition={[0, iy, 0]}>
                <mesh>
                  <cylinderGeometry args={[0.84, 0.84, 0.46, 28]} />
                  <meshStandardMaterial
                    color={st.mesh}
                    emissive={st.emissive}
                    emissiveIntensity={st.emissiveIntensity}
                    roughness={0.28}
                  />
                </mesh>
                <FloatingLabel
                  position={[1.38, 0.05, 0]}
                  text={item.value}
                  subtext={item.sublabel}
                  state={item.state}
                  compact
                />
              </SmoothGroup>
            );
          })}

          {/* Horizontal Monotonic Laser Cut Plane */}
          {frame.laserCutIndex !== undefined && (
            <group position={[0, -0.05 + frame.laserCutIndex * 0.68, 0]}>
              <mesh rotation={[Math.PI / 2, 0, 0]}>
                <torusGeometry args={[1.18, 0.04, 12, 36]} />
                <meshStandardMaterial
                  color="#EF4444"
                  emissive="#EF4444"
                  emissiveIntensity={0.75}
                />
              </mesh>
            </group>
          )}
        </group>
      ) : (
        <group position={[0, 0, 0]}>
          {/* Horizontal FIFO / Deque Track */}
          <mesh position={[0, -0.25, 0]}>
            <boxGeometry args={[Math.max(5.6, contLen * 1.25), 0.14, 1.35]} />
            <meshStandardMaterial color="#BAE6FD" roughness={0.35} />
          </mesh>
          {/* Left Front Gate & Right Back Gate */}
          <mesh position={[-Math.max(2.9, contLen * 0.65), 0.35, 0]}>
            <torusGeometry args={[0.72, 0.05, 12, 30]} />
            <meshStandardMaterial color="#10B981" emissive="#10B981" emissiveIntensity={0.4} />
          </mesh>
          <FloatingLabel
            position={[-Math.max(2.9, contLen * 0.65), 1.35, 0]}
            text={frame.variant === "deque" ? "FRONT ↔" : "← OUT (FRONT)"}
            state="sorted"
            compact
          />
          <mesh position={[Math.max(2.9, contLen * 0.65), 0.35, 0]}>
            <torusGeometry args={[0.72, 0.05, 12, 30]} />
            <meshStandardMaterial color="#0284C7" emissive="#38BDF8" emissiveIntensity={0.4} />
          </mesh>
          <FloatingLabel
            position={[Math.max(2.9, contLen * 0.65), 1.35, 0]}
            text={frame.variant === "deque" ? "↔ BACK" : "IN (BACK) ←"}
            state="swapping"
            compact
          />

          {frame.container.map((item, idx) => {
            const st = STATE_STYLE[item.state];
            const ix = (idx - (contLen - 1) / 2) * 1.16;
            return (
              <SmoothGroup key={item.id} targetPosition={[ix, 0.25, 0]}>
                <mesh>
                  <boxGeometry args={[0.88, 0.72, 0.88]} />
                  <meshStandardMaterial
                    color={st.mesh}
                    emissive={st.emissive}
                    emissiveIntensity={st.emissiveIntensity}
                    roughness={0.28}
                  />
                </mesh>
                <FloatingLabel
                  position={[0, 0.78, 0]}
                  text={item.value}
                  subtext={item.sublabel}
                  state={item.state}
                />
              </SmoothGroup>
            );
          })}
        </group>
      )}

      {/* Front Output Tray */}
      {frame.output.length > 0 && (
        <group position={[0, -0.35, 2.2]}>
          <mesh position={[0, -0.14, 0]}>
            <boxGeometry args={[Math.max(3.4, outLen * 1.05), 0.14, 1.05]} />
            <meshStandardMaterial color="#D1FAE5" roughness={0.4} />
          </mesh>
          <FloatingLabel
            position={[-((outLen - 1) * 0.95) / 2 - 1.35, 0.25, 0]}
            text="OUTPUT"
            state="sorted"
            compact
          />
          {frame.output.map((out, idx) => {
            const st = STATE_STYLE[out.state];
            const ox = (idx - (outLen - 1) / 2) * 0.95;
            return (
              <SmoothGroup key={`out-${idx}`} targetPosition={[ox, 0.22, 0]}>
                <mesh>
                  <boxGeometry args={[0.66, 0.44, 0.66]} />
                  <meshStandardMaterial
                    color={st.mesh}
                    emissive={st.emissive}
                    emissiveIntensity={st.emissiveIntensity}
                  />
                </mesh>
                <FloatingLabel
                  position={[0, 0.56, 0]}
                  text={out.value}
                  state={out.state}
                  compact
                />
              </SmoothGroup>
            );
          })}
        </group>
      )}
    </group>
  );
};

export const HashAndLinearStage: React.FC<{
  frame: HashFrame | LinkedListFrame | StackQueueFrame;
}> = ({ frame }) => {
  if (frame.kind === "hash") return <HashStage frame={frame} />;
  if (frame.kind === "linked-list") return <LinkedListStage frame={frame} />;
  return <StackQueueStage frame={frame} />;
};
