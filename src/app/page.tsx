"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { useAuth } from "@/hooks/useAuth";
import { doc, getDoc } from "firebase/firestore";
import { db } from "@/lib/firebase/client";

// ─── Demo data ────────────────────────────────────────────────────────────────

const DEMO_CANDIDATES = [
  {
    id: "1",
    initials: "AS",
    score: 91,
    bucket: "bestNow" as const,
    skills: ["Figma", "UX Research", "Design Systems", "Prototyping"],
    summary: "5 years designing B2B SaaS products. Led redesigns that increased activation by 34%.",
    humanEdge: 81,
    risk: "low" as const,
  },
  {
    id: "2",
    initials: "MT",
    score: 74,
    bucket: "highPotential" as const,
    skills: ["TypeScript", "React", "System Design", "Team Leadership"],
    summary: "Engineering manager with 8 years full-stack and 3 years leading distributed teams.",
    humanEdge: 74,
    risk: "low" as const,
  },
  {
    id: "3",
    initials: "PK",
    score: 58,
    bucket: "emerging" as const,
    skills: ["Product Strategy", "Agile", "Data Analysis", "SQL"],
    summary: "PM with fintech background. Owned the lending product at a digital bank serving 2M users.",
    humanEdge: 78,
    risk: "medium" as const,
  },
];

const BUCKET_CFG = {
  bestNow:       { label: "Best Now",       color: "#10B981", bg: "rgba(16,185,129,0.1)"  },
  highPotential: { label: "High Potential", color: "#F59E0B", bg: "rgba(245,158,11,0.1)"  },
  emerging:      { label: "Emerging",       color: "#818CF8", bg: "rgba(99,102,241,0.1)"  },
};

// ─── Demo Dashboard component ─────────────────────────────────────────────────

function DemoDashboard() {
  const [decisions, setDecisions] = useState<Record<string, "approved" | "passed">>({});
  const [expanded, setExpanded] = useState<string | null>("1");

  const decide = (id: string, d: "approved" | "passed") =>
    setDecisions((prev) => ({ ...prev, [id]: d }));

  return (
    <div className="rounded-2xl overflow-hidden"
      style={{ border: "1px solid rgba(255,255,255,0.08)", background: "#0C0C18" }}>

      {/* Window chrome */}
      <div className="flex items-center gap-2 px-4 py-3"
        style={{ borderBottom: "1px solid rgba(255,255,255,0.06)", background: "rgba(255,255,255,0.02)" }}>
        <div className="flex gap-1.5">
          <div className="w-2.5 h-2.5 rounded-full" style={{ background: "rgba(255,255,255,0.12)" }} />
          <div className="w-2.5 h-2.5 rounded-full" style={{ background: "rgba(255,255,255,0.12)" }} />
          <div className="w-2.5 h-2.5 rounded-full" style={{ background: "rgba(255,255,255,0.12)" }} />
        </div>
        <div className="flex-1 mx-3">
          <div className="h-5 rounded-md flex items-center px-3 text-xs"
            style={{ background: "rgba(255,255,255,0.04)", color: "rgba(244,244,255,0.25)" }}>
            hyers.ai/hr/jobs/senior-product-designer
          </div>
        </div>
        <span className="text-xs px-2 py-0.5 rounded-full font-medium"
          style={{ background: "rgba(245,158,11,0.12)", color: "#F59E0B", border: "1px solid rgba(245,158,11,0.2)" }}>
          Demo
        </span>
      </div>

      {/* Dashboard header */}
      <div className="px-5 py-4" style={{ borderBottom: "1px solid rgba(255,255,255,0.05)" }}>
        <div className="flex items-start justify-between">
          <div>
            <p className="text-xs mb-1" style={{ color: "rgba(244,244,255,0.35)" }}>NexaTech · Active</p>
            <h3 className="font-bold text-base" style={{ fontFamily: "Syne, sans-serif" }}>
              Senior Product Designer
            </h3>
          </div>
          <div className="flex gap-3 text-center">
            {(["bestNow", "highPotential", "emerging"] as const).map((b) => (
              <div key={b}>
                <div className="text-sm font-bold" style={{ color: BUCKET_CFG[b].color }}>
                  {DEMO_CANDIDATES.filter((c) => c.bucket === b).length}
                </div>
                <div className="text-xs" style={{ color: "rgba(244,244,255,0.3)" }}>
                  {BUCKET_CFG[b].label.split(" ")[0]}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Candidate rows */}
      <div className="divide-y" style={{ borderColor: "rgba(255,255,255,0.04)" }}>
        {DEMO_CANDIDATES.map((c) => {
          const cfg = BUCKET_CFG[c.bucket];
          const decision = decisions[c.id];
          const isOpen = expanded === c.id;

          return (
            <div key={c.id}>
              {/* Row header */}
              <button
                onClick={() => setExpanded(isOpen ? null : c.id)}
                className="w-full flex items-center gap-3 px-5 py-3.5 text-left transition-colors hover:bg-white/[0.02]"
              >
                {/* Avatar */}
                <div className="w-9 h-9 rounded-xl flex-shrink-0 flex items-center justify-center text-xs font-bold"
                  style={{ background: "rgba(99,102,241,0.12)", color: "#818CF8", border: "1px solid rgba(99,102,241,0.18)" }}>
                  {c.initials}
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-0.5">
                    <span className="text-sm font-semibold"
                      style={{ color: "rgba(244,244,255,0.9)", filter: "blur(3.5px)", userSelect: "none" }}>
                      Candidate
                    </span>
                    <span className="text-xs px-1.5 py-0.5 rounded font-medium"
                      style={{ background: cfg.bg, color: cfg.color, border: `1px solid ${cfg.color}33` }}>
                      {cfg.label}
                    </span>
                    {decision === "approved" && (
                      <span className="text-xs px-1.5 py-0.5 rounded"
                        style={{ background: "rgba(16,185,129,0.1)", color: "#10B981", border: "1px solid rgba(16,185,129,0.2)" }}>
                        ✓ Approved
                      </span>
                    )}
                    {decision === "passed" && (
                      <span className="text-xs px-1.5 py-0.5 rounded"
                        style={{ background: "rgba(255,255,255,0.04)", color: "rgba(244,244,255,0.3)" }}>
                        Passed
                      </span>
                    )}
                  </div>
                  <p className="text-xs truncate" style={{ color: "rgba(244,244,255,0.35)" }}>
                    {c.skills.slice(0, 3).join(" · ")}
                  </p>
                </div>

                {/* Score */}
                <div className="flex-shrink-0 text-right mr-1">
                  <div className="text-lg font-bold" style={{ fontFamily: "Syne, sans-serif", color: cfg.color }}>
                    {c.score}
                  </div>
                  <div className="text-xs" style={{ color: "rgba(244,244,255,0.25)" }}>fit</div>
                </div>

                {/* Chevron */}
                <svg width="12" height="12" viewBox="0 0 12 12" fill="none" className="flex-shrink-0"
                  style={{ transform: isOpen ? "rotate(180deg)" : "rotate(0deg)", transition: "transform 0.2s", opacity: 0.3 }}>
                  <path d="M2 4l4 4 4-4" stroke="white" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                </svg>
              </button>

              {/* Expanded detail */}
              <AnimatePresence>
                {isOpen && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: "auto", opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{ duration: 0.2 }}
                    style={{ overflow: "hidden" }}
                  >
                    <div className="px-5 pb-4 space-y-3"
                      style={{ borderTop: "1px solid rgba(255,255,255,0.04)" }}>
                      <p className="text-xs pt-3 leading-relaxed" style={{ color: "rgba(244,244,255,0.45)" }}>
                        {c.summary}
                      </p>

                      {/* Skills */}
                      <div className="flex flex-wrap gap-1.5">
                        {c.skills.map((s) => (
                          <span key={s} className="text-xs px-2.5 py-1 rounded-full"
                            style={{ background: "rgba(99,102,241,0.12)", color: "#a5b4fc", border: "1px solid rgba(99,102,241,0.25)" }}>
                            {s}
                          </span>
                        ))}
                      </div>

                      {/* Human Edge bar */}
                      <div className="flex items-center gap-3">
                        <span className="text-xs w-20 flex-shrink-0" style={{ color: "rgba(244,244,255,0.3)" }}>Human Edge</span>
                        <div className="flex-1 h-1.5 rounded-full" style={{ background: "rgba(255,255,255,0.05)" }}>
                          <div className="h-full rounded-full" style={{ width: `${c.humanEdge}%`, background: "linear-gradient(90deg, #F59E0B, #FCD34D)" }} />
                        </div>
                        <span className="text-xs font-bold flex-shrink-0" style={{ color: "#F59E0B" }}>{c.humanEdge}</span>
                        <span className="text-xs px-1.5 py-0.5 rounded flex-shrink-0"
                          style={{
                            color: c.risk === "low" ? "#10B981" : "#F59E0B",
                            background: c.risk === "low" ? "rgba(16,185,129,0.1)" : "rgba(245,158,11,0.1)",
                          }}>
                          {c.risk} risk
                        </span>
                      </div>

                      {/* Actions */}
                      {!decision && (
                        <div className="flex gap-2 pt-1">
                          <button
                            onClick={(e) => { e.stopPropagation(); decide(c.id, "passed"); }}
                            className="flex-1 py-2 rounded-xl text-xs font-medium transition-all hover:opacity-80"
                            style={{ border: "1px solid rgba(244,63,94,0.3)", color: "#F43F5E", background: "rgba(244,63,94,0.06)" }}
                          >
                            Pass
                          </button>
                          <button
                            onClick={(e) => { e.stopPropagation(); decide(c.id, "approved"); }}
                            className="flex-1 py-2 rounded-xl text-xs font-semibold text-white transition-all hover:opacity-80"
                            style={{ background: "linear-gradient(135deg, #6366F1, #8B5CF6)" }}
                          >
                            Approve →
                          </button>
                        </div>
                      )}
                      {decision === "approved" && (
                        <div className="text-center text-xs py-2 rounded-xl"
                          style={{ background: "rgba(16,185,129,0.08)", color: "#10B981", border: "1px solid rgba(16,185,129,0.15)" }}>
                          Challenge sent — candidate notified
                        </div>
                      )}
                      {decision === "passed" && (
                        <div className="text-center text-xs py-2" style={{ color: "rgba(244,244,255,0.25)" }}>
                          Candidate removed from your queue
                        </div>
                      )}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ─── Root Page ────────────────────────────────────────────────────────────────

export default function RootPage() {
  const { user, loading } = useAuth();
  const router = useRouter();
  const [redirecting, setRedirecting] = useState(false);

  useEffect(() => {
    if (loading || !user) return;
    setRedirecting(true);
    getDoc(doc(db, "users", user.uid)).then((snap) => {
      if (!snap.exists()) { router.replace("/signup"); return; }
      const role = snap.data()?.role;
      router.replace(role === "recruiter" ? "/hr/jobs" : "/candidate/swipe");
    }).catch(() => router.replace("/login"));
  }, [user, loading, router]);

  if (loading || redirecting) {
    return (
      <div className="min-h-screen flex items-center justify-center" style={{ background: "#08080E" }}>
        <div className="w-8 h-8 rounded-full animate-spin"
          style={{ border: "2px solid rgba(99,102,241,0.2)", borderTopColor: "#6366F1" }} />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-mesh overflow-x-hidden" style={{ background: "#08080E" }}>

      {/* ── Ambient orbs ── */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden">
        <div className="absolute top-[-15%] left-[-5%] w-[700px] h-[700px] rounded-full"
          style={{ background: "radial-gradient(circle, rgba(99,102,241,0.12) 0%, transparent 65%)" }} />
        <div className="absolute bottom-[-10%] right-[-5%] w-[500px] h-[500px] rounded-full"
          style={{ background: "radial-gradient(circle, rgba(139,92,246,0.1) 0%, transparent 65%)" }} />
      </div>

      {/* ── Nav ── */}
      <nav className="relative z-10 flex items-center justify-between px-6 py-5 max-w-6xl mx-auto">
        <div className="flex items-center">
          <Image src="/logo.png" alt="hyerly.ai" width={100} height={100} className="mix-blend-screen" />
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={() => router.push("/login")}
            className="px-4 py-2 rounded-xl text-sm font-medium transition-all hover:bg-white/5"
            style={{ color: "var(--text-secondary)" }}
          >
            Sign in
          </button>
          <button
            onClick={() => router.push("/signup")}
            className="px-4 py-2 rounded-xl text-sm font-semibold text-white transition-all hover:opacity-90"
            style={{ background: "linear-gradient(135deg, #6366F1, #8B5CF6)", boxShadow: "0 4px 20px rgba(99,102,241,0.3)" }}
          >
            Get started
          </button>
        </div>
      </nav>

      {/* ── Hero ── */}
      <section className="relative z-10 text-center px-6 pt-16 pb-24 max-w-4xl mx-auto">
        <motion.div
          initial={{ opacity: 0, y: -12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full text-xs font-medium mb-8"
          style={{ background: "rgba(99,102,241,0.1)", border: "1px solid rgba(99,102,241,0.25)", color: "#818CF8" }}
        >
          <span className="w-1.5 h-1.5 rounded-full animate-pulse" style={{ background: "#818CF8" }} />
          AI-powered career matching
        </motion.div>

        <motion.h1
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.1 }}
          className="text-5xl md:text-7xl font-extrabold leading-[1.1] tracking-tight mb-6"
          style={{ fontFamily: "Syne, sans-serif" }}
        >
          Your skills are your
          <br />
          <span style={{
            display: "inline-block",
            background: "linear-gradient(135deg, #818CF8, #8B5CF6, #F59E0B)",
            WebkitBackgroundClip: "text",
            WebkitTextFillColor: "transparent",
            backgroundClip: "text",
            paddingBottom: "0.1em",
          }}>
            greatest edge
          </span>
        </motion.h1>

        <motion.p
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.2 }}
          className="text-lg md:text-xl leading-relaxed mb-12 mx-auto max-w-xl"
          style={{ color: "rgba(244,244,255,0.5)", fontFamily: "Manrope, sans-serif" }}
        >
          Match with roles that value what you actually do.
          Prove your skills in minutes, not months.
        </motion.p>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.3 }}
          className="flex flex-col sm:flex-row items-center justify-center gap-3"
        >
          <button
            onClick={() => router.push("/signup")}
            className="w-full sm:w-auto px-8 py-4 rounded-2xl text-base font-semibold text-white transition-all hover:opacity-90 hover:scale-[1.02] active:scale-[0.98]"
            style={{ background: "linear-gradient(135deg, #6366F1, #8B5CF6)", boxShadow: "0 8px 32px rgba(99,102,241,0.35)" }}
          >
            I&apos;m a Candidate →
          </button>
          <button
            onClick={() => router.push("/signup")}
            className="w-full sm:w-auto px-8 py-4 rounded-2xl text-base font-semibold transition-all active:scale-[0.98] hover:bg-white/5"
            style={{ border: "1px solid rgba(255,255,255,0.12)", color: "var(--text-secondary)", background: "rgba(255,255,255,0.04)" }}
          >
            I&apos;m Hiring
          </button>
        </motion.div>
      </section>

      {/* ── Feature cards ── */}
      <section className="relative z-10 px-6 pb-24 max-w-5xl mx-auto">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {[
            {
              icon: <svg width="22" height="22" viewBox="0 0 22 22" fill="none"><path d="M11 2L13.5 8.5H20.5L14.5 12.5L17 19L11 15L5 19L7.5 12.5L1.5 8.5H8.5L11 2Z" stroke="#818CF8" strokeWidth="1.5" strokeLinejoin="round"/></svg>,
              color: "#818CF8", glow: "rgba(99,102,241,0.15)",
              title: "AI-Powered Matching",
              body: "Skills-first matching that goes beyond keyword filters. We understand what you can actually do.",
              delay: 0.1,
            },
            {
              icon: <svg width="22" height="22" viewBox="0 0 22 22" fill="none"><circle cx="11" cy="11" r="8" stroke="#F59E0B" strokeWidth="1.5"/><path d="M7 11l3 3 5-5" stroke="#F59E0B" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/></svg>,
              color: "#F59E0B", glow: "rgba(245,158,11,0.12)",
              title: "Validated Skills",
              body: "Micro-challenges prove real ability in minutes. No whiteboard theatrics. Just signal.",
              delay: 0.2,
            },
            {
              icon: <svg width="22" height="22" viewBox="0 0 22 22" fill="none"><path d="M7 11c0-2.2 1.8-4 4-4s4 1.8 4 4-1.8 4-4 4-4-1.8-4-4z" stroke="#10B981" strokeWidth="1.5"/><path d="M3 5c0-1.1.9-2 2-2h2M15 3h2c1.1 0 2 .9 2 2v2M3 17v2c0 1.1.9 2 2 2h2M17 21h2c1.1 0 2-.9 2-2v-2" stroke="#10B981" strokeWidth="1.5" strokeLinecap="round"/></svg>,
              color: "#10B981", glow: "rgba(16,185,129,0.1)",
              title: "Two-Sided Intent",
              body: "Candidates and companies both choose each other. Every match is mutual — no cold spray-and-pray.",
              delay: 0.3,
            },
          ].map((f) => (
            <motion.div
              key={f.title}
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: f.delay }}
              className="glass rounded-2xl p-6"
              style={{ background: "rgba(255,255,255,0.03)" }}
            >
              <div className="w-11 h-11 rounded-xl flex items-center justify-center mb-4"
                style={{ background: f.glow, border: `1px solid ${f.color}22` }}>
                {f.icon}
              </div>
              <h3 className="font-bold mb-2 text-base" style={{ fontFamily: "Syne, sans-serif" }}>{f.title}</h3>
              <p className="text-sm leading-relaxed" style={{ color: "rgba(244,244,255,0.45)" }}>{f.body}</p>
            </motion.div>
          ))}
        </div>
      </section>

      {/* ── Demo section ── */}
      <section className="relative z-10 px-6 pb-28 max-w-5xl mx-auto">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">

          {/* Left: copy */}
          <motion.div
            initial={{ opacity: 0, x: -24 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.7, delay: 0.1 }}
          >
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-medium mb-6"
              style={{ background: "rgba(16,185,129,0.08)", border: "1px solid rgba(16,185,129,0.2)", color: "#10B981" }}>
              For hiring teams
            </div>
            <h2 className="text-3xl md:text-4xl font-extrabold leading-tight mb-5"
              style={{ fontFamily: "Syne, sans-serif" }}>
              Stop reviewing CVs.
              <br />
              <span style={{ color: "rgba(244,244,255,0.5)" }}>Start reviewing proof.</span>
            </h2>
            <p className="text-base leading-relaxed mb-8"
              style={{ color: "rgba(244,244,255,0.45)", fontFamily: "Manrope, sans-serif" }}>
              Every candidate in your feed has already expressed intent and passed an AI-scored challenge.
              You see ranked, signal-rich profiles — not a pile of PDFs.
            </p>
            <ul className="space-y-3 mb-10">
              {[
                { color: "#818CF8", text: "AI fits candidates to your job's exact skill weights" },
                { color: "#F59E0B", text: "Human Edge Score flags uniquely human strengths" },
                { color: "#10B981", text: "One click to approve, challenge auto-generated instantly" },
              ].map((item) => (
                <li key={item.text} className="flex items-start gap-3">
                  <div className="w-5 h-5 rounded-full flex-shrink-0 mt-0.5 flex items-center justify-center"
                    style={{ background: `${item.color}18`, border: `1px solid ${item.color}33` }}>
                    <div className="w-1.5 h-1.5 rounded-full" style={{ background: item.color }} />
                  </div>
                  <span className="text-sm" style={{ color: "rgba(244,244,255,0.6)" }}>{item.text}</span>
                </li>
              ))}
            </ul>
            <button
              onClick={() => router.push("/signup")}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl text-sm font-semibold text-white transition-all hover:opacity-90"
              style={{ background: "linear-gradient(135deg, #6366F1, #8B5CF6)", boxShadow: "0 6px 24px rgba(99,102,241,0.3)" }}
            >
              Start hiring smarter
              <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
                <path d="M3 7h8M8 4l3 3-3 3" stroke="white" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
              </svg>
            </button>
          </motion.div>

          {/* Right: interactive demo */}
          <motion.div
            initial={{ opacity: 0, x: 24 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.7, delay: 0.2 }}
          >
            <DemoDashboard />
            <p className="text-center text-xs mt-3" style={{ color: "rgba(244,244,255,0.2)" }}>
              Interactive demo · try approving or passing candidates
            </p>
          </motion.div>
        </div>
      </section>

      {/* ── Footer ── */}
      <footer className="relative z-10 border-t px-6 py-8 text-center"
        style={{ borderColor: "rgba(255,255,255,0.06)" }}>
        <div className="flex items-center justify-center mb-3">
          <Image src="/logo.png" alt="hyerly.ai" width={72} height={72} className="mix-blend-screen" />
        </div>
        <p className="text-xs" style={{ color: "rgba(244,244,255,0.2)" }}>
          © 2026 Hyerly.ai — Proof over CV. Signal over noise.
        </p>
      </footer>

    </div>
  );
}
