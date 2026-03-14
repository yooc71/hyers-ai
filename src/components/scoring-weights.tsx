"use client";

import { motion } from "framer-motion";
import type { ScoreWeights, ScorePreset } from "@/types";
import { PRESET_WEIGHTS } from "@/types";
import { rebalanceWeights } from "@/lib/scoring";

interface ScoringWeightsProps {
  weights: ScoreWeights;
  preset: ScorePreset;
  onChange: (weights: ScoreWeights, preset: ScorePreset) => void;
}

const ADJUSTABLE_KEYS: { key: keyof ScoreWeights; label: string; min: number; max: number }[] = [
  { key: "skillMatch", label: "Skill Match", min: 20, max: 60 },
  { key: "challengePerf", label: "Challenge Performance", min: 15, max: 45 },
  { key: "experienceRelevance", label: "Experience Relevance", min: 5, max: 25 },
];

const PRESETS: { key: ScorePreset; label: string }[] = [
  { key: "technical", label: "Technical Role" },
  { key: "softSkills", label: "Soft Skills Role" },
  { key: "custom", label: "Custom" },
];

export function ScoringWeights({ weights, preset, onChange }: ScoringWeightsProps) {
  const handleSlider = (key: keyof ScoreWeights, value: number) => {
    const rebalanced = rebalanceWeights(weights, key, value);
    onChange(rebalanced, "custom");
  };

  const applyPreset = (p: ScorePreset) => {
    onChange(PRESET_WEIGHTS[p], p);
  };

  return (
    <div className="space-y-4">
      {/* Preset pills */}
      <div className="flex gap-2">
        {PRESETS.map((p) => (
          <button
            key={p.key}
            onClick={() => applyPreset(p.key)}
            className="flex-1 py-1.5 rounded-lg text-xs font-medium transition-all"
            style={
              preset === p.key
                ? { background: "rgba(99,102,241,0.2)", color: "#818CF8", border: "1px solid rgba(99,102,241,0.4)" }
                : { background: "transparent", color: "var(--text-muted)", border: "1px solid rgba(255,255,255,0.08)" }
            }
          >
            {p.label}
          </button>
        ))}
      </div>

      {/* Sliders */}
      <div className="space-y-3">
        {ADJUSTABLE_KEYS.map(({ key, label, min, max }) => (
          <div key={key}>
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-xs" style={{ color: "var(--text-secondary)" }}>{label}</span>
              <span className="text-xs font-bold tabular-nums" style={{ color: "#818CF8" }}>
                {weights[key]}%
              </span>
            </div>
            <div className="relative h-1.5 rounded-full" style={{ background: "rgba(255,255,255,0.08)" }}>
              <motion.div
                className="absolute inset-y-0 left-0 rounded-full"
                style={{
                  width: `${((weights[key] - min) / (max - min)) * 100}%`,
                  background: "linear-gradient(90deg, #6366F1, #8B5CF6)",
                }}
                layout
                transition={{ type: "spring", stiffness: 300, damping: 30 }}
              />
              <input
                type="range"
                min={min}
                max={max}
                value={weights[key]}
                onChange={(e) => handleSlider(key, parseInt(e.target.value))}
                className="absolute inset-0 w-full opacity-0 cursor-pointer h-full"
                style={{ zIndex: 1 }}
              />
            </div>
            <div className="flex justify-between mt-0.5">
              <span className="text-xs" style={{ color: "var(--text-muted)", fontSize: "10px" }}>{min}%</span>
              <span className="text-xs" style={{ color: "var(--text-muted)", fontSize: "10px" }}>{max}%</span>
            </div>
          </div>
        ))}

        {/* Fixed weight */}
        <div>
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-xs" style={{ color: "var(--text-muted)" }}>Profile Completion</span>
            <span className="text-xs font-bold tabular-nums px-1.5 py-0.5 rounded"
              style={{ color: "var(--text-muted)", background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.06)" }}>
              {weights.profileCompletion}% fixed
            </span>
          </div>
          <div className="h-1.5 rounded-full" style={{ background: "rgba(255,255,255,0.05)" }}>
            <div className="h-full rounded-full" style={{ width: "15%", background: "rgba(255,255,255,0.12)" }} />
          </div>
        </div>
      </div>

      {/* Total check */}
      <div className="flex items-center justify-between pt-1">
        <span className="text-xs" style={{ color: "var(--text-muted)" }}>Total weight</span>
        <span className="text-xs font-bold tabular-nums"
          style={{ color: Object.values(weights).reduce((a, b) => a + b, 0) === 100 ? "#10B981" : "#F43F5E" }}>
          {Object.values(weights).reduce((a, b) => a + b, 0)}%
        </span>
      </div>
    </div>
  );
}
