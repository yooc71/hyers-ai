"use client";

import { useState, useEffect, useRef } from "react";
import { useRouter, useParams } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { useAuth } from "@/hooks/useAuth";
import { doc, getDoc, updateDoc, serverTimestamp } from "firebase/firestore";
import { db } from "@/lib/firebase/client";
import type { Challenge } from "@/types";

const TIMER_SECONDS = 4 * 60; // 4 minutes

export default function ChallengePage() {
  const { user } = useAuth();
  const router = useRouter();
  const params = useParams();
  const challengeId = params.id as string;

  const [challenge, setChallenge] = useState<Challenge | null>(null);
  const [loading, setLoading] = useState(true);
  const [response, setResponse] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [timeLeft, setTimeLeft] = useState(TIMER_SECONDS);
  const [started, setStarted] = useState(false);
  const intervalRef = useRef<NodeJS.Timeout | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (!user) return;
    getDoc(doc(db, "challenges", challengeId)).then((snap) => {
      if (!snap.exists()) { router.replace("/candidate/matches"); return; }
      const raw = snap.data()!;
      const data: Challenge = { ...raw, id: snap.id } as Challenge;
      if (data.status === "submitted" || data.status === "scored") {
        setSubmitted(true);
        setResponse(data.response ?? "");
      }
      setChallenge(data);
      setLoading(false);
    }).catch(() => setLoading(false));
  }, [user, challengeId, router]);

  useEffect(() => {
    if (!started || submitted) return;
    intervalRef.current = setInterval(() => {
      setTimeLeft((t) => {
        if (t <= 1) {
          clearInterval(intervalRef.current!);
          return 0;
        }
        return t - 1;
      });
    }, 1000);
    return () => clearInterval(intervalRef.current!);
  }, [started, submitted]);

  const formatTime = (s: number) => {
    const m = Math.floor(s / 60);
    const sec = s % 60;
    return `${m}:${sec.toString().padStart(2, "0")}`;
  };

  const handleStart = () => {
    setStarted(true);
    setTimeout(() => textareaRef.current?.focus(), 100);
  };

  const handleSubmit = async () => {
    if (!user || !challenge || !response.trim()) return;
    setSubmitting(true);
    try {
      clearInterval(intervalRef.current!);
      await updateDoc(doc(db, "challenges", challengeId), {
        response: response.trim(),
        status: "submitted",
        submittedAt: serverTimestamp(),
      });
      // Auto-open chat after challenge submission
      await updateDoc(doc(db, "matches", challenge.matchId), {
        status: "chat_open",
      });
      setSubmitted(true);
    } catch (err) {
      console.error(err);
    } finally {
      setSubmitting(false);
    }
  };

  const urgency = timeLeft < 60 ? "critical" : timeLeft < 120 ? "warning" : "normal";
  const timerColor = urgency === "critical" ? "#F43F5E" : urgency === "warning" ? "#F59E0B" : "#818CF8";

  if (loading) {
    return (
      <div className="min-h-screen bg-mesh flex items-center justify-center">
        <div className="w-8 h-8 rounded-full animate-spin"
          style={{ border: "2px solid rgba(99,102,241,0.2)", borderTopColor: "#6366F1" }} />
      </div>
    );
  }

  if (!challenge) return null;

  return (
    <div className="min-h-screen bg-mesh flex flex-col">
      <div className="fixed inset-0 pointer-events-none overflow-hidden">
        <div className="absolute bottom-0 left-1/2 -translate-x-1/2 w-[600px] h-[400px] rounded-full"
          style={{ background: "radial-gradient(circle, rgba(99,102,241,0.07) 0%, transparent 70%)" }} />
      </div>

      {/* Top bar */}
      <div className="flex items-center justify-between px-4 py-4">
        <button
          onClick={() => router.push("/candidate/matches")}
          className="w-9 h-9 rounded-xl flex items-center justify-center hover:bg-white/5 transition-all"
          style={{ border: "1px solid rgba(255,255,255,0.08)" }}
        >
          <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
            <path d="M8.5 2L4 7l4.5 5" stroke="rgba(255,255,255,0.4)" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
          </svg>
        </button>

        {started && !submitted && (
          <motion.div
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            className="flex items-center gap-2 px-3 py-1.5 rounded-full"
            style={{ background: `${timerColor}15`, border: `1px solid ${timerColor}33` }}
          >
            <div className="w-1.5 h-1.5 rounded-full animate-pulse" style={{ background: timerColor }} />
            <span className="text-sm font-bold tabular-nums" style={{ color: timerColor }}>
              {formatTime(timeLeft)}
            </span>
          </motion.div>
        )}
      </div>

      <div className="flex-1 px-4 pb-8 max-w-[600px] mx-auto w-full">
        <AnimatePresence mode="wait">
          {submitted ? (
            <motion.div
              key="submitted"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="flex flex-col items-center justify-center min-h-[60vh] text-center"
            >
              <motion.div
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ type: "spring", stiffness: 200, delay: 0.2 }}
                className="w-20 h-20 rounded-full mx-auto mb-6 flex items-center justify-center"
                style={{ background: "rgba(16,185,129,0.1)", border: "2px solid rgba(16,185,129,0.3)" }}
              >
                <svg width="32" height="32" viewBox="0 0 32 32" fill="none">
                  <path d="M8 16L13 21L24 11" stroke="#10B981" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"/>
                </svg>
              </motion.div>
              <h2 className="text-2xl font-bold mb-3" style={{ fontFamily: "Syne, sans-serif" }}>
                Challenge submitted!
              </h2>
              <p className="text-sm mb-8 max-w-xs" style={{ color: "var(--text-secondary)" }}>
                Your response is being reviewed. We'll notify you when the recruiter responds.
              </p>
              <button
                onClick={() => router.push("/candidate/matches")}
                className="px-6 py-3 rounded-xl text-sm font-medium hover:opacity-80 transition-all"
                style={{ background: "rgba(16,185,129,0.15)", color: "#10B981", border: "1px solid rgba(16,185,129,0.25)" }}
              >
                Back to matches
              </button>
            </motion.div>
          ) : !started ? (
            <motion.div
              key="intro"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="py-8"
            >
              {/* Match unlock header */}
              <div className="text-center mb-8">
                <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-medium mb-4"
                  style={{ background: "rgba(99,102,241,0.1)", border: "1px solid rgba(99,102,241,0.2)", color: "#818CF8" }}>
                  ✦ You unlocked a chance to prove your fit
                </div>
                <h1 className="text-2xl font-bold mb-3" style={{ fontFamily: "Syne, sans-serif" }}>
                  Skills Challenge
                </h1>
                <p className="text-sm" style={{ color: "var(--text-secondary)" }}>
                  A recruiter approved your profile. Answer this challenge to open the conversation.
                </p>
              </div>

              {/* Challenge card */}
              <div className="glass rounded-2xl p-5 mb-5 space-y-4">
                <div>
                  <div className="text-xs font-medium mb-2" style={{ color: "var(--text-muted)" }}>The scenario</div>
                  <p className="text-sm leading-relaxed" style={{ color: "var(--text-primary)" }}>
                    {challenge.question}
                  </p>
                </div>
                <div style={{ height: "1px", background: "rgba(255,255,255,0.06)" }} />
                <div>
                  <div className="text-xs font-medium mb-2" style={{ color: "var(--text-muted)" }}>Guidelines</div>
                  <p className="text-sm" style={{ color: "var(--text-secondary)" }}>
                    {challenge.constraints}
                  </p>
                </div>
              </div>

              {/* Timer warning */}
              <div className="glass rounded-xl p-3 mb-6 flex items-center gap-3">
                <div className="w-8 h-8 rounded-lg flex items-center justify-center"
                  style={{ background: "rgba(245,158,11,0.12)", border: "1px solid rgba(245,158,11,0.2)" }}>
                  <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
                    <circle cx="7" cy="7" r="5.5" stroke="#F59E0B" strokeWidth="1.3"/>
                    <path d="M7 4.5V7l1.5 1.5" stroke="#F59E0B" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round"/>
                  </svg>
                </div>
                <p className="text-xs" style={{ color: "var(--text-secondary)" }}>
                  You have <span className="font-semibold" style={{ color: "#F59E0B" }}>4 minutes</span> once you start. The timer begins when you click below.
                </p>
              </div>

              <button
                onClick={handleStart}
                className="w-full py-4 rounded-xl font-semibold text-white text-sm transition-all hover:opacity-90"
                style={{
                  background: "linear-gradient(135deg, #6366F1, #8B5CF6)",
                  boxShadow: "0 4px 24px rgba(99,102,241,0.35)",
                }}
              >
                Start challenge →
              </button>
            </motion.div>
          ) : (
            <motion.div
              key="writing"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="py-4 space-y-4"
            >
              <div className="glass rounded-2xl p-4">
                <p className="text-sm leading-relaxed" style={{ color: "var(--text-secondary)" }}>
                  {challenge.question}
                </p>
              </div>

              <textarea
                ref={textareaRef}
                value={response}
                onChange={(e) => setResponse(e.target.value)}
                placeholder="Write your response here…"
                className="input-hyers w-full rounded-2xl p-4 text-sm resize-none"
                style={{ minHeight: "240px", lineHeight: "1.6" }}
              />

              <div className="flex items-center justify-between">
                <span className="text-xs" style={{ color: "var(--text-muted)" }}>
                  {response.trim().split(/\s+/).filter(Boolean).length} words
                </span>
                <button
                  onClick={handleSubmit}
                  disabled={submitting || response.trim().length < 50}
                  className="px-6 py-3 rounded-xl text-sm font-semibold text-white transition-all disabled:opacity-40 hover:opacity-90"
                  style={{
                    background: "linear-gradient(135deg, #6366F1, #8B5CF6)",
                    boxShadow: response.trim().length >= 50 ? "0 4px 20px rgba(99,102,241,0.3)" : "none",
                  }}
                >
                  {submitting ? "Submitting…" : "Submit →"}
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
