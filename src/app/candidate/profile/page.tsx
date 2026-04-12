"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { useAuth } from "@/hooks/useAuth";
import { doc, getDoc } from "firebase/firestore";
import { db } from "@/lib/firebase/client";
import type { Candidate } from "@/types";

function getTopPercent(score: number): string {
  if (score >= 90) return "Top 2% of candidates globally";
  if (score >= 80) return "Top 10% of candidates globally";
  if (score >= 70) return "Top 25% of candidates globally";
  return "Top 50% of candidates globally";
}

const SKILL_LEVELS = ["BEGINNER", "INTERMEDIATE", "ADVANCED", "EXPERT"];
function getSkillLevel(i: number): string {
  return SKILL_LEVELS[Math.min(i, SKILL_LEVELS.length - 1)];
}
function getSkillBar(i: number): number {
  return [0.35, 0.6, 0.82, 1][Math.min(i, 3)];
}

export default function CandidateProfile() {
  const { user, logout } = useAuth();
  const router = useRouter();
  const [candidate, setCandidate] = useState<Candidate | null>(null);
  const [loading, setLoading] = useState(true);
  const [signingOut, setSigningOut] = useState(false);

  useEffect(() => {
    if (!user) return;
    getDoc(doc(db, "candidates", user.uid))
      .then((snap) => {
        if (snap.exists()) setCandidate(snap.data() as Candidate);
      })
      .finally(() => setLoading(false));
  }, [user]);

  const handleSignOut = async () => {
    setSigningOut(true);
    await logout();
    router.replace("/login");
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center" style={{ background: "#0e0e0e" }}>
        <div className="w-8 h-8 rounded-full animate-spin"
          style={{ border: "2px solid rgba(185,159,255,0.15)", borderTopColor: "#b99fff" }} />
      </div>
    );
  }

  const displayName = candidate?.name ?? user?.displayName ?? user?.email?.split("@")[0] ?? "You";
  const score = candidate?.human_edge_score ?? 0;
  const scoreLabel = score >= 90 ? "EXCEPTIONAL" : score >= 80 ? "STRONG" : score >= 70 ? "SOLID" : "DEVELOPING";

  return (
    <div className="min-h-screen font-body relative" style={{ background: "#0e0e0e" }}>
      {/* Ambient glow */}
      <div className="fixed inset-0 pointer-events-none -z-10 overflow-hidden">
        <div className="absolute -top-[20%] left-[10%] w-[60%] h-[60%] rounded-full"
          style={{ background: "radial-gradient(circle, rgba(185,159,255,0.05) 0%, transparent 70%)" }} />
      </div>

      <main className="pt-6 pb-32 px-5 max-w-lg mx-auto">

        {!candidate ? (
          <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}
            className="rounded-3xl p-10 text-center mt-8"
            style={{ background: "#1a1a1a", border: "1px solid rgba(255,255,255,0.04)" }}>
            <div className="w-14 h-14 rounded-2xl mx-auto mb-4 flex items-center justify-center text-2xl"
              style={{ background: "rgba(185,159,255,0.08)", border: "1px solid rgba(185,159,255,0.12)" }}>
              ✦
            </div>
            <h3 className="font-headline font-bold text-xl mb-2">No profile yet</h3>
            <p className="text-sm mb-6" style={{ color: "#adaaaa" }}>Upload your CV to create your profile.</p>
            <button onClick={() => router.push("/candidate/onboarding")}
              className="px-6 py-3 rounded-2xl text-sm font-semibold"
              style={{ background: "linear-gradient(135deg, #b99fff, #ad8eff)", color: "#38008d" }}>
              Set up profile
            </button>
          </motion.div>
        ) : (
          <>
            {/* ── Profile header ───────────────────────────────── */}
            <motion.section
              initial={{ opacity: 0, y: -12 }}
              animate={{ opacity: 1, y: 0 }}
              className="flex flex-col items-center text-center mt-4 mb-8"
            >
              <div className="relative mb-5">
                <div className="w-28 h-28 rounded-full flex items-center justify-center text-3xl font-bold font-headline"
                  style={{
                    background: "linear-gradient(135deg, #262626, #1a1a1a)",
                    border: "3px solid rgba(185,159,255,0.2)",
                    boxShadow: "0 0 40px rgba(185,159,255,0.1)",
                  }}>
                  {displayName[0]?.toUpperCase()}
                </div>
                <div className="absolute -bottom-1 left-1/2 -translate-x-1/2 px-3 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider"
                  style={{ background: "rgba(199,255,240,0.15)", color: "#c7fff0", border: "1px solid rgba(199,255,240,0.2)", whiteSpace: "nowrap" }}>
                  ✓ Verified
                </div>
              </div>

              <h1 className="font-headline text-2xl font-bold mb-0.5">{displayName}</h1>
              {candidate.professional_title && (
                <p className="text-sm font-semibold mb-1" style={{ color: "#b99fff" }}>
                  {candidate.professional_title}
                </p>
              )}
              {candidate.location && (
                <p className="text-sm" style={{ color: "#adaaaa" }}>📍 {candidate.location}</p>
              )}

              <div className="flex gap-3 mt-5">
                <button onClick={() => router.push("/candidate/profile/edit")}
                  className="px-5 py-2.5 rounded-full text-sm font-semibold"
                  style={{ background: "linear-gradient(135deg, #b99fff, #ad8eff)", color: "#38008d" }}>
                  Edit Profile
                </button>
                <button className="px-5 py-2.5 rounded-full text-sm font-semibold transition-all"
                  style={{ border: "1px solid rgba(255,255,255,0.08)", color: "#adaaaa" }}>
                  Share Resume
                </button>
              </div>
            </motion.section>

            {/* ── Human Edge Score ─────────────────────────────── */}
            <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.07 }}
              className="rounded-3xl p-6 mb-5 flex flex-col items-center"
              style={{ background: "#1a1a1a", border: "1px solid rgba(255,255,255,0.04)" }}>
              <p className="text-[10px] uppercase tracking-[0.2em] mb-5" style={{ color: "#adaaaa" }}>
                Human Edge Score
              </p>
              <div className="relative w-36 h-36 flex items-center justify-center mb-4">
                <div className="absolute inset-0 rounded-full"
                  style={{
                    background: `conic-gradient(from -90deg, #c7fff0 0%, #c7fff0 ${score}%, #262626 ${score}%, #262626 100%)`,
                  }} />
                <div className="absolute inset-2.5 rounded-full flex flex-col items-center justify-center"
                  style={{ background: "#1a1a1a" }}>
                  <span className="font-headline text-4xl font-black" style={{ color: "#c7fff0" }}>{score}</span>
                  <span className="text-[9px] uppercase tracking-widest font-bold" style={{ color: "#adaaaa" }}>{scoreLabel}</span>
                </div>
              </div>
              <p className="text-sm font-semibold mb-1">Proven Human Value</p>
              <p className="text-xs text-center" style={{ color: "#adaaaa" }}>
                {getTopPercent(score)} for problem-solving &amp; intuition.
              </p>
            </motion.div>

            {/* ── Impact History ───────────────────────────────── */}
            {candidate.experience_summary && (
              <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}
                className="rounded-3xl p-6 mb-5"
                style={{ background: "#1a1a1a", border: "1px solid rgba(255,255,255,0.04)" }}>
                <h2 className="font-headline text-lg font-bold mb-4">Impact History</h2>
                <p className="text-sm leading-relaxed" style={{ color: "#adaaaa" }}>
                  {candidate.experience_summary}
                </p>
              </motion.div>
            )}

            {/* ── Verified Skills ──────────────────────────────── */}
            {candidate.skills.length > 0 && (
              <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.13 }}
                className="rounded-3xl p-6 mb-5"
                style={{ background: "#1a1a1a", border: "1px solid rgba(255,255,255,0.04)" }}>
                <div className="flex items-center justify-between mb-5">
                  <h2 className="font-headline text-lg font-bold">Verified Skills</h2>
                  <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
                    <path d="M9 1l2.4 5.5H17l-4.6 3.6 1.8 5.5L9 12.5l-5.2 3.1 1.8-5.5L1 6.5h5.6L9 1z"
                      fill="rgba(185,159,255,0.5)" />
                  </svg>
                </div>
                <div className="space-y-4">
                  {candidate.skills.slice(0, 4).map((skill, i) => (
                    <div key={skill}>
                      <p className="text-[10px] uppercase tracking-widest font-bold mb-0.5" style={{ color: "#adaaaa" }}>
                        {getSkillLevel(candidate.skills.length - 1 - i)}
                      </p>
                      <p className="font-semibold text-sm mb-2">{skill}</p>
                      <div className="h-1.5 rounded-full overflow-hidden" style={{ background: "#262626" }}>
                        <motion.div
                          className="h-full rounded-full"
                          style={{ background: "linear-gradient(90deg, #b99fff, #c7fff0)" }}
                          initial={{ width: 0 }}
                          animate={{ width: `${getSkillBar(candidate.skills.length - 1 - i) * 100}%` }}
                          transition={{ duration: 0.8, ease: "easeOut", delay: 0.2 + i * 0.07 }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
                <p className="text-[10px] mt-5" style={{ color: "#adaaaa" }}>
                  Skills extracted and validated via Hyers.ai Challenge Engine
                </p>
              </motion.div>
            )}

            {/* ── Sign out ─────────────────────────────────────── */}
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.2 }}>
              <button onClick={handleSignOut} disabled={signingOut}
                className="w-full py-3.5 rounded-2xl text-sm font-semibold disabled:opacity-50"
                style={{ color: "#ff6e84", border: "1px solid rgba(255,110,132,0.15)", background: "rgba(255,110,132,0.05)" }}>
                {signingOut ? "Signing out…" : "Sign out"}
              </button>
            </motion.div>
          </>
        )}
      </main>
    </div>
  );
}
