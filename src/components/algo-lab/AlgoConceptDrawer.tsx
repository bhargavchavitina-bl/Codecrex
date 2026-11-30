import React from "react";
import { Activity, BookOpen, Code2, Lightbulb } from "lucide-react";
import type {
  AlgoModuleDefinition,
  AlgoStep,
  CodeLanguage,
  SimulationDefinition,
} from "../../algo-lab/types";

const LANGUAGES: Array<{ id: CodeLanguage; label: string }> = [
  { id: "python", label: "Python" },
  { id: "cpp", label: "C++" },
  { id: "java", label: "Java" },
  { id: "js", label: "JavaScript" },
];

export const AlgoConceptDrawer: React.FC<{
  moduleDef: AlgoModuleDefinition;
  sim: SimulationDefinition;
  step: AlgoStep;
  totalSteps: number;
  language: CodeLanguage;
  onLanguageChange: (lang: CodeLanguage) => void;
}> = ({ moduleDef, sim, step, totalSteps, language, onLanguageChange }) => {
  const codeLines = sim.code[language] ?? sim.code.python;
  const activeLineNum = step.activeLines[language] ?? 1;

  const metrics = [
    {
      label: "Current Step",
      value: `${step.index + 1} / ${Math.max(1, totalSteps)}`,
    },
    {
      label: "Comparisons",
      value: String(step.telemetry.comparisons),
    },
    {
      label: "Swaps / Writes",
      value: String(step.telemetry.swaps),
    },
    {
      label: "Call Stack Depth",
      value: String(step.telemetry.stackDepth),
    },
    {
      label: "Time Complexity",
      value: sim.timeComplexity,
    },
    {
      label: "Space Complexity",
      value: sim.spaceComplexity,
    },
  ];

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
      {/* Live Telemetry & Complexity */}
      <div
        style={{
          backgroundColor: "#FFFFFF",
          border: "1px solid #E2E8F0",
          borderRadius: 16,
          padding: "16px",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 8,
            marginBottom: 12,
          }}
        >
          <Activity size={16} color="#0369A1" />
          <h3
            style={{
              margin: 0,
              fontSize: 13,
              fontWeight: 700,
              letterSpacing: "0.06em",
              textTransform: "uppercase",
              color: "#0369A1",
            }}
          >
            Live Telemetry
          </h3>
        </div>

        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
            gap: 8,
          }}
        >
          {metrics.map((m) => (
            <div
              key={m.label}
              style={{
                padding: "9px 11px",
                borderRadius: 10,
                backgroundColor: "#F8FAFC",
                border: "1px solid #E2E8F0",
              }}
            >
              <div style={{ fontSize: 11, fontWeight: 600, color: "#475569" }}>
                {m.label}
              </div>
              <div
                style={{
                  fontSize: 15,
                  fontWeight: 700,
                  color: "#0F172A",
                  fontFamily: "var(--font-code, monospace)",
                  marginTop: 2,
                }}
              >
                {m.value}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Synchronized Multi-Language Code */}
      <div
        style={{
          backgroundColor: "#FFFFFF",
          border: "1px solid #E2E8F0",
          borderRadius: 16,
          overflow: "hidden",
        }}
      >
        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 8,
            padding: "12px 14px",
            borderBottom: "1px solid #E2E8F0",
            backgroundColor: "#F8FAFC",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 7 }}>
            <Code2 size={16} color="#0369A1" />
            <span
              style={{
                fontSize: 13,
                fontWeight: 700,
                letterSpacing: "0.05em",
                textTransform: "uppercase",
                color: "#0369A1",
              }}
            >
              Live Code Sync
            </span>
          </div>

          <div style={{ display: "flex", flexWrap: "wrap", gap: 4 }}>
            {LANGUAGES.map((lang) => {
              const active = language === lang.id;
              return (
                <button
                  key={lang.id}
                  type="button"
                  onClick={() => onLanguageChange(lang.id)}
                  style={{
                    padding: "4px 9px",
                    borderRadius: 8,
                    border: active ? "1px solid #0369A1" : "1px solid #CBD5E1",
                    backgroundColor: active ? "#0369A1" : "#FFFFFF",
                    color: active ? "#FFFFFF" : "#0F172A",
                    fontSize: 12,
                    fontWeight: 700,
                    cursor: "pointer",
                  }}
                >
                  {lang.label}
                </button>
              );
            })}
          </div>
        </div>

        <div
          style={{
            padding: "10px 0",
            fontFamily: "var(--font-code, monospace)",
            fontSize: 12.5,
            lineHeight: 1.55,
            overflowX: "auto",
            backgroundColor: "#FFFFFF",
          }}
        >
          {codeLines.map((lineText, idx) => {
            const lineNum = idx + 1;
            const isHighlighted = lineNum === activeLineNum;
            return (
              <div
                key={lineNum}
                style={{
                  display: "flex",
                  alignItems: "baseline",
                  gap: 10,
                  padding: "2px 14px",
                  backgroundColor: isHighlighted ? "#E0F2FE" : "transparent",
                  borderLeft: isHighlighted
                    ? "3px solid #0284C7"
                    : "3px solid transparent",
                  color: isHighlighted ? "#082F49" : "#0F172A",
                  fontWeight: isHighlighted ? 700 : 500,
                  whiteSpace: "pre",
                }}
              >
                <span
                  style={{
                    width: 20,
                    textAlign: "right",
                    fontSize: 11,
                    color: isHighlighted ? "#0369A1" : "#64748B",
                    userSelect: "none",
                  }}
                >
                  {lineNum}
                </span>
                <span style={{ flex: 1 }}>{lineText}</span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Beginner Concept & Real-World Analogy */}
      <div
        style={{
          backgroundColor: "#FFFFFF",
          border: "1px solid #E2E8F0",
          borderRadius: 16,
          padding: "16px",
          display: "flex",
          flexDirection: "column",
          gap: 10,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 7 }}>
          <BookOpen size={16} color="#0369A1" />
          <h3
            style={{
              margin: 0,
              fontSize: 13,
              fontWeight: 700,
              letterSpacing: "0.06em",
              textTransform: "uppercase",
              color: "#0369A1",
            }}
          >
            Intuition & Concept
          </h3>
        </div>
        <p style={{ margin: 0, fontSize: 13.5, color: "#0F172A", lineHeight: 1.55 }}>
          <strong>{sim.title}:</strong> {sim.shortDesc}
        </p>
        <p style={{ margin: 0, fontSize: 13.5, color: "#334155", lineHeight: 1.55 }}>
          {moduleDef.easyExplanation}
        </p>
        <div
          style={{
            display: "flex",
            gap: 8,
            padding: "10px 12px",
            borderRadius: 12,
            backgroundColor: "#F0F9FF",
            border: "1px solid #BAE6FD",
          }}
        >
          <Lightbulb size={16} color="#0369A1" style={{ flexShrink: 0, marginTop: 2 }} />
          <div style={{ fontSize: 13, color: "#082F49", lineHeight: 1.5 }}>
            <strong>Real-world analogy:</strong> {moduleDef.analogy}
          </div>
        </div>
      </div>
    </div>
  );
};
