import React from "react";
import {
  ChevronLeft,
  ChevronRight,
  HelpCircle,
  Pause,
  Play,
  RotateCcw,
  Sparkles,
  CheckCircle2,
  XCircle,
} from "lucide-react";
import type {
  AlgoStep,
  PresetKind,
  SimulationDefinition,
} from "../../algo-lab/types";

const SPEEDS = [0.5, 1, 2, 3] as const;

export interface PredictAnswerRecord {
  selectedIndex: number;
  isCorrect: boolean;
}

export const AlgoPlaybackControls: React.FC<{
  sim: SimulationDefinition;
  step: AlgoStep;
  stepIndex: number;
  totalSteps: number;
  isPlaying: boolean;
  speed: number;
  onTogglePlay: () => void;
  onStepBack: () => void;
  onStepForward: () => void;
  onReset: () => void;
  onSeek: (idx: number) => void;
  onSpeedChange: (speed: number) => void;
  inputValue: string;
  onInputChange: (val: string) => void;
  onApplyInput: () => void;
  onSelectPreset: (preset: PresetKind) => void;
  predictMode: boolean;
  onTogglePredictMode: () => void;
  answeredPredicts: Record<string, PredictAnswerRecord>;
  onAnswerPredict: (
    questionId: string,
    selectedIndex: number,
    correctIndex: number,
    xpReward: number,
  ) => void;
  algoLabXp: number;
}> = ({
  sim,
  step,
  stepIndex,
  totalSteps,
  isPlaying,
  speed,
  onTogglePlay,
  onStepBack,
  onStepForward,
  onReset,
  onSeek,
  onSpeedChange,
  inputValue,
  onInputChange,
  onApplyInput,
  onSelectPreset,
  predictMode,
  onTogglePredictMode,
  answeredPredicts,
  onAnswerPredict,
  algoLabXp,
}) => {
  const pq = step.predictQuestion;
  const answerRec = pq ? answeredPredicts[pq.id] : undefined;
  const showChallenge = Boolean(predictMode && pq);
  const canResumePlay =
    stepIndex < totalSteps - 1 || !isPlaying;

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
      {/* Interactive Predict-the-Next-Move Challenge Card */}
      {showChallenge && pq && (
        <div
          style={{
            backgroundColor: "#F0F9FF",
            border: "1.5px solid #0284C7",
            borderRadius: 16,
            padding: "16px 18px",
            boxShadow: "0 4px 16px -4px rgba(2, 132, 199, 0.14)",
          }}
        >
          <div
            style={{
              display: "flex",
              flexWrap: "wrap",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 8,
              marginBottom: 10,
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <span
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 5,
                  padding: "3px 10px",
                  borderRadius: 999,
                  backgroundColor: "#0369A1",
                  color: "#FFFFFF",
                  fontSize: 11,
                  fontWeight: 700,
                  letterSpacing: "0.04em",
                }}
              >
                <Sparkles size={12} />
                PREDICT THE NEXT MOVE
              </span>
              <span style={{ fontSize: 12, fontWeight: 700, color: "#0369A1" }}>
                +{pq.xpReward} XP + Daily Streak Credit
              </span>
            </div>
            {answerRec && (
              <span
                style={{
                  fontSize: 12,
                  fontWeight: 700,
                  color: answerRec.isCorrect ? "#065F46" : "#991B1B",
                }}
              >
                {answerRec.isCorrect
                  ? `Correct! +${pq.xpReward} XP awarded`
                  : "Good try — review the explanation below"}
              </span>
            )}
          </div>

          <p
            style={{
              margin: "0 0 12px 0",
              fontSize: 15,
              fontWeight: 700,
              color: "#0F172A",
              lineHeight: 1.45,
            }}
          >
            {pq.prompt}
          </p>

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
              gap: 8,
            }}
          >
            {pq.options.map((opt, idx) => {
              const isSelected = answerRec?.selectedIndex === idx;
              const isRightOption = idx === pq.correctIndex;
              let bg = "#FFFFFF";
              let border = "#CBD5E1";
              let text = "#0F172A";

              if (answerRec) {
                if (isRightOption) {
                  bg = "#D1FAE5";
                  border = "#10B981";
                  text = "#065F46";
                } else if (isSelected && !answerRec.isCorrect) {
                  bg = "#FEE2E2";
                  border = "#EF4444";
                  text = "#991B1B";
                }
              }

              return (
                <button
                  key={`${pq.id}-opt-${idx}`}
                  type="button"
                  disabled={Boolean(answerRec)}
                  onClick={() =>
                    onAnswerPredict(pq.id, idx, pq.correctIndex, pq.xpReward)
                  }
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    gap: 8,
                    padding: "10px 12px",
                    borderRadius: 10,
                    border: `1.5px solid ${border}`,
                    backgroundColor: bg,
                    color: text,
                    fontSize: 13,
                    fontWeight: 600,
                    textAlign: "left",
                    cursor: answerRec ? "default" : "pointer",
                  }}
                >
                  <span>{opt}</span>
                  {answerRec && isRightOption && <CheckCircle2 size={16} />}
                  {answerRec && isSelected && !isRightOption && (
                    <XCircle size={16} />
                  )}
                </button>
              );
            })}
          </div>

          {answerRec && (
            <div
              style={{
                marginTop: 12,
                padding: "10px 12px",
                borderRadius: 10,
                backgroundColor: "#FFFFFF",
                border: "1px solid #BAE6FD",
                display: "flex",
                flexWrap: "wrap",
                alignItems: "center",
                justifyContent: "space-between",
                gap: 10,
              }}
            >
              <span style={{ fontSize: 13, color: "#0F172A", flex: "1 1 260px" }}>
                <strong>Why:</strong> {pq.explanation}
              </span>
              {stepIndex < totalSteps - 1 && (
                <button
                  type="button"
                  onClick={onStepForward}
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 4,
                    padding: "7px 14px",
                    borderRadius: 999,
                    border: "1px solid #0369A1",
                    backgroundColor: "#0369A1",
                    color: "#FFFFFF",
                    fontSize: 12,
                    fontWeight: 700,
                    cursor: "pointer",
                  }}
                >
                  Reveal Next Step
                  <ChevronRight size={14} />
                </button>
              )}
            </div>
          )}
        </div>
      )}

      {/* Playback HUD Card */}
      <div
        style={{
          backgroundColor: "#FFFFFF",
          border: "1px solid #E2E8F0",
          borderRadius: 16,
          padding: "14px 16px",
          display: "flex",
          flexDirection: "column",
          gap: 12,
        }}
      >
        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 10,
          }}
        >
          {/* Transport Buttons */}
          <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 8 }}>
            <button
              type="button"
              onClick={onTogglePlay}
              disabled={!canResumePlay}
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 6,
                padding: "8px 16px",
                borderRadius: 999,
                border: "1px solid #0369A1",
                backgroundColor: "#0369A1",
                color: "#FFFFFF",
                fontSize: 13,
                fontWeight: 700,
                cursor: "pointer",
              }}
            >
              {isPlaying ? <Pause size={15} /> : <Play size={15} />}
              {isPlaying ? "Pause" : stepIndex >= totalSteps - 1 ? "Replay" : "Play"}
            </button>

            <button
              type="button"
              onClick={onStepBack}
              disabled={stepIndex <= 0}
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 4,
                padding: "8px 12px",
                borderRadius: 10,
                border: "1px solid #CBD5E1",
                backgroundColor: stepIndex <= 0 ? "#F8FAFC" : "#FFFFFF",
                color: stepIndex <= 0 ? "#64748B" : "#0F172A",
                fontSize: 13,
                fontWeight: 600,
                cursor: stepIndex <= 0 ? "not-allowed" : "pointer",
              }}
            >
              <ChevronLeft size={15} />
              Back
            </button>

            <button
              type="button"
              onClick={onStepForward}
              disabled={stepIndex >= totalSteps - 1}
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 4,
                padding: "8px 12px",
                borderRadius: 10,
                border: "1px solid #CBD5E1",
                backgroundColor:
                  stepIndex >= totalSteps - 1 ? "#F8FAFC" : "#FFFFFF",
                color: stepIndex >= totalSteps - 1 ? "#64748B" : "#0F172A",
                fontSize: 13,
                fontWeight: 600,
                cursor:
                  stepIndex >= totalSteps - 1 ? "not-allowed" : "pointer",
              }}
            >
              Forward
              <ChevronRight size={15} />
            </button>

            <button
              type="button"
              onClick={onReset}
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 5,
                padding: "8px 12px",
                borderRadius: 10,
                border: "1px solid #CBD5E1",
                backgroundColor: "#FFFFFF",
                color: "#0F172A",
                fontSize: 13,
                fontWeight: 600,
                cursor: "pointer",
              }}
            >
              <RotateCcw size={14} />
              Reset
            </button>
          </div>

          {/* Speed Pills + Predict Mode + XP Badge */}
          <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 8 }}>
            <div
              role="group"
              aria-label="Simulation speed"
              style={{
                display: "inline-flex",
                alignItems: "center",
                padding: 3,
                borderRadius: 10,
                backgroundColor: "#F1F5F9",
                border: "1px solid #E2E8F0",
                gap: 2,
              }}
            >
              {SPEEDS.map((sp) => {
                const active = speed === sp;
                return (
                  <button
                    key={sp}
                    type="button"
                    onClick={() => onSpeedChange(sp)}
                    style={{
                      padding: "4px 9px",
                      borderRadius: 7,
                      border: "none",
                      backgroundColor: active ? "#FFFFFF" : "transparent",
                      color: active ? "#0369A1" : "#475569",
                      fontSize: 12,
                      fontWeight: 700,
                      cursor: "pointer",
                      boxShadow: active
                        ? "0 1px 2px rgba(15, 23, 42, 0.08)"
                        : "none",
                    }}
                  >
                    {sp}x
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={onTogglePredictMode}
              aria-pressed={predictMode}
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 6,
                padding: "7px 12px",
                borderRadius: 999,
                border: `1.5px solid ${predictMode ? "#0284C7" : "#CBD5E1"}`,
                backgroundColor: predictMode ? "#E0F2FE" : "#FFFFFF",
                color: predictMode ? "#082F49" : "#0F172A",
                fontSize: 12,
                fontWeight: 700,
                cursor: "pointer",
              }}
            >
              <HelpCircle size={14} />
              Predict Next Move: {predictMode ? "ON" : "OFF"}
            </button>

            <span
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 5,
                padding: "6px 10px",
                borderRadius: 999,
                backgroundColor: "#FEF3C7",
                color: "#78350F",
                border: "1px solid #FCD34D",
                fontSize: 12,
                fontWeight: 700,
              }}
            >
              <Sparkles size={13} />
              {algoLabXp} Lab XP
            </span>
          </div>
        </div>

        {/* Scrubber */}
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <span
            style={{
              fontSize: 12,
              fontWeight: 600,
              color: "#475569",
              whiteSpace: "nowrap",
              fontFamily: "var(--font-code, monospace)",
            }}
          >
            Timeline
          </span>
          <input
            type="range"
            aria-label="Simulation step timeline"
            min={0}
            max={Math.max(0, totalSteps - 1)}
            value={stepIndex}
            onChange={(e) => onSeek(Number(e.target.value))}
            style={{
              flex: 1,
              accentColor: "#0284C7",
              cursor: "pointer",
            }}
          />
          <span
            style={{
              fontSize: 12,
              fontWeight: 700,
              color: "#0F172A",
              fontFamily: "var(--font-code, monospace)",
              whiteSpace: "nowrap",
            }}
          >
            {stepIndex + 1}/{Math.max(1, totalSteps)}
          </span>
        </div>

        {/* Custom Input + Presets */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            onApplyInput();
          }}
          style={{
            display: "flex",
            flexWrap: "wrap",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 10,
            paddingTop: 10,
            borderTop: "1px solid #F1F5F9",
          }}
        >
          <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 8, flex: "1 1 320px" }}>
            <label
              htmlFor="algo-custom-input"
              style={{
                fontSize: 12,
                fontWeight: 700,
                color: "#0F172A",
                whiteSpace: "nowrap",
              }}
            >
              {sim.inputLabel}:
            </label>
            <input
              id="algo-custom-input"
              type="text"
              value={inputValue}
              onChange={(e) => onInputChange(e.target.value)}
              placeholder={sim.inputHint}
              style={{
                flex: "1 1 180px",
                padding: "7px 10px",
                borderRadius: 9,
                border: "1px solid #CBD5E1",
                backgroundColor: "#F8FAFC",
                color: "#0F172A",
                fontSize: 13,
                fontFamily: "var(--font-code, monospace)",
              }}
            />
            <button
              type="submit"
              style={{
                padding: "7px 14px",
                borderRadius: 9,
                border: "1px solid #0F172A",
                backgroundColor: "#0F172A",
                color: "#FFFFFF",
                fontSize: 12,
                fontWeight: 700,
                cursor: "pointer",
              }}
            >
              Apply Input
            </button>
          </div>

          <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 6 }}>
            <span style={{ fontSize: 12, fontWeight: 600, color: "#475569" }}>
              Presets:
            </span>
            {(
              [
                ["best", "Best Case"],
                ["worst", "Worst Case"],
                ["random", "Random"],
              ] as const
            ).map(([presetKey, label]) => (
              <button
                key={presetKey}
                type="button"
                onClick={() => onSelectPreset(presetKey)}
                style={{
                  padding: "5px 10px",
                  borderRadius: 8,
                  border: "1px solid #CBD5E1",
                  backgroundColor: "#F8FAFC",
                  color: "#0F172A",
                  fontSize: 12,
                  fontWeight: 600,
                  cursor: "pointer",
                }}
              >
                {label}
              </button>
            ))}
          </div>
        </form>
      </div>
    </div>
  );
};
