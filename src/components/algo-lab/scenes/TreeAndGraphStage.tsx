import React, { useMemo } from "react";
import * as THREE from "three";
import type { SceneFrame } from "../../../algo-lab/types";
import {
  CylinderBeam,
  FloatingLabel,
  SmoothGroup,
  STATE_STYLE,
} from "./sceneTheme";

type TreeHeapFrame = Extract<SceneFrame, { kind: "tree-heap" }>;
type GraphFrame = Extract<SceneFrame, { kind: "graph" }>;
type RecursionMazeFrame = Extract<SceneFrame, { kind: "recursion-maze" }>;
type DpFrame = Extract<SceneFrame, { kind: "dp" }>;

const TreeHeapStage: React.FC<{ frame: TreeHeapFrame }> = ({ frame }) => {
  const nodeMap = useMemo(() => {
    const m = new Map<string, TreeHeapFrame["nodes"][number]>();
    frame.nodes.forEach((n) => m.set(n.id, n));
    return m;
  }, [frame.nodes]);

  const pulseSet = useMemo(
    () => new Set(frame.pulsePath ?? []),
    [frame.pulsePath],
  );
  const beaconSet = useMemo(
    () => new Set(frame.dualBeacons ?? []),
    [frame.dualBeacons],
  );

  const yOffset = frame.syncedArray ? 0.55 : 0.2;

  return (
    <group>
      {/* Horizontal Level-Order / Zigzag Scanner Plane */}
      {frame.scannerPlaneY !== undefined && frame.scannerPlaneY !== null && (
        <SmoothGroup targetPosition={[0, frame.scannerPlaneY + yOffset, 0]}>
          <mesh>
            <boxGeometry args={[8.4, 0.08, 1.5]} />
            <meshStandardMaterial
              color="#38BDF8"
              emissive="#0284C7"
              emissiveIntensity={0.4}
              transparent
              opacity={0.28}
            />
          </mesh>
          <FloatingLabel
            position={[-4.6, 0.15, 0]}
            text={frame.zigzagDir ? `Scan ${frame.zigzagDir}` : "Level Scan"}
            state="swapping"
            compact
          />
        </SmoothGroup>
      )}

      {/* Tree Branches */}
      {frame.nodes.map((node) => {
        if (!node.parentId) return null;
        const parent = nodeMap.get(node.parentId);
        if (!parent) return null;
        const isHot = pulseSet.has(node.id) && pulseSet.has(parent.id);
        return (
          <CylinderBeam
            key={`edge-${parent.id}-${node.id}`}
            start={[parent.x, parent.y + yOffset, 0]}
            end={[node.x, node.y + yOffset, 0]}
            color={isHot ? "#F59E0B" : "#94A3B8"}
            radius={isHot ? 0.048 : 0.03}
          />
        );
      })}

      {/* Swap Pair Arc Beam */}
      {frame.swapPair &&
        (() => {
          const a = nodeMap.get(frame.swapPair[0]);
          const b = nodeMap.get(frame.swapPair[1]);
          if (!a || !b) return null;
          return (
            <CylinderBeam
              start={[a.x, a.y + yOffset, 0.25]}
              end={[b.x, b.y + yOffset, 0.25]}
              color="#0284C7"
              radius={0.045}
            />
          );
        })()}

      {/* Tree / Heap Nodes */}
      {frame.nodes.map((node) => {
        const st = STATE_STYLE[node.state];
        const hasBeacon = beaconSet.has(node.id);
        return (
          <SmoothGroup
            key={node.id}
            targetPosition={[node.x, node.y + yOffset, 0]}
          >
            <mesh>
              <sphereGeometry args={[0.38, 24, 24]} />
              <meshStandardMaterial
                color={st.mesh}
                emissive={st.emissive}
                emissiveIntensity={st.emissiveIntensity}
                roughness={0.25}
              />
            </mesh>
            {hasBeacon && (
              <group>
                <mesh rotation={[Math.PI / 2, 0, 0]}>
                  <torusGeometry args={[0.56, 0.045, 12, 32]} />
                  <meshStandardMaterial
                    color="#0284C7"
                    emissive="#38BDF8"
                    emissiveIntensity={0.65}
                  />
                </mesh>
                <CylinderBeam
                  start={[0, 0.45, 0]}
                  end={[0, 1.55, 0]}
                  color="#38BDF8"
                  radius={0.03}
                  opacity={0.7}
                />
              </group>
            )}
            <FloatingLabel
              position={[0, 0.62, 0.25]}
              text={node.value}
              subtext={node.badge}
              state={node.state}
            />
          </SmoothGroup>
        );
      })}

      {/* Synced Array Strip Underneath */}
      {frame.syncedArray && frame.syncedArray.length > 0 && (
        <group position={[0, -1.35, 1.65]}>
          {frame.syncedTitle && (
            <FloatingLabel
              position={[
                -((frame.syncedArray.length - 1) * 0.92) / 2 - 1.35,
                0.28,
                0,
              ]}
              text={frame.syncedTitle}
              state="swapping"
              compact
            />
          )}
          {frame.syncedArray.map((cell, idx) => {
            const len = frame.syncedArray?.length ?? 1;
            const cx = (idx - (len - 1) / 2) * 0.92;
            const st = STATE_STYLE[cell.state];
            return (
              <SmoothGroup key={`arr-${idx}`} targetPosition={[cx, 0, 0]}>
                <mesh>
                  <boxGeometry args={[0.74, 0.36, 0.66]} />
                  <meshStandardMaterial
                    color={st.mesh}
                    emissive={st.emissive}
                    emissiveIntensity={st.emissiveIntensity}
                  />
                </mesh>
                <FloatingLabel
                  position={[0, 0.44, 0]}
                  text={cell.value}
                  subtext={cell.label ?? `[${idx}]`}
                  state={cell.state}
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

const GraphStage: React.FC<{ frame: GraphFrame }> = ({ frame }) => {
  const nodeMap = useMemo(() => {
    const m = new Map<string, GraphFrame["nodes"][number]>();
    frame.nodes.forEach((n) => m.set(n.id, n));
    return m;
  }, [frame.nodes]);

  const runnerNode = frame.runnerNodeId ? nodeMap.get(frame.runnerNodeId) : null;

  return (
    <group>
      {/* Islands 3D Grid Mode */}
      {frame.variant === "islands" && frame.gridCells && frame.gridSize && (
        <group position={[0, 0, 0]}>
          {frame.gridCells.map((cell) => {
            const tileSize = Math.min(
              1.05,
              5.8 / Math.max(frame.gridSize?.cols ?? 1, frame.gridSize?.rows ?? 1),
            );
            const cx = (cell.c - (frame.gridSize!.cols - 1) / 2) * (tileSize + 0.1);
            const cz = (cell.r - (frame.gridSize!.rows - 1) / 2) * (tileSize + 0.1);
            const h = cell.isLand ? (cell.state === "default" ? 0.45 : 0.65) : 0.16;
            const st = cell.isLand
              ? STATE_STYLE[cell.state]
              : {
                  mesh: "#BAE6FD",
                  emissive: "#0284C7",
                  emissiveIntensity: 0.08,
                };
            return (
              <SmoothGroup
                key={`isl-${cell.r}-${cell.c}`}
                targetPosition={[cx, h / 2 - 0.35, cz]}
              >
                <mesh>
                  <boxGeometry args={[tileSize, h, tileSize]} />
                  <meshStandardMaterial
                    color={cell.isLand ? st.mesh : "#BAE6FD"}
                    emissive={st.emissive}
                    emissiveIntensity={st.emissiveIntensity}
                    roughness={0.35}
                  />
                </mesh>
                {cell.label && (
                  <FloatingLabel
                    position={[0, h / 2 + 0.35, 0]}
                    text={cell.label}
                    state={cell.state}
                    compact
                  />
                )}
              </SmoothGroup>
            );
          })}
        </group>
      )}

      {/* Standard Network Graph Mode */}
      {frame.variant !== "islands" && (
        <group>
          {/* BFS Expanding Wave Ring */}
          {frame.bfsWaveRadius !== undefined &&
            frame.bfsWaveRadius !== null &&
            frame.bfsOrigin && (
              <mesh
                position={[
                  frame.bfsOrigin[0],
                  -0.25,
                  frame.bfsOrigin[2],
                ]}
                rotation={[-Math.PI / 2, 0, 0]}
              >
                <ringGeometry
                  args={[
                    Math.max(0.1, frame.bfsWaveRadius - 0.12),
                    frame.bfsWaveRadius + 0.08,
                    48,
                  ]}
                />
                <meshStandardMaterial
                  color="#38BDF8"
                  emissive="#0284C7"
                  emissiveIntensity={0.6}
                  transparent
                  opacity={0.55}
                  side={THREE.DoubleSide}
                />
              </mesh>
            )}

          {/* Graph Edges */}
          {frame.edges.map((edge, idx) => {
            const from = nodeMap.get(edge.from);
            const to = nodeMap.get(edge.to);
            if (!from || !to) return null;
            const st = STATE_STYLE[edge.state];
            const dir = new THREE.Vector3(
              to.x - from.x,
              to.y - from.y,
              to.z - from.z,
            );
            const len = Math.max(0.01, dir.length());
            dir.normalize();
            const start: [number, number, number] = [
              from.x + dir.x * 0.48,
              from.y + 0.25 + dir.y * 0.48,
              from.z + dir.z * 0.48,
            ];
            const end: [number, number, number] = [
              from.x + dir.x * Math.max(0.55, len - 0.48),
              from.y + 0.25 + dir.y * Math.max(0.55, len - 0.48),
              from.z + dir.z * Math.max(0.55, len - 0.48),
            ];
            const mid: [number, number, number] = [
              (from.x + to.x) / 2,
              (from.y + to.y) / 2 + 0.55,
              (from.z + to.z) / 2,
            ];

            return (
              <group key={`ge-${edge.from}-${edge.to}-${idx}`}>
                <CylinderBeam
                  start={start}
                  end={end}
                  color={edge.state === "default" ? "#94A3B8" : st.badgeBorder}
                  radius={edge.state === "default" ? 0.032 : 0.052}
                  arrowHead={Boolean(edge.directed)}
                />
                {edge.weight !== undefined && (
                  <FloatingLabel
                    position={mid}
                    text={edge.weight}
                    state={edge.state}
                    compact
                  />
                )}
              </group>
            );
          })}

          {/* Graph Floating Island Nodes */}
          {frame.nodes.map((node) => {
            const st = STATE_STYLE[node.state];
            return (
              <SmoothGroup
                key={node.id}
                targetPosition={[node.x, node.y + 0.25, node.z]}
              >
                <mesh position={[0, -0.28, 0]}>
                  <cylinderGeometry args={[0.56, 0.48, 0.16, 6]} />
                  <meshStandardMaterial
                    color={st.mesh}
                    emissive={st.emissive}
                    emissiveIntensity={st.emissiveIntensity * 0.7}
                  />
                </mesh>
                <mesh>
                  <sphereGeometry args={[0.36, 22, 22]} />
                  <meshStandardMaterial
                    color={st.mesh}
                    emissive={st.emissive}
                    emissiveIntensity={st.emissiveIntensity}
                    roughness={0.25}
                  />
                </mesh>
                <FloatingLabel
                  position={[0, 0.65, 0]}
                  text={node.label}
                  subtext={node.badge}
                  state={node.state}
                />
              </SmoothGroup>
            );
          })}

          {/* DFS Runner Beacon */}
          {runnerNode && (
            <SmoothGroup
              targetPosition={[runnerNode.x, runnerNode.y + 1.38, runnerNode.z]}
            >
              <mesh>
                <octahedronGeometry args={[0.24, 0]} />
                <meshStandardMaterial
                  color="#F59E0B"
                  emissive="#F59E0B"
                  emissiveIntensity={0.6}
                />
              </mesh>
            </SmoothGroup>
          )}
        </group>
      )}

      {/* Auxiliary Queue / Order / Visited Strip */}
      {frame.auxiliaryList && (
        <FloatingLabel
          position={[0, -1.25, 2.7]}
          text={`${frame.auxiliaryList.title}: ${
            frame.auxiliaryList.items.length > 0
              ? frame.auxiliaryList.items.join(" → ")
              : "empty"
          }`}
          state="swapping"
        />
      )}
    </group>
  );
};

const RecursionMazeStage: React.FC<{ frame: RecursionMazeFrame }> = ({ frame }) => {
  const size = frame.boardSize ?? 4;
  const tileSize = Math.min(1.0, 4.2 / Math.max(1, size));
  const arenaX = 1.45;

  const cellCenter = (r: number, c: number): [number, number, number] => [
    arenaX + (c - (size - 1) / 2) * (tileSize + 0.08),
    0.15,
    (r - (size - 1) / 2) * (tileSize + 0.08),
  ];

  const decMap = useMemo(() => {
    const m = new Map<string, NonNullable<RecursionMazeFrame["decisionNodes"]>[number]>();
    frame.decisionNodes?.forEach((d) => m.set(d.id, d));
    return m;
  }, [frame.decisionNodes]);

  return (
    <group>
      {/* Left: Call Stack Frame Tower */}
      <group position={[-4.0, 0, 0]}>
        <mesh position={[0, -0.42, 0]}>
          <cylinderGeometry args={[1.05, 1.15, 0.18, 24]} />
          <meshStandardMaterial color="#64748B" roughness={0.4} />
        </mesh>
        <FloatingLabel
          position={[0, -0.82, 0.4]}
          text="CALL STACK"
          state="swapping"
          compact
        />
        {frame.callStack.map((cf, idx) => {
          const st = STATE_STYLE[cf.state];
          const fy = -0.1 + idx * 0.62;
          return (
            <SmoothGroup key={cf.id} targetPosition={[0, fy, 0]}>
              <mesh>
                <boxGeometry args={[1.75, 0.42, 0.92]} />
                <meshStandardMaterial
                  color={st.mesh}
                  emissive={st.emissive}
                  emissiveIntensity={st.emissiveIntensity}
                />
              </mesh>
              <FloatingLabel
                position={[0, 0.4, 0.42]}
                text={cf.label}
                subtext={cf.detail}
                state={cf.state}
                compact
              />
            </SmoothGroup>
          );
        })}
      </group>

      {/* Right Arena: N-Queens or Maze Cells */}
      {(frame.variant === "nqueens" || frame.variant === "maze") &&
        frame.cells && (
          <group>
            {frame.cells.map((cell) => {
              const [cx, , cz] = cellCenter(cell.row, cell.col);
              const isDark = (cell.row + cell.col) % 2 === 1;
              const st = STATE_STYLE[cell.state];
              const baseColor =
                cell.state !== "default"
                  ? st.mesh
                  : isDark
                    ? "#CBD5E1"
                    : "#F8FAFC";

              return (
                <group key={`cell-${cell.row}-${cell.col}`} position={[cx, -0.25, cz]}>
                  <mesh>
                    <boxGeometry args={[tileSize, 0.16, tileSize]} />
                    <meshStandardMaterial
                      color={baseColor}
                      emissive={st.emissive}
                      emissiveIntensity={cell.state === "default" ? 0.04 : st.emissiveIntensity}
                    />
                  </mesh>

                  {cell.kind === "wall" && (
                    <mesh position={[0, 0.44, 0]}>
                      <boxGeometry args={[tileSize * 0.88, 0.72, tileSize * 0.88]} />
                      <meshStandardMaterial color="#334155" roughness={0.6} />
                    </mesh>
                  )}

                  {cell.kind === "queen" && (
                    <group position={[0, 0.35, 0]}>
                      <mesh position={[0, 0, 0]}>
                        <cylinderGeometry args={[tileSize * 0.28, tileSize * 0.34, 0.45, 18]} />
                        <meshStandardMaterial
                          color={st.mesh}
                          emissive={st.emissive}
                          emissiveIntensity={0.45}
                        />
                      </mesh>
                      <mesh position={[0, 0.32, 0]} rotation={[Math.PI / 2, 0, 0]}>
                        <torusGeometry args={[tileSize * 0.22, 0.05, 10, 20]} />
                        <meshStandardMaterial color="#F59E0B" emissive="#F59E0B" emissiveIntensity={0.5} />
                      </mesh>
                      <mesh position={[0, 0.48, 0]}>
                        <sphereGeometry args={[tileSize * 0.14, 16, 16]} />
                        <meshStandardMaterial color={st.mesh} />
                      </mesh>
                    </group>
                  )}

                  {cell.kind === "orb" && (
                    <mesh position={[0, 0.42, 0]}>
                      <sphereGeometry args={[tileSize * 0.28, 20, 20]} />
                      <meshStandardMaterial
                        color="#F59E0B"
                        emissive="#F59E0B"
                        emissiveIntensity={0.55}
                      />
                    </mesh>
                  )}

                  {cell.kind === "goal" && (
                    <mesh position={[0, 0.45, 0]}>
                      <octahedronGeometry args={[tileSize * 0.28, 0]} />
                      <meshStandardMaterial
                        color="#10B981"
                        emissive="#059669"
                        emissiveIntensity={0.55}
                      />
                    </mesh>
                  )}

                  {cell.label && (
                    <FloatingLabel
                      position={[0, 0.75, 0]}
                      text={cell.label}
                      state={cell.state}
                      compact
                    />
                  )}
                </group>
              );
            })}

            {/* Queen Attack Laser Beams */}
            {frame.attackLines?.map((line, i) => {
              const s = cellCenter(line.from[0], line.from[1]);
              const e = cellCenter(line.to[0], line.to[1]);
              return (
                <CylinderBeam
                  key={`atk-${i}`}
                  start={[s[0], 0.28, s[2]]}
                  end={[e[0], 0.28, e[2]]}
                  color="#EF4444"
                  radius={0.04}
                />
              );
            })}
          </group>
        )}

      {/* Decision Tree Mode (Subsets) */}
      {frame.variant === "tree" && frame.decisionNodes && (
        <group position={[arenaX, 0.25, 0]}>
          {frame.decisionNodes.map((dn) => {
            if (!dn.parentId) return null;
            const p = decMap.get(dn.parentId);
            if (!p) return null;
            return (
              <CylinderBeam
                key={`dt-${p.id}-${dn.id}`}
                start={[p.x, p.y, 0]}
                end={[dn.x, dn.y, 0]}
                color={dn.state === "default" ? "#94A3B8" : STATE_STYLE[dn.state].badgeBorder}
                radius={0.03}
              />
            );
          })}
          {frame.decisionNodes.map((dn) => {
            const st = STATE_STYLE[dn.state];
            return (
              <SmoothGroup key={dn.id} targetPosition={[dn.x, dn.y, 0]}>
                <mesh>
                  <sphereGeometry args={[0.28, 18, 18]} />
                  <meshStandardMaterial
                    color={st.mesh}
                    emissive={st.emissive}
                    emissiveIntensity={st.emissiveIntensity}
                  />
                </mesh>
                <FloatingLabel
                  position={[0, 0.5, 0.2]}
                  text={dn.label}
                  state={dn.state}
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

const DpStage: React.FC<{ frame: DpFrame }> = ({ frame }) => {
  const cellSize = Math.min(
    1.12,
    7.2 / Math.max(1, frame.cols),
    4.6 / Math.max(1, frame.rows),
  );
  const gap = 0.14;
  const step = cellSize + gap;

  const getCellPos = (r: number, c: number): [number, number, number] => [
    (c - (frame.cols - 1) / 2) * step,
    0,
    (r - (frame.rows - 1) / 2) * step,
  ];

  return (
    <group position={[0, 0.2, 0]}>
      {/* Column labels */}
      {frame.colLabels?.map((lbl, c) => {
        const [x, , zTop] = getCellPos(0, c);
        return (
          <FloatingLabel
            key={`cl-${c}`}
            position={[x, 0.25, zTop - step * 0.98]}
            text={lbl}
            state="default"
            compact
          />
        );
      })}

      {/* Row labels */}
      {frame.rowLabels?.map((lbl, r) => {
        const [xLeft, , z] = getCellPos(r, 0);
        return (
          <FloatingLabel
            key={`rl-${r}`}
            position={[xLeft - step * 1.35, 0.25, z]}
            text={lbl}
            state="default"
            compact
          />
        );
      })}

      {/* DP Cells */}
      {frame.cells.map((cell) => {
        const [x, , z] = getCellPos(cell.r, cell.c);
        const st = STATE_STYLE[cell.state];
        const height =
          cell.state === "active" || cell.state === "sorted" ? 0.56 : 0.34;
        return (
          <SmoothGroup
            key={`dp-${cell.r}-${cell.c}`}
            targetPosition={[x, height / 2 - 0.35, z]}
          >
            <mesh>
              <boxGeometry args={[cellSize, height, cellSize]} />
              <meshStandardMaterial
                color={st.mesh}
                emissive={st.emissive}
                emissiveIntensity={st.emissiveIntensity}
                roughness={0.28}
              />
            </mesh>
            <FloatingLabel
              position={[0, height / 2 + 0.36, 0]}
              text={cell.value}
              state={cell.state}
              compact
            />
          </SmoothGroup>
        );
      })}

      {/* Dependency Energy Beams */}
      {frame.dependencyBeams?.map((beam, i) => {
        const from = getCellPos(beam.from[0], beam.from[1]);
        const to = getCellPos(beam.to[0], beam.to[1]);
        return (
          <CylinderBeam
            key={`dep-${i}`}
            start={[from[0], 0.32, from[2]]}
            end={[to[0], 0.52, to[2]]}
            color="#0284C7"
            radius={0.04}
            arrowHead
          />
        );
      })}
    </group>
  );
};

export const TreeAndGraphStage: React.FC<{
  frame: TreeHeapFrame | GraphFrame | RecursionMazeFrame | DpFrame;
}> = ({ frame }) => {
  if (frame.kind === "tree-heap") return <TreeHeapStage frame={frame} />;
  if (frame.kind === "graph") return <GraphStage frame={frame} />;
  if (frame.kind === "recursion-maze") return <RecursionMazeStage frame={frame} />;
  return <DpStage frame={frame} />;
};
