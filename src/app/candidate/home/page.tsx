"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { useAuth } from "@/hooks/useAuth";
import { doc, getDoc } from "firebase/firestore";
import { db } from "@/lib/firebase/client";
import type { Candidate } from "@/types";

function deriveSkillScore(baseScore: number, skillIndex: number): number {
  const offsets = [8, -4, -12, 6, -9, 4, -7, 2, -5, 10];
  return Math.min(99, Math.max(50, Math.round(baseScore + offsets[skillIndex % offsets.length])));
}

function getTopPercent(score: number): string {
  if (score >= 90) return "Top 4%";
  if (score >= 80) return "Top 16%";
  if (score >= 70) return "Top 30%";
  return "Top 50%";
}

const riskConfig = {
  low:    { label: "Low",    color: "#c7fff0", subtitle: "Your role is resilient to AI disruption." },
  medium: { label: "Medium", color: "#fbbf24", subtitle: "Some automation exposure in your field." },
  high:   { label: "High",   color: "#ff6e84", subtitle: "Consider upskilling to stay ahead." },
};

export default function CandidateHome() {
  const { user } = useAuth();
  const router = useRouter();
  const [candidate, setCandidate] = useState<Candidate | null>(null);
  const [loading, setLoading] = useState(true);
  const [showAllSkills, setShowAllSkills] = useState(false);

  useEffect(() => {
    if (!user) return;
    getDoc(doc(db, "candidates", user.uid))
      .then((snap) => {
        if (snap.exists()) setCandidate(snap.data() as Candidate);
        else router.replace("/candidate/onboarding");
      })
      .finally(() => setLoading(false));
  }, [user, router]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center" style={{ background: "#0e0e0e" }}>
        <div className="w-8 h-8 rounded-full animate-spin"
          style={{ border: "2px solid rgba(185,159,255,0.15)", borderTopColor: "#b99fff" }} />
      </div>
    );
  }

  if (!candidate) return null;

  const risk = riskConfig[candidate.automation_risk ?? "medium"];
  const displayName = candidate.name ?? user?.displayName ?? user?.email?.split("@")[0] ?? "there";
  const score = candidate.human_edge_score;
  const visibleSkills = candidate.skills.slice(0, showAllSkills ? undefined : 4);

  return (
    <div className="min-h-screen font-body relative" style={{ background: "#0e0e0e" }}>
      {/* Ambient mesh */}
      <div className="fixed inset-0 pointer-events-none -z-10 overflow-hidden">
        <div className="absolute -top-[10%] -left-[5%] w-[70%] h-[70%] rounded-full"
          style={{ background: "radial-gradient(circle, rgba(185,159,255,0.07) 0%, transparent 70%)" }} />
        <div className="absolute bottom-[10%] right-0 w-[50%] h-[50%] rounded-full"
          style={{ background: "radial-gradient(circle, rgba(199,255,240,0.05) 0%, transparent 70%)" }} />
      </div>

      <main className="pt-6 pb-32 px-5 max-w-lg mx-auto space-y-5">

        {/* ── Hero welcome ────────────────────────────────── */}
        <motion.section initial={{ opacity: 0, y: -12 }} animate={{ opacity: 1, y: 0 }}>
          <p className="text-xs font-bold uppercase tracking-widest mb-2" style={{ color: "#b99fff" }}>
            Welcome back, {displayName}
          </p>
          <h1 className="font-headline text-3xl font-black leading-tight">
            Your Career{" "}
            <span style={{
              background: "linear-gradient(90deg, #b99fff, #c7fff0)",
              WebkitBackgroundClip: "text",
              WebkitTextFillColor: "transparent",
              backgroundClip: "text",
            }}>
              Velocity Dashboard
            </span>
          </h1>
        </motion.section>

        {/* ── Human Edge Score ─────────────────────────────── */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.05 }}
          className="rounded-3xl p-6 relative overflow-hidden"
          style={{ background: "rgba(26,26,26,0.6)", backdropFilter: "blur(12px)", border: "1px solid rgba(255,255,255,0.05)" }}
        >
          <div className="absolute -right-16 -top-16 w-64 h-64 rounded-full pointer-events-none"
            style={{ background: "radial-gradient(circle, rgba(185,159,255,0.12) 0%, transparent 70%)" }} />
          <div className="relative">
            <div className="flex items-center gap-2 mb-6">
              <span className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-wider px-3 py-1.5 rounded-full"
                style={{ background: "rgba(255,255,255,0.05)", border: "1px solid rgba(255,255,255,0.08)" }}>
                <span className="w-2 h-2 rounded-full"
                  style={{ background: "#c7fff0", boxShadow: "0 0 8px rgba(199,255,240,0.7)" }} />
                Verified IQ/EQ Synthesis
              </span>
            </div>
            <p className="text-[10px] uppercase tracking-widest mb-1" style={{ color: "#adaaaa" }}>Human Edge Score</p>
            <div className="flex items-baseline gap-3 mb-4">
              <span className="font-headline text-7xl font-black">{score}%</span>
              <span className="font-bold text-sm" style={{ color: "#c7fff0" }}>↑ +2.4</span>
            </div>
            <div className="h-2 rounded-full overflow-hidden mb-4" style={{ background: "#262626" }}>
              <motion.div className="h-full rounded-full"
                style={{ background: "linear-gradient(90deg, #b99fff, #c7fff0)" }}
                initial={{ width: 0 }}
                animate={{ width: `${score}%` }}
                transition={{ duration: 1, ease: "easeOut", delay: 0.3 }} />
            </div>
            <p className="text-sm leading-relaxed" style={{ color: "#adaaaa" }}>
              Your reasoning and emotional intelligence place you in the{" "}
              <span className="font-bold" style={{ color: "#ffffff" }}>{getTopPercent(score)}</span>{" "}
              of candidates globally.
            </p>
          </div>
        </motion.div>

        {/* ── Profile Strength + Automation Risk ────────────── */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.08 }}
          className="grid grid-cols-2 gap-4"
        >
          <div className="rounded-3xl p-5"
            style={{
              background: "rgba(26,26,26,0.6)", backdropFilter: "blur(12px)",
              border: "1px solid rgba(255,255,255,0.05)",
              borderLeft: "3px solid #b99fff",
            }}>
            <p className="text-[10px] uppercase tracking-widest mb-4" style={{ color: "#adaaaa" }}>Profile Strength</p>
            <div className="relative w-20 h-20 mb-3">
              <svg className="w-full h-full" viewBox="0 0 36 36">
                <path d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                  fill="transparent" stroke="#262626" strokeWidth="3" />
                <path d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                  fill="transparent" stroke="#b99fff"
                  strokeDasharray={`${candidate.profile_strength}, 100`}
                  strokeLinecap="round" strokeWidth="3" />
              </svg>
              <div className="absolute inset-0 flex items-center justify-center font-headline font-bold text-lg">
                {candidate.profile_strength}%
              </div>
            </div>
            <p className="text-[10px]" style={{ color: "#adaaaa" }}>Complete your profile to unlock VIP matching.</p>
          </div>

          <div className="rounded-3xl p-5"
            style={{
              background: "rgba(26,26,26,0.6)", backdropFilter: "blur(12px)",
              border: "1px solid rgba(255,255,255,0.05)",
              borderLeft: "3px solid #c7fff0",
            }}>
            <p className="text-[10px] uppercase tracking-widest mb-4" style={{ color: "#adaaaa" }}>Automation Risk</p>
            <div className="flex items-center gap-2 mb-2">
              <div className="w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0"
                style={{ background: "rgba(199,255,240,0.1)", border: "1px solid rgba(199,255,240,0.2)" }}>
                <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                  <path d="M8 1L2 4.5v4c0 3.5 2.6 6.5 6 7 3.4-.5 6-3.5 6-7v-4L8 1z"
                    stroke="#c7fff0" strokeWidth="1.3" strokeLinejoin="round" />
                </svg>
              </div>
              <div>
                <p className="text-2xl font-headline font-black" style={{ color: risk.color }}>{risk.label}</p>
                <p className="text-[10px] font-bold uppercase" style={{ color: "#c7fff0" }}>Shield Active</p>
              </div>
            </div>
            <p className="text-[10px]" style={{ color: "#adaaaa" }}>{risk.subtitle}</p>
          </div>
        </motion.div>

        {/* ── Skills Inventory ─────────────────────────────── */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.11 }}
          className="rounded-3xl p-6"
          style={{ background: "rgba(26,26,26,0.6)", backdropFilter: "blur(12px)", border: "1px solid rgba(255,255,255,0.05)" }}
        >
          <div className="flex items-center justify-between mb-5">
            <h3 className="font-headline font-bold text-lg">Skills Inventory</h3>
            {candidate.skills.length > 4 && (
              <button onClick={() => setShowAllSkills(v => !v)}
                className="text-xs font-bold" style={{ color: "#b99fff" }}>
                {showAllSkills ? "View Less" : "View All"}
              </button>
            )}
          </div>
          <div className="grid grid-cols-2 gap-3">
            {visibleSkills.map((skill, i) => (
              <div key={skill} className="flex items-center justify-between p-3 rounded-xl"
                style={{ background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.05)" }}>
                <span className="text-sm font-medium truncate pr-2">{skill}</span>
                <span className="font-headline font-black text-sm flex-shrink-0">
                  {candidate.skill_scores?.[skill] ?? deriveSkillScore(score, i)}
                </span>
              </div>
            ))}
          </div>
        </motion.div>

        {/* ── Matching Projects ────────────────────────────── */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.14 }}
        >
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-headline text-xl font-bold">Matching Projects</h2>
          </div>
          <div className="space-y-4 cursor-pointer" onClick={() => router.push("/candidate/swipe")}>
            <div className="rounded-2xl p-5 transition-colors"
              style={{ background: "#131313", border: "1px solid rgba(255,255,255,0.04)" }}>
              <div className="flex items-center gap-2 mb-2">
                <span className="text-[10px] font-bold px-2 py-0.5 rounded uppercase"
                  style={{ background: "rgba(185,159,255,0.15)", color: "#b99fff" }}>
                  High Priority
                </span>
              </div>
              <h4 className="font-headline text-base font-bold mb-1">Senior Product Designer, Neobank</h4>
              <p className="text-sm mb-3" style={{ color: "#adaaaa" }}>Lead the transition to a unified design ecosystem.</p>
              <div className="flex items-center justify-between">
                <span className="text-sm font-bold" style={{ color: "#c7fff0" }}>$160k – $210k</span>
                <span className="text-xs" style={{ color: "#adaaaa" }}>Remote</span>
              </div>
            </div>
            <div className="rounded-2xl p-5"
              style={{ background: "#131313", border: "1px solid rgba(255,255,255,0.04)" }}>
              <div className="flex items-center gap-2 mb-2">
                <span className="text-[10px] font-bold px-2 py-0.5 rounded uppercase"
                  style={{ background: "rgba(199,255,240,0.1)", color: "#c7fff0" }}>
                  New Matching
                </span>
              </div>
              <h4 className="font-headline text-base font-bold mb-1">Creative Lead, AI Infrastructure</h4>
              <p className="text-sm mb-3" style={{ color: "#adaaaa" }}>Define visual identity for next-gen GPU interfaces.</p>
              <div className="flex items-center justify-between">
                <span className="text-sm font-bold" style={{ color: "#c7fff0" }}>$180k – $240k</span>
                <span className="text-xs" style={{ color: "#adaaaa" }}>San Francisco</span>
              </div>
            </div>
          </div>
        </motion.div>

        {/* ── Upgrade CTA ──────────────────────────────────── */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.17 }}
          className="rounded-3xl p-6 relative overflow-hidden cursor-pointer"
          style={{ background: "linear-gradient(135deg, #b99fff, #9c8fff)" }}
          onClick={() => router.push("/candidate/swipe")}
        >
          <div className="relative z-10">
            <h3 className="font-headline font-bold text-xl mb-1" style={{ color: "#38008d" }}>Power Up with Pro</h3>
            <p className="text-sm mb-5" style={{ color: "rgba(56,0,141,0.7)" }}>
              Get early access to projects and detailed skill gap analysis.
            </p>
            <button className="bg-white px-4 py-2 rounded-lg text-xs font-black" style={{ color: "#b99fff" }}>
              UPGRADE NOW
            </button>
          </div>
        </motion.div>

      </main>
    </div>
  );
}
