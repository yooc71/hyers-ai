"use client";

import { useState, useEffect, useCallback } from "react";
import { useRouter, useParams, useSearchParams } from "next/navigation";
import { motion } from "framer-motion";
import { useAuth } from "@/hooks/useAuth";
import { doc, getDoc, setDoc, serverTimestamp } from "firebase/firestore";
import { db } from "@/lib/firebase/client";
import type { Candidate, Job, HrApproval } from "@/types";
import { calculateCandidateScore, getMatchingSkills } from "@/lib/scoring";

const SOFT_SKILLS = [
  { label: "Communication",   key: "comm" },
  { label: "Adaptability",    key: "adapt" },
  { label: "Problem Solving", key: "prob" },
  { label: "Empathy",         key: "emph" },
];

/** Deterministically derive soft skill scores from human_edge_score */
function deriveSoftSkills(base: number) {
  const seed = base / 100;
  return [
    Math.min(10, +(base * 0.011 + 0.5).toFixed(1)),
    Math.min(10, +(base * 0.0108).toFixed(1)),
    Math.min(10, +(base * 0.0115 + 0.8).toFixed(1)),
    Math.min(10, +(base * 0.0098 + seed).toFixed(1)),
  ];
}

/** Map a skill to a proficiency level based on its position in the array */
function getSkillLevel(index: number): { label: string; filled: number } {
  if (index < 2) return { label: "Expert",       filled: 3 };
  if (index < 4) return { label: "Advanced",      filled: 2 };
  return          { label: "Intermediate",  filled: 1 };
}

export default function CandidateProfilePage() {
  const { user } = useAuth();
  const router = useRouter();
  const params = useParams();
  const searchParams = useSearchParams();

  const candidateId = params.id as string;
  const jobId = searchParams.get("jobId") ?? "";

  const [candidate, setCandidate] = useState<Candidate | null>(null);
  const [job, setJob] = useState<Job | null>(null);
  const [approval, setApproval] = useState<HrApproval["decision"] | null>(null);
  const [loading, setLoading] = useState(true);
  const [acting, setActing] = useState(false);

  const load = useCallback(async () => {
    if (!user) return;
    try {
      const candSnap = await getDoc(doc(db, "candidates", candidateId));
      if (candSnap.exists()) setCandidate(candSnap.data() as Candidate);

      if (jobId) {
        const jobSnap = await getDoc(doc(db, "jobs", jobId));
        if (jobSnap.exists()) setJob({ id: jobId, ...jobSnap.data() } as Job);

        const approvalSnap = await getDoc(doc(db, "hrApprovals", `${jobId}_${candidateId}`));
        if (approvalSnap.exists()) setApproval(approvalSnap.data().decision);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, [user, candidateId, jobId]);

  useEffect(() => { load(); }, [load]);

  const handleApprove = async (decision: HrApproval["decision"]) => {
    if (!job) return;
    setActing(true);
    try {
      const scoreResult = candidate && job ? calculateCandidateScore(job, candidate) : { total: 0 };
      await setDoc(doc(db, "hrApprovals", `${jobId}_${candidateId}`), {
        jobId, candidateId, decision,
        score: scoreResult.total,
        createdAt: serverTimestamp(),
      });
      if (decision === "approved") {
        await fetch("/api/matches", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ candidateId, jobId }),
        });
      }
      setApproval(decision);
    } catch (err) {
      console.error(err);
    } finally {
      setActing(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center" style={{ background: "#0e0e0e" }}>
        <div className="w-8 h-8 rounded-full animate-spin"
          style={{ border: "2px solid rgba(185,159,255,0.15)", borderTopColor: "#b99fff" }} />
      </div>
    );
  }

  if (!candidate) {
    return (
      <div className="min-h-screen flex items-center justify-center" style={{ background: "#0e0e0e" }}>
        <p className="text-sm" style={{ color: "#adaaaa" }}>Candidate not found.</p>
      </div>
    );
  }

  const scoreResult = job ? calculateCandidateScore(job, candidate) : null;
  const matchScore = scoreResult?.total ?? 0;
  const { matched } = job ? getMatchingSkills(job.skills, candidate.skills) : { matched: [] };
  const skillPct = job ? Math.round((matched.length / Math.max(job.skills.length, 1)) * 100) : 0;
  const softScores = deriveSoftSkills(candidate.human_edge_score);

  // Build experience timeline from experience_summary (split by sentence)
  const timelineSentences = candidate.experience_summary
    ? candidate.experience_summary.split(/[.!]/).map(s => s.trim()).filter(Boolean).slice(0, 3)
    : [];

  return (
    <div className="min-h-screen pb-32" style={{ background: "#0e0e0e", fontFamily: "Manrope, sans-serif" }}>
      {/* Ambient glow */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden">
        <div className="absolute -top-24 -left-24 w-[400px] h-[400px] rounded-full"
          style={{ background: "radial-gradient(circle, rgba(185,159,255,0.06) 0%, transparent 70%)" }} />
      </div>

      <main className="max-w-7xl mx-auto px-6 mt-8 space-y-12">

        {/* Back + actions header */}
        <div className="flex items-center justify-between">
          <button
            onClick={() => jobId ? router.push(`/hr/jobs/${jobId}`) : router.push("/hr/jobs")}
            className="flex items-center gap-2 text-sm transition-opacity hover:opacity-70"
            style={{ color: "#adaaaa" }}
          >
            <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
              <path d="M8.5 2L4 7l4.5 5" stroke="#adaaaa" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
            Back
          </button>

          {job && !approval && (
            <div className="flex gap-3">
              <button
                onClick={() => handleApprove("passed")}
                disabled={acting}
                className="px-5 py-2 rounded-full font-bold text-sm transition-all hover:opacity-70 disabled:opacity-50"
                style={{ border: "1px solid rgba(255,255,255,0.12)", color: "#adaaaa" }}
              >
                Pass
              </button>
              <button
                onClick={() => handleApprove("approved")}
                disabled={acting}
                className="px-6 py-2 rounded-full font-bold text-sm transition-all active:scale-95 disabled:opacity-50"
                style={{ background: "linear-gradient(135deg, #b99fff, #ad8eff)", color: "#1c0071" }}
              >
                {acting ? "Approving…" : "Approve"}
              </button>
            </div>
          )}
          {approval && (
            <span className="px-4 py-2 rounded-full text-xs font-bold"
              style={
                approval === "approved"
                  ? { background: "rgba(199,255,240,0.08)", color: "#c7fff0", border: "1px solid rgba(199,255,240,0.2)" }
                  : { background: "rgba(255,255,255,0.04)", color: "#adaaaa", border: "1px solid rgba(255,255,255,0.08)" }
              }>
              {approval === "approved" ? "✓ Approved" : "Passed"}
            </span>
          )}
        </div>

        {/* Hero: Match Score + Human Edge */}
        <motion.section
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center"
        >
          {/* Match Score Ring */}
          <div className="lg:col-span-5 flex flex-col items-center justify-center p-8 rounded-2xl relative overflow-hidden"
            style={{ background: "rgba(26,26,26,0.6)" }}>
            <div className="absolute -top-24 -left-24 w-64 h-64 rounded-full pointer-events-none"
              style={{ background: "rgba(185,159,255,0.08)", filter: "blur(80px)" }} />

            {/* Score ring */}
            <div className="relative w-56 h-56 flex items-center justify-center mb-6">
              {/* Background ring */}
              <svg className="absolute inset-0 w-full h-full -rotate-90" viewBox="0 0 200 200">
                <circle cx="100" cy="100" r="88" fill="none" stroke="#262626" strokeWidth="10"/>
                <circle
                  cx="100" cy="100" r="88" fill="none"
                  stroke="#c7fff0" strokeWidth="10" strokeLinecap="round"
                  strokeDasharray={`${2 * Math.PI * 88 * matchScore / 100} ${2 * Math.PI * 88}`}
                  style={{ filter: "drop-shadow(0 0 8px rgba(199,255,240,0.4))" }}
                />
              </svg>
              <div className="text-center z-10">
                <span className="block text-6xl font-extrabold tracking-tighter"
                  style={{ fontFamily: "Syne, sans-serif", color: "#c7fff0" }}>
                  {matchScore}<span className="text-2xl font-medium opacity-60">%</span>
                </span>
                <span className="block text-xs font-bold uppercase tracking-widest mt-1"
                  style={{ color: "#adaaaa" }}>
                  Match Score
                </span>
              </div>
            </div>

            {/* Stats row */}
            <div className="grid grid-cols-2 gap-4 w-full mb-6">
              {job && (
                <div className="rounded-xl p-3 text-center" style={{ background: "#1a1a1a" }}>
                  <span className="block text-xl font-bold" style={{ color: "#c7fff0" }}>{skillPct}%</span>
                  <span className="text-[10px] uppercase tracking-widest" style={{ color: "#adaaaa" }}>Skill Match</span>
                </div>
              )}
              <div className="rounded-xl p-3 text-center" style={{ background: "#1a1a1a" }}>
                <span className="block text-xl font-bold" style={{ color: "#b99fff" }}>{candidate.human_edge_score}</span>
                <span className="text-[10px] uppercase tracking-widest" style={{ color: "#adaaaa" }}>Human Edge</span>
              </div>
            </div>

            <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full"
              style={{ background: "rgba(199,255,240,0.08)", border: "1px solid rgba(199,255,240,0.2)", color: "#c7fff0" }}>
              <svg width="12" height="12" viewBox="0 0 12 12" fill="currentColor">
                <path d="M6 0a6 6 0 100 12A6 6 0 006 0zm2.7 4.4L5.5 7.8 3.3 5.6a.5.5 0 10-.6.7l2.5 2.5c.2.2.5.2.7 0l3.5-3.8a.5.5 0 10-.7-.6z"/>
              </svg>
              <span className="text-xs font-bold uppercase tracking-wider">
                {candidate.automation_risk} Automation Risk
              </span>
            </div>
          </div>

          {/* Human Edge Breakdown */}
          <div className="lg:col-span-7 space-y-6">
            <div className="flex items-end justify-between">
              <h2 className="text-2xl font-bold tracking-tight" style={{ fontFamily: "Syne, sans-serif", color: "#ffffff" }}>
                Human Edge Breakdown
              </h2>
              <span className="text-sm uppercase tracking-widest" style={{ color: "#adaaaa" }}>Soft Skill Core</span>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {SOFT_SKILLS.map((skill, i) => (
                <motion.div
                  key={skill.key}
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: i * 0.08 }}
                  className="p-5 rounded-xl space-y-3"
                  style={{ background: "#131313" }}
                >
                  <div className="flex justify-between items-center">
                    <span className="font-bold text-sm" style={{ color: "#ffffff" }}>{skill.label}</span>
                    <span className="font-bold" style={{ color: "#c7fff0" }}>{softScores[i]}</span>
                  </div>
                  <div className="h-1.5 w-full rounded-full overflow-hidden" style={{ background: "#262626" }}>
                    <motion.div
                      className="h-full rounded-full"
                      style={{ background: "#c7fff0" }}
                      initial={{ width: 0 }}
                      animate={{ width: `${softScores[i] * 10}%` }}
                      transition={{ duration: 0.8, delay: i * 0.1 }}
                    />
                  </div>
                </motion.div>
              ))}
            </div>
          </div>
        </motion.section>

        {/* Technical Proficiency Grid */}
        <motion.section
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="space-y-6"
        >
          <h2 className="text-2xl font-bold tracking-tight" style={{ fontFamily: "Syne, sans-serif", color: "#ffffff" }}>
            Technical Proficiency
          </h2>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
            {candidate.skills.slice(0, 6).map((skill, i) => {
              const level = getSkillLevel(i);
              return (
                <div
                  key={skill}
                  className="p-4 rounded-xl"
                  style={{ background: "#20201f", border: "1px solid rgba(72,72,71,0.1)" }}
                >
                  <span className="block font-bold text-sm mb-3" style={{ color: "#ffffff" }}>{skill}</span>
                  <div className="flex gap-1 mb-2">
                    {[0, 1, 2].map((dot) => (
                      <div
                        key={dot}
                        className="h-1 flex-1 rounded-full"
                        style={{ background: dot < level.filled ? "#b99fff" : "#262626" }}
                      />
                    ))}
                  </div>
                  <span className="text-[10px] uppercase font-medium" style={{ color: "#adaaaa" }}>
                    {level.label}
                  </span>
                </div>
              );
            })}
          </div>
        </motion.section>

        {/* Impact History + Experience */}
        <motion.section
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="grid grid-cols-1 lg:grid-cols-12 gap-8"
        >
          {/* Timeline */}
          <div className="lg:col-span-5 space-y-6">
            <h2 className="text-2xl font-bold tracking-tight" style={{ fontFamily: "Syne, sans-serif", color: "#ffffff" }}>
              Impact History
            </h2>
            <div className="relative pl-8 space-y-8"
              style={{ borderLeft: "none" }}>
              {/* Gradient line */}
              <div className="absolute left-0 top-2 bottom-2 w-0.5"
                style={{ background: "linear-gradient(to bottom, #b99fff, transparent)" }} />

              {timelineSentences.length > 0 ? (
                timelineSentences.map((sentence, i) => (
                  <div key={i} className="relative">
                    <div className="absolute -left-[35px] top-1.5 w-4 h-4 rounded-full"
                      style={{
                        background: i === 0 ? "#b99fff" : "#262626",
                        border: "4px solid #0e0e0e",
                        boxShadow: i === 0 ? "0 0 15px rgba(185,159,255,0.4)" : "none",
                      }} />
                    <div>
                      <span className="text-xs font-bold uppercase tracking-widest"
                        style={{ color: i === 0 ? "#b99fff" : "#adaaaa" }}>
                        {candidate.professional_title}
                      </span>
                      <p className="text-sm mt-1 leading-relaxed" style={{ color: "#adaaaa" }}>
                        {sentence}.
                      </p>
                    </div>
                  </div>
                ))
              ) : (
                <p className="text-sm" style={{ color: "#adaaaa" }}>
                  {candidate.experience_summary}
                </p>
              )}
            </div>
          </div>

          {/* Candidate Summary Card */}
          <div className="lg:col-span-7 space-y-6">
            <h2 className="text-2xl font-bold tracking-tight" style={{ fontFamily: "Syne, sans-serif", color: "#ffffff" }}>
              Profile Summary
            </h2>
            <div className="rounded-2xl overflow-hidden" style={{ background: "#1a1a1a", border: "1px solid rgba(72,72,71,0.1)" }}>
              {/* Header */}
              <div className="p-6" style={{ background: "#131313" }}>
                <div className="flex items-start justify-between mb-4">
                  <div>
                    <p className="text-xs font-bold uppercase tracking-widest mb-1" style={{ color: "#b99fff" }}>
                      {candidate.professional_title}
                    </p>
                    <h3 className="text-xl font-bold" style={{ fontFamily: "Syne, sans-serif", color: "#ffffff" }}>
                      {candidate.location}
                    </h3>
                  </div>
                  <span className="px-3 py-1 rounded-full text-[10px] font-extrabold uppercase tracking-widest"
                    style={{ background: "rgba(199,255,240,0.08)", color: "#c7fff0" }}>
                    {candidate.profile_strength}% Profile
                  </span>
                </div>
                <p className="text-sm leading-relaxed" style={{ color: "#adaaaa" }}>
                  {candidate.experience_summary}
                </p>
              </div>

              {/* Skills */}
              <div className="p-6">
                <p className="text-[10px] font-bold uppercase tracking-widest mb-3" style={{ color: "#adaaaa" }}>
                  All Skills
                </p>
                <div className="flex flex-wrap gap-2">
                  {candidate.skills.map((s) => {
                    const isMatch = matched.some(m => m.toLowerCase() === s.toLowerCase());
                    return (
                      <span
                        key={s}
                        className="px-3 py-1 rounded-lg text-xs font-medium"
                        style={{
                          background: isMatch ? "rgba(199,255,240,0.08)" : "#262626",
                          color: isMatch ? "#c7fff0" : "#adaaaa",
                          border: isMatch ? "1px solid rgba(199,255,240,0.2)" : "none",
                        }}
                      >
                        {s}
                      </span>
                    );
                  })}
                </div>
              </div>

              {/* Stats footer */}
              <div className="px-6 pb-6 pt-2 flex items-center justify-between border-t"
                style={{ borderColor: "rgba(72,72,71,0.15)" }}>
                <div className="flex gap-6">
                  <div className="text-center">
                    <span className="block font-bold" style={{ color: "#c7fff0" }}>{candidate.human_edge_score}</span>
                    <span className="block text-[10px] uppercase font-bold" style={{ color: "#adaaaa" }}>Human Edge</span>
                  </div>
                  <div className="text-center">
                    <span className="block font-bold" style={{ color: "#b99fff" }}>{candidate.profile_strength}%</span>
                    <span className="block text-[10px] uppercase font-bold" style={{ color: "#adaaaa" }}>Strength</span>
                  </div>
                </div>
                {job && (
                  <button
                    onClick={() => router.push(`/hr/jobs/${jobId}`)}
                    className="flex items-center gap-2 text-sm font-bold transition-transform hover:translate-x-1"
                    style={{ color: "#b99fff" }}
                  >
                    View Rankings
                    <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
                      <path d="M5.5 2L10 7l-4.5 5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                    </svg>
                  </button>
                )}
              </div>
            </div>
          </div>
        </motion.section>
      </main>
    </div>
  );
}
