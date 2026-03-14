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

const STATUS_CONFIG: Record<Match["status"], { label: string; color: string; action: string }> = {
  pending_challenge: { label: "Challenge pending", color: "#F59E0B", action: "Take challenge →" },
  challenge_submitted: { label: "Awaiting review", color: "#818CF8", action: "" },
  chat_open: { label: "Chat open", color: "#10B981", action: "Open chat →" },
};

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

  if (loading) {
    return (
      <div className="min-h-screen bg-mesh flex items-center justify-center">
        <div className="w-8 h-8 rounded-full animate-spin"
          style={{ border: "2px solid rgba(99,102,241,0.2)", borderTopColor: "#6366F1" }} />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-mesh px-4 py-8">
      <div className="fixed inset-0 pointer-events-none overflow-hidden">
        <div className="absolute top-[-20%] left-[-10%] w-[500px] h-[500px] rounded-full"
          style={{ background: "radial-gradient(circle, rgba(99,102,241,0.06) 0%, transparent 70%)" }} />
      </div>

      <div className="w-full max-w-[500px] mx-auto">
        <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} className="flex items-center gap-3 mb-8">
          <button
            onClick={() => router.push("/candidate/swipe")}
            className="w-9 h-9 rounded-xl flex items-center justify-center hover:bg-white/5 transition-all"
            style={{ border: "1px solid rgba(255,255,255,0.08)" }}
          >
            <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
              <path d="M8.5 2L4 7l4.5 5" stroke="rgba(255,255,255,0.4)" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
          </button>
          <div>
            <h1 className="text-xl font-bold" style={{ fontFamily: "Syne, sans-serif" }}>Your Matches</h1>
            <p className="text-xs" style={{ color: "var(--text-muted)" }}>{rows.length} active match{rows.length !== 1 ? "es" : ""}</p>
          </div>
        </motion.div>

        {rows.length === 0 ? (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="glass rounded-2xl p-10 text-center">
            <div className="w-14 h-14 rounded-2xl mx-auto mb-4 flex items-center justify-center"
              style={{ background: "rgba(99,102,241,0.08)", border: "1px solid rgba(99,102,241,0.15)" }}>
              <span className="text-2xl">✦</span>
            </div>
            <h3 className="font-bold mb-2" style={{ fontFamily: "Syne, sans-serif" }}>No matches yet</h3>
            <p className="text-sm mb-5" style={{ color: "var(--text-muted)" }}>
              When a recruiter approves you, you'll see a challenge here.
            </p>
            <button
              onClick={() => router.push("/candidate/swipe")}
              className="px-5 py-2.5 rounded-xl text-sm font-medium hover:opacity-80 transition-all"
              style={{ background: "rgba(99,102,241,0.15)", color: "#818CF8", border: "1px solid rgba(99,102,241,0.25)" }}
            >
              Back to jobs
            </button>
          </motion.div>
        ) : (
          <div className="space-y-3">
            {rows.map((row, i) => {
              const cfg = STATUS_CONFIG[row.match.status];
              const isClickable = row.match.status === "pending_challenge" || row.match.status === "chat_open";
              return (
                <motion.div
                  key={row.match.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.06 }}
                  className={`glass rounded-2xl p-5 ${isClickable ? "cursor-pointer hover:bg-white/5 transition-colors" : ""}`}
                  onClick={() => isClickable && handleRowClick(row)}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <span className="text-xs px-2 py-0.5 rounded-full"
                          style={{ background: `${cfg.color}18`, color: cfg.color, border: `1px solid ${cfg.color}33` }}>
                          {cfg.label}
                        </span>
                      </div>
                      <h3 className="font-bold text-sm" style={{ fontFamily: "Syne, sans-serif" }}>
                        {row.job?.title ?? "Unknown Role"}
                      </h3>
                      <p className="text-xs" style={{ color: "var(--text-muted)" }}>
                        {row.job?.companyName ?? ""} · Score {row.match.matchScore}
                      </p>
                    </div>
                    {isClickable && (
                      <div className="flex-shrink-0 text-xs font-medium" style={{ color: cfg.color }}>
                        {cfg.action}
                      </div>
                    )}
                  </div>
                </motion.div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
