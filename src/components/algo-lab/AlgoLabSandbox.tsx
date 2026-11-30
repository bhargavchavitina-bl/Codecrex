import React, { useEffect, useMemo, useState } from "react";
import { Link, Navigate, useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, ArrowRight, Box, ChevronRight } from "lucide-react";
import {
  ALGO_MODULES,
  getModuleById,
  getSimulationById,
} from "../../algo-lab/modulesCatalog";
import { generateAlgoTrace, getPresetInput } from "../../algo-lab/generators";
import type { CodeLanguage, PresetKind } from "../../algo-lab/types";
import { useStore } from "../../store";
import { AlgoScene3D } from "./AlgoScene3D";
import {
  AlgoPlaybackControls,
  type PredictAnswerRecord,
} from "./AlgoPlaybackControls";
import { AlgoConceptDrawer } from "./AlgoConceptDrawer";

export const AlgoLabSandbox: React.FC = () => {
  const { moduleId } = useParams();
  const navigate = useNavigate();

  const algoLabXp = useStore((s) => s.algoLabXp || 0);
  const awardAlgoLabXp = useStore((s) => s.awardAlgoLabXp);
  const showToast = useStore((s) => s.showToast);

  const moduleDef = getModuleById(moduleId);

  const [activeSimId, setActiveSimId] = useState<string>(
    moduleDef?.simulationIds[0] ?? "two-sum-sorted",
  );
  const [inputDraft, setInputDraft] = useState<string>("");
  const [appliedInput, setAppliedInput] = useState<string>("");
  const [stepIndex, setStepIndex] = useState<number>(0);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [speed, setSpeed] = useState<number>(1);
  const [language, setLanguage] = useState<CodeLanguage>("python");
  const [predictMode, setPredictMode] = useState<boolean>(false);
  const [answeredPredicts, setAnsweredPredicts] = useState<
    Record<string, PredictAnswerRecord>
  >({});

  // Sync active simulation when route moduleId changes
  useEffect(() => {
    if (!moduleDef) return;
    const firstSimId = moduleDef.simulationIds[0];
    const sim = getSimulationById(firstSimId);
    setActiveSimId(firstSimId);
    setInputDraft(sim.defaultInput);
    setAppliedInput(sim.defaultInput);
    setStepIndex(0);
    setIsPlaying(false);
  }, [moduleDef]);

  const handleSelectSimulation = (simId: string) => {
    const sim = getSimulationById(simId);
    setActiveSimId(simId);
    setInputDraft(sim.defaultInput);
    setAppliedInput(sim.defaultInput);
    setStepIndex(0);
    setIsPlaying(false);
  };

  const sim = getSimulationById(activeSimId);

  const steps = useMemo(
    () => generateAlgoTrace(sim.id, appliedInput),
    [sim.id, appliedInput],
  );

  const safeStepIndex = Math.min(Math.max(0, stepIndex), Math.max(0, steps.length - 1));
  const currentStep = steps[safeStepIndex] ?? steps[0];

  // Autoplay loop
  useEffect(() => {
    if (!isPlaying) return;
    if (safeStepIndex >= steps.length - 1) {
      setIsPlaying(false);
      return;
    }
    const pq = currentStep?.predictQuestion;
    if (predictMode && pq && !answeredPredicts[pq.id]) {
      setIsPlaying(false);
      return;
    }

    const delayMs = Math.max(250, Math.round(1150 / speed));
    const timer = window.setTimeout(() => {
      const nextIdx = safeStepIndex + 1;
      setStepIndex(nextIdx);
      const nextStep = steps[nextIdx];
      if (
        predictMode &&
        nextStep?.predictQuestion &&
        !answeredPredicts[nextStep.predictQuestion.id]
      ) {
        setIsPlaying(false);
      } else if (nextIdx >= steps.length - 1) {
        setIsPlaying(false);
      }
    }, delayMs);

    return () => window.clearTimeout(timer);
  }, [isPlaying, safeStepIndex, steps, speed, predictMode, answeredPredicts, currentStep]);

  if (!moduleDef) {
    return <Navigate to="/algo-lab" replace />;
  }

  const modIndex = ALGO_MODULES.findIndex((m) => m.id === moduleDef.id);
  const prevMod = modIndex > 0 ? ALGO_MODULES[modIndex - 1] : null;
  const nextMod =
    modIndex >= 0 && modIndex < ALGO_MODULES.length - 1
      ? ALGO_MODULES[modIndex + 1]
      : null;

  const handleTogglePlay = () => {
    if (safeStepIndex >= steps.length - 1) {
      setStepIndex(0);
      setIsPlaying(true);
      return;
    }
    const pq = currentStep?.predictQuestion;
    if (!isPlaying && predictMode && pq && !answeredPredicts[pq.id]) {
      showToast("Answer the Predict challenge below before continuing!", "info");
      return;
    }
    setIsPlaying((p) => !p);
  };

  const handleStepBack = () => {
    setIsPlaying(false);
    setStepIndex((i) => Math.max(0, i - 1));
  };

  const handleStepForward = () => {
    setIsPlaying(false);
    setStepIndex((i) => Math.min(steps.length - 1, i + 1));
  };

  const handleReset = () => {
    setIsPlaying(false);
    setStepIndex(0);
  };

  const handleSeek = (idx: number) => {
    setIsPlaying(false);
    setStepIndex(Math.min(Math.max(0, idx), Math.max(0, steps.length - 1)));
  };

  const handleApplyInput = () => {
    setIsPlaying(false);
    setAppliedInput(inputDraft);
    setStepIndex(0);
  };

  const handleSelectPreset = (preset: PresetKind) => {
    const val = getPresetInput(sim.id, preset);
    setIsPlaying(false);
    setInputDraft(val);
    setAppliedInput(val);
    setStepIndex(0);
  };

  const handleAnswerPredict = (
    questionId: string,
    selectedIndex: number,
    correctIndex: number,
    xpReward: number,
  ) => {
    if (answeredPredicts[questionId]) return;
    const isCorrect = selectedIndex === correctIndex;
    setAnsweredPredicts((prev) => ({
      ...prev,
      [questionId]: { selectedIndex, isCorrect },
    }));
    if (isCorrect) {
      awardAlgoLabXp(xpReward);
      showToast(`Nice prediction! +${xpReward} Algo Lab XP & streak updated.`, "success");
    }
  };

  return (
    <div className="content-wrap">
      {/* Breadcrumb & Module Switcher */}
      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 10,
          marginBottom: 16,
        }}
      >
        <div
          className="breadcrumb"
          style={{
            display: "flex",
            alignItems: "center",
            gap: 6,
            marginBottom: 0,
            fontSize: 13,
          }}
        >
          <Link
            to="/algo-lab"
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 5,
              color: "#0369A1",
              fontWeight: 700,
            }}
          >
            <ArrowLeft size={14} />
            3D Algo Lab
          </Link>
          <ChevronRight size={14} color="#64748B" />
          <span style={{ color: "#0F172A", fontWeight: 600 }}>
            Module {moduleDef.order}: {moduleDef.title}
          </span>
        </div>

        <select
          aria-label="Switch Algo Lab module"
          value={moduleDef.id}
          onChange={(e) => navigate(`/algo-lab/${e.target.value}`)}
          style={{
            height: 36,
            padding: "0 10px",
            borderRadius: 9,
            border: "1px solid #CBD5E1",
            backgroundColor: "#FFFFFF",
            color: "#0F172A",
            fontSize: 13,
            fontWeight: 600,
          }}
        >
          {ALGO_MODULES.map((m) => (
            <option key={m.id} value={m.id}>
              {m.order} · {m.title}
            </option>
          ))}
        </select>
      </div>

      {/* Module Banner + Algorithm Variant Tabs */}
      <div
        className="card"
        style={{
          padding: "18px 20px",
          marginBottom: 18,
          backgroundColor: "#FFFFFF",
          border: "1px solid #E2E8F0",
          borderRadius: 16,
        }}
      >
        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            alignItems: "flex-start",
            justifyContent: "space-between",
            gap: 12,
          }}
        >
          <div>
            <div
              className="eyebrow"
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 6,
                color: "#0369A1",
                marginBottom: 6,
              }}
            >
              <Box size={13} />
              MODULE {moduleDef.order} · INTERACTIVE 3D SANDBOX
            </div>
            <h1
              style={{
                margin: "0 0 6px 0",
                fontSize: "clamp(22px, 3vw, 28px)",
                color: "#0F172A",
              }}
            >
              {moduleDef.title}
            </h1>
            <p style={{ margin: 0, fontSize: 14, color: "#475569", maxWidth: 680 }}>
              {moduleDef.hook}
            </p>
          </div>
        </div>

        {/* Simulation Variant Switcher Pills */}
        <div
          role="tablist"
          aria-label="Algorithms in this module"
          style={{
            display: "flex",
            flexWrap: "wrap",
            gap: 8,
            marginTop: 14,
            paddingTop: 14,
            borderTop: "1px solid #F1F5F9",
          }}
        >
          {moduleDef.simulationIds.map((id) => {
            const candidate = getSimulationById(id);
            const active = candidate.id === sim.id;
            return (
              <button
                key={candidate.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => handleSelectSimulation(candidate.id)}
                style={{
                  padding: "7px 13px",
                  borderRadius: 999,
                  border: active ? "1px solid #0369A1" : "1px solid #CBD5E1",
                  backgroundColor: active ? "#0369A1" : "#F8FAFC",
                  color: active ? "#FFFFFF" : "#0F172A",
                  fontSize: 13,
                  fontWeight: 700,
                  cursor: "pointer",
                }}
              >
                {candidate.title}
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Sandbox Grid: 3D Stage + Playback Controls (Left) & Code/Concept/Telemetry (Right) */}
      <div
        className="algo-sandbox-grid"
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))",
          gap: 18,
          alignItems: "start",
        }}
      >
        <div
          className="algo-sandbox-primary"
          style={{
            gridColumn: "span 1",
            display: "flex",
            flexDirection: "column",
            gap: 14,
          }}
        >
          <AlgoScene3D
            step={currentStep}
            totalSteps={steps.length}
            simId={sim.id}
            simTitle={sim.title}
          />

          <AlgoPlaybackControls
            sim={sim}
            step={currentStep}
            stepIndex={safeStepIndex}
            totalSteps={steps.length}
            isPlaying={isPlaying}
            speed={speed}
            onTogglePlay={handleTogglePlay}
            onStepBack={handleStepBack}
            onStepForward={handleStepForward}
            onReset={handleReset}
            onSeek={handleSeek}
            onSpeedChange={setSpeed}
            inputValue={inputDraft}
            onInputChange={setInputDraft}
            onApplyInput={handleApplyInput}
            onSelectPreset={handleSelectPreset}
            predictMode={predictMode}
            onTogglePredictMode={() => setPredictMode((p) => !p)}
            answeredPredicts={answeredPredicts}
            onAnswerPredict={handleAnswerPredict}
            algoLabXp={algoLabXp}
          />
        </div>

        <AlgoConceptDrawer
          moduleDef={moduleDef}
          sim={sim}
          step={currentStep}
          totalSteps={steps.length}
          language={language}
          onLanguageChange={setLanguage}
        />
      </div>

      {/* Desktop Asymmetric 62/38 Split Enhancement */}
      <style>{`
        @media (min-width: 1024px) {
          .algo-sandbox-grid {
            grid-template-columns: minmax(0, 1.55fr) minmax(0, 1fr) !important;
          }
        }
        @media (max-width: 640px) {
          .algo-orbit-hint {
            display: none !important;
          }
        }
      `}</style>

      {/* Previous / Next Module Footer */}
      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          justifyContent: "space-between",
          gap: 12,
          marginTop: 22,
          paddingTop: 18,
          borderTop: "1px solid #E2E8F0",
        }}
      >
        {prevMod ? (
          <Link
            to={`/algo-lab/${prevMod.id}`}
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 8,
              padding: "10px 14px",
              borderRadius: 12,
              border: "1px solid #CBD5E1",
              backgroundColor: "#FFFFFF",
              color: "#0F172A",
              fontSize: 13.5,
              fontWeight: 600,
              textDecoration: "none",
            }}
          >
            <ArrowLeft size={15} />
            <span>
              Prev: <strong>{prevMod.order} · {prevMod.title}</strong>
            </span>
          </Link>
        ) : (
          <div />
        )}

        {nextMod && (
          <Link
            to={`/algo-lab/${nextMod.id}`}
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 8,
              padding: "10px 14px",
              borderRadius: 12,
              border: "1px solid #0284C7",
              backgroundColor: "#F0F9FF",
              color: "#082F49",
              fontSize: 13.5,
              fontWeight: 600,
              textDecoration: "none",
            }}
          >
            <span>
              Next: <strong>{nextMod.order} · {nextMod.title}</strong>
            </span>
            <ArrowRight size={15} />
          </Link>
        )}
      </div>
    </div>
  );
};

export default AlgoLabSandbox;
