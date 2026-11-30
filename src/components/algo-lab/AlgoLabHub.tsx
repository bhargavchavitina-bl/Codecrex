import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  ArrowLeftRight,
  ArrowRight,
  BarChart3,
  Box,
  GitBranch,
  Grid3X3,
  Hash,
  Layers,
  Link2,
  Network,
  PanelLeftOpen,
  Share2,
  Sparkles,
  Split,
  Triangle,
} from "lucide-react";
import { ALGO_MODULES, TOTAL_SIMULATION_COUNT } from "../../algo-lab/modulesCatalog";
import type { AlgoModuleDefinition } from "../../algo-lab/types";
import { useStore } from "../../store";

function renderModuleIcon(name: AlgoModuleDefinition["iconName"]) {
  const props = { size: 18 };
  switch (name) {
    case "ArrowLeftRight":
      return <ArrowLeftRight {...props} />;
    case "PanelLeftOpen":
      return <PanelLeftOpen {...props} />;
    case "Split":
      return <Split {...props} />;
    case "Hash":
      return <Hash {...props} />;
    case "Link2":
      return <Link2 {...props} />;
    case "Layers":
      return <Layers {...props} />;
    case "GitBranch":
      return <GitBranch {...props} />;
    case "Network":
      return <Network {...props} />;
    case "Triangle":
      return <Triangle {...props} />;
    case "BarChart3":
      return <BarChart3 {...props} />;
    case "Share2":
      return <Share2 {...props} />;
    case "Grid3X3":
    default:
      return <Grid3X3 {...props} />;
  }
}

export const AlgoLabHub: React.FC = () => {
  const navigate = useNavigate();
  const algoLabXp = useStore((s) => s.algoLabXp || 0);
  const [selectedModuleId, setSelectedModuleId] = useState(ALGO_MODULES[0].id);

  return (
    <div className="content-wrap">
      <div className="page-head">
        <div className="eyebrow">VISUALIZE &amp; PLAY</div>
        <h1>Algorithms, brought to life in 3D.</h1>
        <p>
          Watch data structures move in real time, control every step, and master
          how algorithms think.
        </p>
      </div>

      {/* Quick-Launch Banner */}
      <div className="apt-hero card">
        <div>
          <div className="eyebrow" style={{ color: "#0369A1" }}>
            INTERACTIVE 3D SIMULATION
          </div>
          <h2 style={{ marginTop: 6, marginBottom: 6 }}>
            Ready to step inside an algorithm?
          </h2>
          <p style={{ margin: 0, color: "#475569", maxWidth: 520, fontSize: 14 }}>
            Choose any module to launch its interactive Three.js 3D stage with
            step-by-step code sync, custom inputs, and Next-Move challenges.
          </p>
        </div>

        <div
          className="mixed-start"
          style={{ flexWrap: "wrap", gap: 10, justifyContent: "flex-end" }}
        >
          <select
            aria-label="Choose a 3D Algo Lab module"
            value={selectedModuleId}
            onChange={(e) => setSelectedModuleId(e.target.value as typeof selectedModuleId)}
            style={{
              height: 40,
              padding: "0 12px",
              borderRadius: 10,
              border: "1px solid #CBD5E1",
              backgroundColor: "#FFFFFF",
              color: "#0F172A",
              fontSize: 13.5,
              fontWeight: 600,
              minWidth: 220,
            }}
          >
            {ALGO_MODULES.map((m) => (
              <option key={m.id} value={m.id}>
                {m.order} · {m.title} ({m.simulationIds.length} sims)
              </option>
            ))}
          </select>

          <button
            type="button"
            className="btn btn-primary"
            onClick={() => navigate(`/algo-lab/${selectedModuleId}`)}
            style={{
              height: 40,
              padding: "0 16px",
              fontSize: 13.5,
              fontWeight: 700,
              borderRadius: 10,
            }}
          >
            <Box size={16} />
            Launch 3D Sandbox
            <ArrowRight size={15} />
          </button>
        </div>
      </div>

      {/* Section Header */}
      <div
        className="apt-group-heading"
        style={{
          display: "flex",
          flexWrap: "wrap",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 10,
          marginTop: 26,
          marginBottom: 14,
        }}
      >
        <div>
          <h2 style={{ margin: 0 }}>12 Core DSA Modules in 3D</h2>
          <span style={{ fontSize: 13, color: "#475569" }}>
            {TOTAL_SIMULATION_COUNT} playable simulations across Arrays, Trees, Graphs, Sorting &amp; Dynamic Programming
          </span>
        </div>

        <div
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: 6,
            padding: "6px 12px",
            borderRadius: 999,
            backgroundColor: "#F0F9FF",
            border: "1px solid #BAE6FD",
            color: "#0369A1",
            fontSize: 12.5,
            fontWeight: 700,
          }}
        >
          <Sparkles size={14} />
          {algoLabXp} Algo Lab XP
        </div>
      </div>

      {/* 12 Numbered Module Cards */}
      <div className="apt-grid">
        {ALGO_MODULES.map((mod) => (
          <Link
            key={mod.id}
            to={`/algo-lab/${mod.id}`}
            className="card apt-card"
            style={{
              textDecoration: "none",
              display: "flex",
              flexDirection: "column",
              justifyContent: "space-between",
            }}
          >
            <div>
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  marginBottom: 12,
                }}
              >
                <span
                  className="algo-module-icon"
                  style={{
                    width: 36,
                    height: 36,
                    borderRadius: 10,
                    display: "grid",
                    placeItems: "center",
                    backgroundColor: "#E0F2FE",
                    color: "#0369A1",
                    border: "1px solid #BAE6FD",
                  }}
                >
                  {renderModuleIcon(mod.iconName)}
                </span>
                <span
                  className="apt-order"
                  style={{
                    fontFamily: "var(--font-code, monospace)",
                    fontSize: 12,
                    fontWeight: 700,
                    color: "#475569",
                  }}
                >
                  {mod.order}
                </span>
              </div>

              <h3 style={{ margin: "0 0 6px 0", color: "#0F172A" }}>
                {mod.title}
              </h3>
              <p style={{ margin: 0 }}>{mod.hook}</p>
            </div>

            <div
              className="apt-card-footer"
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                marginTop: 16,
                paddingTop: 12,
                borderTop: "1px solid #F1F5F9",
                fontSize: 12.5,
                fontWeight: 600,
              }}
            >
              <span style={{ color: "#475569" }}>
                {mod.simulationIds.length} simulations
              </span>
              <span
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 4,
                  color: "#0369A1",
                  fontWeight: 700,
                }}
              >
                Learn &amp; simulate
                <ArrowRight size={14} />
              </span>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
};

export default AlgoLabHub;
