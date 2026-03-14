"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { useAuth } from "@/hooks/useAuth";
import { doc, getDoc, collection, addDoc, serverTimestamp } from "firebase/firestore";
import { db } from "@/lib/firebase/client";
import type { ScoreWeights, ScorePreset } from "@/types";
import { DEFAULT_SCORE_WEIGHTS } from "@/types";
import { ScoringWeights } from "@/components/scoring-weights";

const SENIORITY_OPTIONS = ["junior", "mid", "senior", "lead"] as const;

export default function NewJob() {
  const { user } = useAuth();
  const router = useRouter();

  const [title, setTitle] = useState("");
  const [seniority, setSeniority] = useState<"junior" | "mid" | "senior" | "lead">("mid");
  const [department, setDepartment] = useState("");
  const [skillInput, setSkillInput] = useState("");
  const [skills, setSkills] = useState<string[]>([]);
  const [salaryMin, setSalaryMin] = useState("");
  const [salaryMax, setSalaryMax] = useState("");
  const [teamVibe, setTeamVibe] = useState("");
  const [weights, setWeights] = useState<ScoreWeights>(DEFAULT_SCORE_WEIGHTS);
  const [preset, setPreset] = useState<ScorePreset>("custom");
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [showWeights, setShowWeights] = useState(false);

  const addSkill = () => {
    const trimmed = skillInput.trim();
    if (trimmed && !skills.includes(trimmed)) {
      setSkills((s) => [...s, trimmed]);
      setSkillInput("");
    }
  };

  const removeSkill = (s: string) => setSkills((prev) => prev.filter((x) => x !== s));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    if (!title.trim()) { setError("Job title is required."); return; }
    if (skills.length === 0) { setError("Add at least one required skill."); return; }

    setSaving(true);
    setError(null);
    try {
      // Get companyId from user doc
      const userSnap = await getDoc(doc(db, "users", user.uid));
      const companyId = userSnap.data()?.companyId;
      if (!companyId) {
        router.push("/hr/onboarding");
        return;
      }
      const companySnap = await getDoc(doc(db, "companies", companyId));
      const companyName = companySnap.data()?.name ?? "Unknown Company";

      await addDoc(collection(db, "jobs"), {
        companyId,
        companyName,
        recruiterId: user.uid,
        title: title.trim(),
        seniority,
        department: department.trim() || null,
        skills,
        salary_min: salaryMin ? parseInt(salaryMin) : null,
        salary_max: salaryMax ? parseInt(salaryMax) : null,
        team_vibe: teamVibe.trim() || null,
        scoreWeights: weights,
        scorePreset: preset,
        status: "active",
        createdAt: serverTimestamp(),
      });

      router.push("/hr/jobs");
    } catch (err) {
      console.error(err);
      setError("Failed to create job. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  const seniorityLabel: Record<string, string> = {
    junior: "Junior",
    mid: "Mid-level",
    senior: "Senior",
    lead: "Lead",
  };

  return (
    <div className="min-h-screen bg-mesh px-4 py-8">
      <div className="fixed inset-0 pointer-events-none overflow-hidden">
        <div className="absolute top-[-20%] left-[-10%] w-[600px] h-[600px] rounded-full"
          style={{ background: "radial-gradient(circle, rgba(99,102,241,0.07) 0%, transparent 70%)" }} />
      </div>

      <div className="w-full max-w-[600px] mx-auto">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex items-center gap-4 mb-8"
        >
          <button
            onClick={() => router.back()}
            className="w-9 h-9 rounded-xl flex items-center justify-center transition-all hover:bg-white/5"
            style={{ border: "1px solid rgba(255,255,255,0.08)" }}
          >
            <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
              <path d="M8.5 2L4 7l4.5 5" stroke="rgba(255,255,255,0.4)" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
          </button>
          <div>
            <h1 className="text-xl font-bold" style={{ fontFamily: "Syne, sans-serif" }}>Post a Job</h1>
            <p className="text-xs" style={{ color: "var(--text-muted)" }}>Create a new opening</p>
          </div>
        </motion.div>

        <motion.form
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          onSubmit={handleSubmit}
          className="space-y-4"
        >
          {/* Title */}
          <div className="glass rounded-2xl p-5 space-y-4">
            <div className="text-xs font-semibold uppercase tracking-wider" style={{ color: "var(--text-muted)" }}>
              Role
            </div>
            <div>
              <label className="block text-xs font-medium mb-1.5" style={{ color: "var(--text-secondary)" }}>
                Job title <span style={{ color: "#F43F5E" }}>*</span>
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Senior Frontend Engineer"
                className="input-hyers w-full px-3 py-2.5 rounded-xl text-sm"
                autoFocus
              />
            </div>

            {/* Seniority */}
            <div>
              <label className="block text-xs font-medium mb-2" style={{ color: "var(--text-secondary)" }}>
                Seniority
              </label>
              <div className="flex gap-2">
                {SENIORITY_OPTIONS.map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => setSeniority(s)}
                    className="flex-1 py-2 rounded-xl text-xs font-medium transition-all"
                    style={
                      seniority === s
                        ? { background: "rgba(99,102,241,0.2)", color: "#818CF8", border: "1px solid rgba(99,102,241,0.4)" }
                        : { background: "transparent", color: "var(--text-muted)", border: "1px solid rgba(255,255,255,0.08)" }
                    }
                  >
                    {seniorityLabel[s]}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium mb-1.5" style={{ color: "var(--text-secondary)" }}>
                Department <span className="text-xs font-normal" style={{ color: "var(--text-muted)" }}>(optional)</span>
              </label>
              <input
                type="text"
                value={department}
                onChange={(e) => setDepartment(e.target.value)}
                placeholder="Engineering · Product · Design…"
                className="input-hyers w-full px-3 py-2.5 rounded-xl text-sm"
              />
            </div>
          </div>

          {/* Skills */}
          <div className="glass rounded-2xl p-5 space-y-3">
            <div className="flex items-center justify-between">
              <div className="text-xs font-semibold uppercase tracking-wider" style={{ color: "var(--text-muted)" }}>
                Required Skills
              </div>
              <span className="text-xs px-2 py-0.5 rounded"
                style={{ background: "rgba(99,102,241,0.15)", color: "#818CF8" }}>
                {skills.length}
              </span>
            </div>
            <div className="flex flex-wrap gap-2">
              {skills.map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => removeSkill(s)}
                  className="chip-matched flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium group hover:opacity-70 transition-opacity"
                >
                  {s}
                  <span className="opacity-0 group-hover:opacity-100 transition-opacity">×</span>
                </button>
              ))}
            </div>
            <div className="flex gap-2">
              <input
                type="text"
                value={skillInput}
                onChange={(e) => setSkillInput(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), addSkill())}
                placeholder="Add a skill…"
                className="input-hyers flex-1 px-3 py-2 rounded-xl text-sm"
              />
              <button
                type="button"
                onClick={addSkill}
                className="px-4 py-2 rounded-xl text-sm font-medium transition-all hover:opacity-80"
                style={{ background: "rgba(99,102,241,0.15)", color: "#818CF8", border: "1px solid rgba(99,102,241,0.25)" }}
              >
                Add
              </button>
            </div>
          </div>

          {/* Compensation + vibe */}
          <div className="glass rounded-2xl p-5 space-y-4">
            <div className="text-xs font-semibold uppercase tracking-wider" style={{ color: "var(--text-muted)" }}>
              Compensation & Culture
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium mb-1.5" style={{ color: "var(--text-secondary)" }}>
                  Salary min
                </label>
                <input
                  type="number"
                  value={salaryMin}
                  onChange={(e) => setSalaryMin(e.target.value)}
                  placeholder="60000"
                  className="input-hyers w-full px-3 py-2.5 rounded-xl text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1.5" style={{ color: "var(--text-secondary)" }}>
                  Salary max
                </label>
                <input
                  type="number"
                  value={salaryMax}
                  onChange={(e) => setSalaryMax(e.target.value)}
                  placeholder="100000"
                  className="input-hyers w-full px-3 py-2.5 rounded-xl text-sm"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium mb-1.5" style={{ color: "var(--text-secondary)" }}>
                Team vibe <span className="font-normal" style={{ color: "var(--text-muted)" }}>(optional)</span>
              </label>
              <input
                type="text"
                value={teamVibe}
                onChange={(e) => setTeamVibe(e.target.value)}
                placeholder="Remote · Fast-paced startup · Async-first"
                className="input-hyers w-full px-3 py-2.5 rounded-xl text-sm"
              />
            </div>
          </div>

          {/* Scoring weights */}
          <div className="glass rounded-2xl p-5">
            <button
              type="button"
              onClick={() => setShowWeights((v) => !v)}
              className="w-full flex items-center justify-between"
            >
              <div>
                <div className="text-xs font-semibold uppercase tracking-wider text-left" style={{ color: "var(--text-muted)" }}>
                  Scoring Weights
                </div>
                <div className="text-xs mt-0.5 text-left" style={{ color: "var(--text-secondary)" }}>
                  {preset === "custom" ? "Custom" : preset === "technical" ? "Technical Role preset" : "Soft Skills preset"} · Skill match {weights.skillMatch}%
                </div>
              </div>
              <svg
                width="14" height="14" viewBox="0 0 14 14" fill="none"
                style={{ transform: showWeights ? "rotate(180deg)" : "rotate(0deg)", transition: "transform 0.2s" }}
              >
                <path d="M2 5l5 5 5-5" stroke="rgba(255,255,255,0.4)" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
              </svg>
            </button>

            {showWeights && (
              <div className="mt-4 pt-4" style={{ borderTop: "1px solid rgba(255,255,255,0.06)" }}>
                <ScoringWeights
                  weights={weights}
                  preset={preset}
                  onChange={(w, p) => { setWeights(w); setPreset(p); }}
                />
              </div>
            )}
          </div>

          {error && (
            <p className="text-sm px-3 py-2 rounded-lg"
              style={{ color: "#F87171", background: "rgba(248,113,113,0.08)", border: "1px solid rgba(248,113,113,0.15)" }}>
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={saving}
            className="w-full py-3.5 rounded-xl font-semibold text-white transition-all disabled:opacity-50 text-sm"
            style={{
              background: "linear-gradient(135deg, #6366F1, #8B5CF6)",
              boxShadow: "0 4px 24px rgba(99,102,241,0.3)",
            }}
          >
            {saving ? "Posting…" : "Post job →"}
          </button>
        </motion.form>
      </div>
    </div>
  );
}
