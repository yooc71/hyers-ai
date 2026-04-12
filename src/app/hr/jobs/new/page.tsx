"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { useAuth } from "@/hooks/useAuth";
import { doc, getDoc, collection, addDoc, serverTimestamp } from "firebase/firestore";
import { db } from "@/lib/firebase/client";
import type { ScoreWeights, ScorePreset } from "@/types";
import { DEFAULT_SCORE_WEIGHTS } from "@/types";

const SENIORITY_OPTIONS = ["junior", "mid", "senior", "lead", "executive"] as const;
const SENIORITY_LABELS: Record<string, string> = {
  junior: "Junior", mid: "Mid", senior: "Senior", lead: "Lead", executive: "Executive",
};
const DEPARTMENTS = ["Engineering", "Design", "Product", "Growth", "Operations", "Marketing", "Finance"];

const PRESETS: { id: ScorePreset; label: string; desc: string; weights: ScoreWeights }[] = [
  {
    id: "technical",
    label: "Technical Excellence",
    desc: "Prioritizes coding performance, system design, and technical depth.",
    weights: { skillMatch: 45, challengePerf: 30, profileCompletion: 10, experienceRelevance: 15 },
  },
  {
    id: "softSkills",
    label: "Soft Skill Heavy",
    desc: "Focuses on communication, leadership, and team collaboration.",
    weights: { skillMatch: 25, challengePerf: 30, profileCompletion: 20, experienceRelevance: 25 },
  },
  {
    id: "custom",
    label: "Custom Build",
    desc: "Manually adjust weighting parameters for a tailored match.",
    weights: DEFAULT_SCORE_WEIGHTS,
  },
];

export default function NewJob() {
  const { user } = useAuth();
  const router = useRouter();

  const [step, setStep] = useState(1);
  const [title, setTitle] = useState("");
  const [seniority, setSeniority] = useState<typeof SENIORITY_OPTIONS[number]>("senior");
  const [department, setDepartment] = useState("Engineering");
  const [skillInput, setSkillInput] = useState("");
  const [skills, setSkills] = useState<string[]>([]);
  const [salaryMin, setSalaryMin] = useState("");
  const [salaryMax, setSalaryMax] = useState("");
  const [showSalary, setShowSalary] = useState(true);
  const [preset, setPreset] = useState<ScorePreset>("technical");
  const [weights, setWeights] = useState<ScoreWeights>(PRESETS[0].weights);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const addSkill = () => {
    const trimmed = skillInput.trim();
    if (trimmed && !skills.includes(trimmed)) {
      setSkills((s) => [...s, trimmed]);
      setSkillInput("");
    }
  };
  const removeSkill = (s: string) => setSkills((prev) => prev.filter((x) => x !== s));

  const handleNext = () => {
    if (step === 1) {
      if (!title.trim()) { setError("Job title is required."); return; }
      if (skills.length === 0) { setError("Add at least one required skill."); return; }
    }
    setError(null);
    setStep((s) => s + 1);
  };

  const handleSubmit = async () => {
    if (!user) return;
    setSaving(true);
    setError(null);
    try {
      const userSnap = await getDoc(doc(db, "users", user.uid));
      const companyId = userSnap.data()?.companyId;
      if (!companyId) { router.push("/hr/onboarding"); return; }
      const companySnap = await getDoc(doc(db, "companies", companyId));
      const companyName = companySnap.data()?.name ?? "Unknown Company";

      await addDoc(collection(db, "jobs"), {
        companyId, companyName, recruiterId: user.uid,
        title: title.trim(), seniority, department,
        skills,
        salary_min: showSalary && salaryMin ? parseInt(salaryMin) : null,
        salary_max: showSalary && salaryMax ? parseInt(salaryMax) : null,
        scoreWeights: weights,
        scorePreset: preset,
        status: "active",
        applicantCount: 0,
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

  const selectedPreset = PRESETS.find((p) => p.id === preset)!;

  return (
    <div className="min-h-screen font-body relative" style={{ background: "#0e0e0e", color: "#ffffff" }}>
      {/* Ambient glow */}
      <div className="fixed top-[-10%] left-[-5%] w-[40%] h-[40%] rounded-full pointer-events-none"
        style={{ background: "rgba(185,159,255,0.07)", filter: "blur(120px)" }} />

      {/* Top bar */}
      <header className="fixed top-0 left-0 right-0 z-40 flex items-center justify-between px-6 h-16"
        style={{ background: "#0e0e0e", boxShadow: "0 20px 40px rgba(185,159,255,0.04)" }}>
        <div className="flex items-center gap-4">
          <button onClick={() => step > 1 ? setStep(s => s - 1) : router.back()}
            className="p-2 rounded-full transition-colors hover:bg-[#262626]"
            style={{ color: "#b99fff" }}>
            <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
              <path d="M12 4L6 10l6 6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
          </button>
          <div>
            <p className="font-headline font-bold text-lg text-white">
              {step === 1 ? "Job Intelligence" : step === 2 ? "Scoring Presets" : "Review & Launch"}
            </p>
            <p className="text-[10px] font-bold uppercase tracking-[0.2em]" style={{ color: "#b99fff" }}>
              Hyers.ai
            </p>
          </div>
        </div>
        <span className="font-body font-bold text-[10px] uppercase tracking-widest" style={{ color: "#b99fff" }}>
          Step 0{step} / 03
        </span>
      </header>

      <main className="pt-24 pb-32 px-6 max-w-4xl mx-auto">
        {/* Progress bar */}
        <div className="mb-12">
          <div className="flex items-center justify-between mb-4">
            <span className="font-headline font-bold text-sm tracking-widest uppercase" style={{ color: "#b99fff" }}>
              Step 0{step} / 03
            </span>
            <span className="font-body font-medium text-sm" style={{ color: "#adaaaa" }}>
              {step === 1 ? "Basic Intelligence" : step === 2 ? "Scoring Presets" : "Review & Launch"}
            </span>
          </div>
          <div className="h-1.5 w-full rounded-full overflow-hidden" style={{ background: "#262626" }}>
            <motion.div
              className="h-full rounded-full"
              style={{ background: "linear-gradient(135deg, #b99fff, #ad8eff)" }}
              animate={{ width: `${(step / 3) * 100}%` }}
              transition={{ duration: 0.4 }}
            />
          </div>
        </div>

        {/* ── Step 1: Basic Info ── */}
        {step === 1 && (
          <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="space-y-8">
            <div>
              <h2 className="font-headline text-4xl font-extrabold tracking-tighter mb-2">Create New Opening</h2>
              <p className="text-lg" style={{ color: "#adaaaa" }}>Define the blueprint for your next visionary hire.</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
              {/* Job title */}
              <div className="md:col-span-12 rounded-xl p-8" style={{ background: "#131313" }}>
                <label className="block text-xs font-bold uppercase tracking-[0.2em] mb-4" style={{ color: "#b99fff" }}>
                  Job Title
                </label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Senior Product Designer"
                  autoFocus
                  className="w-full bg-transparent outline-none font-headline font-bold placeholder:text-[#262626]"
                  style={{ fontSize: "1.75rem", color: "#ffffff" }}
                />
              </div>

              {/* Seniority */}
              <div className="md:col-span-6 rounded-xl p-6" style={{ background: "#1a1a1a" }}>
                <label className="block text-xs font-bold uppercase tracking-[0.2em] mb-6" style={{ color: "#adaaaa" }}>
                  Seniority
                </label>
                <div className="flex flex-wrap gap-2">
                  {SENIORITY_OPTIONS.map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => setSeniority(s)}
                      className="px-4 py-2 rounded-full text-sm font-medium transition-all"
                      style={
                        seniority === s
                          ? { background: "linear-gradient(135deg, #b99fff, #ad8eff)", color: "#38008d", fontWeight: 700 }
                          : { border: "1px solid rgba(72,72,71,0.3)", color: "#adaaaa" }
                      }
                    >
                      {SENIORITY_LABELS[s]}
                    </button>
                  ))}
                </div>
              </div>

              {/* Department */}
              <div className="md:col-span-6 rounded-xl p-6" style={{ background: "#1a1a1a" }}>
                <label className="block text-xs font-bold uppercase tracking-[0.2em] mb-4" style={{ color: "#adaaaa" }}>
                  Department
                </label>
                <select
                  value={department}
                  onChange={(e) => setDepartment(e.target.value)}
                  className="w-full rounded-lg py-3 px-4 outline-none appearance-none font-body"
                  style={{ background: "#131313", border: "1px solid rgba(72,72,71,0.2)", color: "#ffffff" }}
                >
                  {DEPARTMENTS.map((d) => <option key={d}>{d}</option>)}
                </select>
              </div>

              {/* Skills */}
              <div className="md:col-span-12 rounded-xl p-8 relative overflow-hidden" style={{ background: "#131313" }}>
                <div className="absolute top-0 right-0 p-6 opacity-5">
                  <svg width="80" height="80" viewBox="0 0 80 80" fill="none">
                    <path d="M40 10L50 30H70L55 45L60 65L40 55L20 65L25 45L10 30H30L40 10Z" fill="#b99fff"/>
                  </svg>
                </div>
                <label className="block text-xs font-bold uppercase tracking-[0.2em] mb-6" style={{ color: "#b99fff" }}>
                  Required Intelligence (Skills)
                </label>
                <div className="flex flex-wrap gap-3 mb-4">
                  {skills.map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => removeSkill(s)}
                      className="flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all hover:opacity-70"
                      style={{ background: "#262626", border: "1px solid rgba(72,72,71,0.15)", color: "#ffffff" }}
                    >
                      {s}
                      <span style={{ color: "#adaaaa" }}>×</span>
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={() => document.getElementById("skill-input")?.focus()}
                    className="flex items-center gap-2 px-4 py-2 rounded-lg border text-sm font-bold transition-all hover:bg-[#b99fff]/20"
                    style={{ background: "rgba(185,159,255,0.1)", color: "#b99fff", borderColor: "rgba(185,159,255,0.2)" }}
                  >
                    <span>+</span> Add Skill
                  </button>
                </div>
                <div className="flex gap-2">
                  <input
                    id="skill-input"
                    type="text"
                    value={skillInput}
                    onChange={(e) => setSkillInput(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), addSkill())}
                    placeholder="Type a skill and press Enter…"
                    className="flex-1 rounded-lg px-4 py-2.5 outline-none text-sm font-body"
                    style={{ background: "#1a1a1a", border: "none", color: "#ffffff" }}
                  />
                  <button type="button" onClick={addSkill}
                    className="px-4 py-2.5 rounded-lg text-sm font-bold transition-all"
                    style={{ background: "rgba(185,159,255,0.15)", color: "#b99fff" }}>
                    Add
                  </button>
                </div>
              </div>

              {/* Salary */}
              <div className="md:col-span-12 rounded-xl p-8" style={{ background: "#1a1a1a" }}>
                <div className="flex items-center justify-between mb-8">
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-[0.2em] mb-1" style={{ color: "#adaaaa" }}>
                      Salary Range
                    </label>
                    <p className="text-sm" style={{ color: "#adaaaa" }}>Include compensation for transparency.</p>
                  </div>
                  {/* Toggle */}
                  <button type="button" onClick={() => setShowSalary(v => !v)}
                    className="relative w-11 h-6 rounded-full transition-all"
                    style={{ background: showSalary ? "#b99fff" : "#262626" }}>
                    <div className="absolute top-0.5 w-5 h-5 rounded-full bg-white transition-all"
                      style={{ left: showSalary ? "calc(100% - 1.375rem)" : "2px" }} />
                  </button>
                </div>
                {showSalary && (
                  <div className="grid grid-cols-2 gap-6">
                    {[
                      { label: "Min (USD)", val: salaryMin, set: setSalaryMin, ph: "120,000" },
                      { label: "Max (USD)", val: salaryMax, set: setSalaryMax, ph: "160,000" },
                    ].map(({ label, val, set, ph }) => (
                      <div key={label} className="space-y-2">
                        <label className="text-[10px] uppercase tracking-widest font-bold" style={{ color: "#adaaaa" }}>{label}</label>
                        <div className="relative">
                          <span className="absolute left-4 top-1/2 -translate-y-1/2" style={{ color: "#adaaaa" }}>$</span>
                          <input
                            type="number"
                            value={val}
                            onChange={(e) => set(e.target.value)}
                            placeholder={ph}
                            className="w-full rounded-lg py-4 pr-4 outline-none font-body"
                            style={{ background: "#131313", border: "none", color: "#ffffff", paddingLeft: "2rem" }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </motion.div>
        )}

        {/* ── Step 2: Scoring Presets ── */}
        {step === 2 && (
          <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="space-y-8">
            <div>
              <p className="font-body font-bold text-sm mb-2 uppercase tracking-widest" style={{ color: "#b99fff" }}>
                Scoring Intelligence
              </p>
              <h2 className="font-headline text-5xl font-extrabold tracking-tighter mb-4">Define Success Criteria.</h2>
              <p className="text-lg max-w-2xl leading-relaxed" style={{ color: "#adaaaa" }}>
                Adjust the weightings to determine how candidates are ranked for this role.
              </p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              {/* Preset cards */}
              <div className="lg:col-span-7 space-y-4">
                {PRESETS.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => { setPreset(p.id); setWeights(p.weights); }}
                    className="w-full text-left rounded-xl p-6 transition-all"
                    style={{
                      background: preset === p.id ? "#131313" : "rgba(26,26,26,0.5)",
                      borderLeft: preset === p.id ? "4px solid #b99fff" : "4px solid transparent",
                    }}
                    onMouseEnter={(e) => { if (preset !== p.id) e.currentTarget.style.background = "#131313"; }}
                    onMouseLeave={(e) => { if (preset !== p.id) e.currentTarget.style.background = "rgba(26,26,26,0.5)"; }}
                  >
                    <div className="flex items-start justify-between">
                      <div className="flex gap-4">
                        <div className="w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0"
                          style={{ background: preset === p.id ? "rgba(185,159,255,0.2)" : "#262626", color: preset === p.id ? "#b99fff" : "#adaaaa" }}>
                          {p.id === "technical" ? "⌥" : p.id === "softSkills" ? "◎" : "⊞"}
                        </div>
                        <div>
                          <h4 className="font-headline font-bold text-lg mb-1">{p.label}</h4>
                          <p className="text-sm" style={{ color: "#adaaaa" }}>{p.desc}</p>
                        </div>
                      </div>
                      <div className="w-6 h-6 rounded-full border-2 flex items-center justify-center flex-shrink-0 ml-4"
                        style={{ borderColor: preset === p.id ? "#b99fff" : "rgba(72,72,71,0.5)" }}>
                        {preset === p.id && <div className="w-3 h-3 rounded-full" style={{ background: "#b99fff" }} />}
                      </div>
                    </div>
                  </button>
                ))}
              </div>

              {/* Weight visualization */}
              <div className="lg:col-span-5">
                <div className="rounded-2xl p-8 relative overflow-hidden" style={{ background: "#1a1a1a" }}>
                  <div className="absolute -top-24 -right-24 w-64 h-64 rounded-full pointer-events-none"
                    style={{ background: "rgba(185,159,255,0.1)", filter: "blur(100px)" }} />
                  <h3 className="font-headline text-xl mb-8 flex items-center gap-2">
                    <span style={{ color: "#b99fff" }}>◈</span> Intelligence Distribution
                  </h3>
                  <div className="space-y-8 relative z-10">
                    {[
                      { label: "Skill Alignment", value: weights.skillMatch, color: "#c7fff0" },
                      { label: "Challenge Score", value: weights.challengePerf, color: "#b99fff" },
                      { label: "Human Edge", value: weights.profileCompletion, color: "#9c8fff" },
                      { label: "Experience", value: weights.experienceRelevance, color: "#767575" },
                    ].map(({ label, value, color }) => (
                      <div key={label} className="space-y-3">
                        <div className="flex justify-between items-end">
                          <span className="font-body text-xs uppercase tracking-widest" style={{ color: "#adaaaa" }}>{label}</span>
                          <span className="font-headline font-bold text-2xl" style={{ color }}>{value}%</span>
                        </div>
                        <div className="h-1.5 w-full rounded-full overflow-hidden" style={{ background: "#262626" }}>
                          <motion.div
                            className="h-full rounded-full"
                            animate={{ width: `${value}%` }}
                            style={{ background: color, boxShadow: `0 0 15px ${color}4d` }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                  <div className="mt-8 p-4 rounded-lg" style={{ background: "#131313", borderLeft: "2px solid rgba(199,255,240,0.2)" }}>
                    <p className="text-xs leading-relaxed" style={{ color: "#adaaaa" }}>
                      <strong style={{ color: "#c7fff0" }}>Pro-tip:</strong> {selectedPreset.desc}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </motion.div>
        )}

        {/* ── Step 3: Review ── */}
        {step === 3 && (
          <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="space-y-10">
            <div>
              <p className="font-body text-xs tracking-widest uppercase mb-2" style={{ color: "#b99fff" }}>Step 3 of 3</p>
              <h2 className="font-headline font-extrabold text-4xl tracking-tighter">Review &amp; Launch</h2>
            </div>

            {/* Preview card */}
            <div>
              <div className="flex justify-between items-end px-2 mb-4">
                <h3 className="font-headline font-bold text-lg" style={{ color: "#adaaaa" }}>Candidate View</h3>
                <span className="text-xs font-medium" style={{ color: "#adaaaa" }}>Visual Preview</span>
              </div>
              <div className="relative">
                <div className="absolute -inset-0.5 rounded-xl opacity-30" style={{ background: "linear-gradient(135deg, rgba(185,159,255,0.2), rgba(199,255,240,0.2))", filter: "blur(4px)" }} />
                <div className="relative rounded-xl overflow-hidden" style={{ background: "#1a1a1a" }}>
                  <div className="relative h-48" style={{ background: "linear-gradient(135deg, #1a1a1a, #262626)" }}>
                    <div className="absolute top-4 left-4">
                      <div className="px-3 py-1.5 rounded-full text-[10px] font-bold uppercase tracking-wider"
                        style={{ background: "rgba(19,19,19,0.8)", backdropFilter: "blur(8px)", color: "#ffffff" }}>
                        {department}
                      </div>
                    </div>
                    <div className="absolute top-4 right-4">
                      <div className="w-16 h-16 rounded-full flex flex-col items-center justify-center"
                        style={{ background: "rgba(14,14,14,0.6)", backdropFilter: "blur(12px)", border: "2px solid #c7fff0" }}>
                        <span className="font-headline font-bold text-lg leading-none" style={{ color: "#c7fff0" }}>94%</span>
                        <span className="text-[8px] font-bold uppercase tracking-tighter" style={{ color: "rgba(199,255,240,0.8)" }}>Match</span>
                      </div>
                    </div>
                    <div className="absolute bottom-6 left-6">
                      <h4 className="font-headline font-bold text-2xl text-white">{title || "Job Title"}</h4>
                      <div className="flex items-center gap-2 mt-1">
                        <span className="text-sm font-medium" style={{ color: "#b99fff" }}>Your Company</span>
                        <span className="w-1 h-1 rounded-full" style={{ background: "#adaaaa" }} />
                        <span className="text-sm" style={{ color: "#adaaaa" }}>{SENIORITY_LABELS[seniority]}</span>
                      </div>
                    </div>
                  </div>
                  <div className="p-6 space-y-4">
                    <div className="flex flex-wrap gap-2">
                      {skills.slice(0, 4).map((s) => (
                        <span key={s} className="px-3 py-1 rounded text-[11px] font-medium"
                          style={{ background: "#262626", color: "#adaaaa", border: "1px solid rgba(72,72,71,0.1)" }}>
                          {s}
                        </span>
                      ))}
                    </div>
                    {showSalary && salaryMin && salaryMax && (
                      <div className="flex justify-between items-center pt-4" style={{ borderTop: "1px solid rgba(72,72,71,0.1)" }}>
                        <div>
                          <span className="text-[10px] uppercase tracking-widest font-bold block mb-1" style={{ color: "#adaaaa" }}>Salary Range</span>
                          <span className="font-headline font-bold text-lg">${parseInt(salaryMin).toLocaleString()} – ${parseInt(salaryMax).toLocaleString()}</span>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>

            {/* Intelligence summary */}
            <div className="rounded-2xl p-8 space-y-8" style={{ background: "#131313" }}>
              <h3 className="font-headline font-bold text-xl flex items-center gap-3">
                <span style={{ color: "#b99fff" }}>◈</span> Intelligence Summary
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                <div className="space-y-2">
                  <label className="text-[10px] font-bold uppercase tracking-[0.2em]" style={{ color: "#adaaaa" }}>Scoring Preset</label>
                  <div className="flex items-center gap-3 font-semibold">
                    <span style={{ color: "#c7fff0" }}>✓</span> {selectedPreset.label}
                  </div>
                </div>
                <div className="space-y-4">
                  <label className="text-[10px] font-bold uppercase tracking-[0.2em]" style={{ color: "#adaaaa" }}>Weighting Breakdown</label>
                  <div className="space-y-3">
                    {[
                      { label: "Skill Alignment", value: weights.skillMatch, color: "#b99fff" },
                      { label: "Challenge Score", value: weights.challengePerf, color: "#ffffff" },
                      { label: "Human Edge", value: weights.profileCompletion, color: "#9c8fff" },
                      { label: "Experience", value: weights.experienceRelevance, color: "#767575" },
                    ].map(({ label, value, color }) => (
                      <div key={label} className="space-y-1.5">
                        <div className="flex justify-between text-[11px] font-medium">
                          <span style={{ color: "#adaaaa" }}>{label}</span>
                          <span style={{ color }}>{value}%</span>
                        </div>
                        <div className="h-1 w-full rounded-full overflow-hidden" style={{ background: "#262626" }}>
                          <div className="h-full rounded-full" style={{ width: `${value}%`, background: color }} />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </motion.div>
        )}

        {/* Error */}
        {error && (
          <p className="mt-4 text-sm px-3 py-2 rounded-lg"
            style={{ color: "#ff6e84", background: "rgba(255,110,132,0.08)", border: "1px solid rgba(255,110,132,0.15)" }}>
            {error}
          </p>
        )}

        {/* CTA */}
        <div className="pt-8 flex flex-col items-center">
          <button
            type="button"
            onClick={step < 3 ? handleNext : handleSubmit}
            disabled={saving}
            className="w-full py-5 rounded-full font-headline font-extrabold text-xl tracking-tight flex items-center justify-center gap-3 group transition-all active:scale-[0.98] disabled:opacity-50"
            style={{
              background: "linear-gradient(135deg, #b99fff, #ad8eff)",
              color: "#38008d",
              boxShadow: "0 4px 30px rgba(185,159,255,0.4)",
            }}
          >
            {saving ? "Posting…" : step < 3 ? (
              <>
                {step === 1 ? "Next: Scoring Presets" : "Next: Review & Launch"}
                <svg width="20" height="20" viewBox="0 0 20 20" fill="none" className="group-hover:translate-x-1 transition-transform">
                  <path d="M4 10H16M11 5l5 5-5 5" stroke="#38008d" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                </svg>
              </>
            ) : "Launch Opening →"}
          </button>
          {step < 3 && (
            <p className="mt-6 text-sm font-medium flex items-center gap-2" style={{ color: "#adaaaa" }}>
              <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
                <rect x="2" y="6" width="10" height="7" rx="1.5" stroke="#adaaaa" strokeWidth="1.2"/>
                <path d="M4.5 6V4.5a2.5 2.5 0 015 0V6" stroke="#adaaaa" strokeWidth="1.2" strokeLinecap="round"/>
              </svg>
              AI algorithms will use these details to pre-vet candidates.
            </p>
          )}
        </div>
      </main>
    </div>
  );
}
