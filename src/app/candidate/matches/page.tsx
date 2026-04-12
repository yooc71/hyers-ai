"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { useAuth } from "@/hooks/useAuth";
import { collection, query, where, getDocs, doc, getDoc } from "firebase/firestore";
import { db } from "@/lib/firebase/client";
import type { Match, Job } from "@/types";

interface MatchRow {
  match: Match;
  job: Job | null;
}

const COMPANY_INITIALS = (name: string) => name?.[0]?.toUpperCase() ?? "?";

export default function CandidateMatches() {
  const { user } = useAuth();
  const router = useRouter();
  const [rows, setRows] = useState<MatchRow[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    async function load() {
      try {
        const snap = await getDocs(
          query(collection(db, "matches"), where("candidateId", "==", user!.uid))
        );
        const matches = snap.docs.map((d) => ({ id: d.id, ...d.data() } as Match));
        const withJobs = await Promise.all(
          matches.map(async (m) => {
            const jobSnap = await getDoc(doc(db, "jobs", m.jobId));
            return {
              match: m,
              job: jobSnap.exists() ? ({ id: jobSnap.id, ...jobSnap.data() } as Job) : null,
            };
          })
        );
        setRows(withJobs.sort((a, b) => {
          const order: Match["status"][] = ["pending_challenge", "chat_open", "challenge_submitted"];
          return order.indexOf(a.match.status) - order.indexOf(b.match.status);
        }));
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [user]);

  const handleRowClick = (row: MatchRow) => {
    if (row.match.status === "pending_challenge" && row.match.challengeId) {
      router.push(`/candidate/challenge/${row.match.challengeId}`);
    } else if (row.match.status === "chat_open") {
      router.push(`/candidate/chat/${row.match.id}`);
    }
  };

  const pending = rows.filter(r => r.match.status === "pending_challenge" || r.match.status === "challenge_submitted");
  const chatOpen = rows.filter(r => r.match.status === "chat_open");

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center" style={{ background: "#0e0e0e" }}>
        <div className="w-8 h-8 rounded-full animate-spin"
          style={{ border: "2px solid rgba(185,159,255,0.15)", borderTopColor: "#b99fff" }} />
      </div>
    );
  }

  return (
    <div className="min-h-screen font-body relative" style={{ background: "#0e0e0e" }}>
      {/* Ambient glow */}
      <div className="fixed inset-0 pointer-events-none -z-10 overflow-hidden">
        <div className="absolute -top-[20%] left-[10%] w-[60%] h-[60%] rounded-full"
          style={{ background: "radial-gradient(circle, rgba(185,159,255,0.05) 0%, transparent 70%)" }} />
      </div>

      <main className="pt-6 pb-32 px-5 max-w-lg mx-auto">
        {/* Header */}
        <motion.section
          initial={{ opacity: 0, y: -12 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-10"
        >
          <h1 className="font-headline text-4xl font-extrabold tracking-tight mb-2" style={{ color: "#ffffff" }}>
            My Matches
          </h1>
          <p style={{ color: "#adaaaa" }}>
            Curated opportunities aligned with your validated skill profile.
          </p>
        </motion.section>

        {rows.length === 0 ? (
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            className="rounded-3xl p-10 text-center"
            style={{ background: "#1a1a1a", border: "1px solid rgba(255,255,255,0.04)" }}
          >
            <div className="w-14 h-14 rounded-2xl mx-auto mb-4 flex items-center justify-center text-2xl"
              style={{ background: "rgba(185,159,255,0.08)", border: "1px solid rgba(185,159,255,0.12)" }}>
              ✦
            </div>
            <h3 className="font-headline font-bold text-lg mb-2">No matches yet</h3>
            <p className="text-sm mb-6" style={{ color: "#adaaaa" }}>
              When a recruiter approves you, you&apos;ll see a challenge here.
            </p>
            <button
              onClick={() => router.push("/candidate/swipe")}
              className="px-6 py-3 rounded-2xl text-sm font-semibold transition-all"
              style={{ background: "linear-gradient(135deg, #b99fff, #ad8eff)", color: "#38008d" }}
            >
              Browse Jobs
            </button>
          </motion.div>
        ) : (
          <>
            {/* ── Pending Challenges ─────────────────────────── */}
            {pending.length > 0 && (
              <section className="mb-10">
                <div className="flex items-center gap-3 mb-6">
                  <span className="text-[10px] font-bold uppercase tracking-[0.2em] px-3 py-1 rounded-full"
                    style={{ background: "rgba(185,159,255,0.1)", color: "#b99fff", border: "1px solid rgba(185,159,255,0.15)" }}>
                    Active Intent
                  </span>
                  <h2 className="font-headline text-xl font-bold">Pending Challenge</h2>
                </div>

                <div className="space-y-4">
                  {pending.map((row, i) => (
                    <motion.div
                      key={row.match.id}
                      initial={{ opacity: 0, y: 12 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: i * 0.07 }}
                      className="rounded-2xl p-6 cursor-pointer transition-colors"
                      style={{ background: "#1a1a1a", border: "1px solid rgba(255,255,255,0.04)" }}
                      onClick={() => handleRowClick(row)}
                    >
                      <div className="flex items-start justify-between mb-8">
                        <div className="flex items-start gap-4">
                          {/* Company logo */}
                          <div className="w-14 h-14 rounded-xl flex-shrink-0 flex items-center justify-center text-white font-bold text-lg font-headline"
                            style={{ background: "linear-gradient(135deg, #b99fff, #9c8fff)", boxShadow: "0 4px 16px rgba(185,159,255,0.2)" }}>
                            {COMPANY_INITIALS(row.job?.companyName ?? "")}
                          </div>
                          <div>
                            <h3 className="font-headline text-lg font-bold leading-tight mb-0.5">
                              {row.job?.title ?? "Unknown Role"}
                            </h3>
                            <p className="text-sm" style={{ color: "#adaaaa" }}>
                              {row.job?.companyName}
                            </p>
                          </div>
                        </div>
                        {/* Match score */}
                        <div className="flex-shrink-0 w-12 h-12 rounded-full flex items-center justify-center"
                          style={{
                            background: `conic-gradient(from -90deg, #c7fff0 0%, #c7fff0 ${row.match.matchScore}%, #262626 ${row.match.matchScore}%, #262626 100%)`,
                          }}>
                          <div className="w-9 h-9 rounded-full flex items-center justify-center"
                            style={{ background: "#1a1a1a" }}>
                            <span className="text-[10px] font-bold" style={{ color: "#c7fff0" }}>
                              {row.match.matchScore}%
                            </span>
                          </div>
                        </div>
                      </div>

                      {/* Skills + CTA */}
                      <div className="flex items-center justify-between">
                        <div className="flex gap-2 flex-wrap">
                          {row.job?.skills?.slice(0, 2).map(s => (
                            <span key={s} className="text-[10px] px-2 py-1 rounded font-bold uppercase tracking-wide"
                              style={{ background: "#262626", color: "#adaaaa" }}>
                              {s}
                            </span>
                          ))}
                        </div>
                        <button
                          className="px-5 py-2.5 rounded-full font-bold text-sm flex items-center gap-1.5 active:scale-95 transition-transform"
                          style={{ background: "linear-gradient(135deg, #b99fff, #ad8eff)", color: "#38008d" }}
                        >
                          Start Challenge
                          <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
                            <path d="M7 2l5 5-5 5M2 7h10" stroke="#38008d" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                          </svg>
                        </button>
                      </div>
                    </motion.div>
                  ))}
                </div>
              </section>
            )}

            {/* ── Chat Open ──────────────────────────────────── */}
            {chatOpen.length > 0 && (
              <section>
                <div className="flex items-center gap-3 mb-6">
                  <span className="text-[10px] font-bold uppercase tracking-[0.2em] px-3 py-1 rounded-full"
                    style={{ background: "rgba(199,255,240,0.1)", color: "#c7fff0", border: "1px solid rgba(199,255,240,0.15)" }}>
                    Validated Match
                  </span>
                  <h2 className="font-headline text-xl font-bold">Chat Open</h2>
                </div>

                <div className="space-y-4">
                  {chatOpen.map((row, i) => (
                    <motion.div
                      key={row.match.id}
                      initial={{ opacity: 0, y: 12 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: i * 0.07 }}
                      className="rounded-2xl p-6 cursor-pointer"
                      style={{ background: "rgba(26,26,26,0.6)", backdropFilter: "blur(12px)", border: "1px solid rgba(255,255,255,0.05)" }}
                      onClick={() => handleRowClick(row)}
                    >
                      <div className="flex items-center gap-5 mb-5">
                        {/* Avatar placeholder */}
                        <div className="relative flex-shrink-0">
                          <div className="w-16 h-16 rounded-full flex items-center justify-center text-xl font-bold font-headline"
                            style={{ background: "linear-gradient(135deg, #262626, #1a1a1a)", border: "2px solid rgba(185,159,255,0.2)" }}>
                            {COMPANY_INITIALS(row.job?.companyName ?? "")}
                          </div>
                          <div className="absolute bottom-0 right-0 w-4 h-4 rounded-full"
                            style={{ background: "#c7fff0", border: "3px solid #0e0e0e" }} />
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 mb-1">
                            <h3 className="font-headline font-bold text-lg leading-tight">
                              {row.job?.title ?? "Unknown Role"}
                            </h3>
                            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full flex-shrink-0"
                              style={{ background: "rgba(199,255,240,0.15)", color: "#c7fff0" }}>
                              {row.match.matchScore}% Match
                            </span>
                          </div>
                          <p className="text-sm" style={{ color: "#adaaaa" }}>
                            {row.job?.companyName}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-3">
                        <button
                          className="flex-1 py-3 rounded-xl font-bold text-sm text-center transition-colors"
                          style={{ border: "1px solid rgba(72,72,71,0.4)", color: "#ffffff" }}
                          onClick={(e) => { e.stopPropagation(); }}
                        >
                          View Profile
                        </button>
                        <button
                          className="flex-1 py-3 rounded-xl font-bold text-sm flex items-center justify-center gap-2 active:scale-95 transition-transform"
                          style={{ background: "#b99fff", color: "#38008d" }}
                        >
                          Message
                          <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
                            <path d="M2 3a1 1 0 011-1h8a1 1 0 011 1v6a1 1 0 01-1 1H5L2 12V3z"
                              fill="#38008d" />
                          </svg>
                        </button>
                      </div>
                    </motion.div>
                  ))}
                </div>
              </section>
            )}
          </>
        )}
      </main>
    </div>
  );
}
