"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { useAuth } from "@/hooks/useAuth";
import {
  collection,
  query,
  where,
  getDocs,
  doc,
  getDoc,
  setDoc,
  serverTimestamp,
} from "firebase/firestore";
import { db } from "@/lib/firebase/client";
import type { Job, Candidate } from "@/types";
import { SwipeCard } from "@/components/swipe-card";

export default function SwipeFeed() {
  const { user } = useAuth();
  const router = useRouter();
  const [candidate, setCandidate] = useState<Candidate | null>(null);
  const [jobs, setJobs] = useState<Job[]>([]);
  const [loading, setLoading] = useState(true);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [swipedCount, setSwipedCount] = useState(0);

  useEffect(() => {
    if (!user) return;

    async function load() {
      try {
        // Fetch candidate profile
        const candidateSnap = await getDoc(doc(db, "candidates", user!.uid));
        if (!candidateSnap.exists()) {
          router.replace("/candidate/onboarding");
          return;
        }
        const cand = candidateSnap.data() as Candidate;
        setCandidate(cand);

        // Fetch active jobs
        const jobsSnap = await getDocs(
          query(collection(db, "jobs"), where("status", "==", "active"))
        );
        const allJobs = jobsSnap.docs.map((d) => ({ id: d.id, ...d.data() } as Job));

        // Filter out already-swiped jobs
        const swipesSnap = await getDocs(
          query(collection(db, "swipes"), where("candidateId", "==", user!.uid))
        );
        const swipedJobIds = new Set(swipesSnap.docs.map((d) => d.data().jobId));
        const unseenJobs = allJobs.filter((j) => !swipedJobIds.has(j.id));

        setJobs(unseenJobs);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    }

    load();
  }, [user, router]);

  const handleSwipe = async (direction: "left" | "right") => {
    if (!user || !jobs[currentIndex]) return;
    const job = jobs[currentIndex];

    // Record swipe
    try {
      await setDoc(doc(db, "swipes", `${user.uid}_${job.id}`), {
        candidateId: user.uid,
        jobId: job.id,
        direction,
        createdAt: serverTimestamp(),
      });

      // If interested, check for a match
      if (direction === "right") {
        await fetch("/api/matches", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ candidateId: user.uid, jobId: job.id }),
        });
      }
    } catch (err) {
      console.error("Swipe record failed:", err);
    }

    setSwipedCount((c) => c + 1);
    setCurrentIndex((i) => i + 1);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-mesh flex items-center justify-center">
        <div className="w-8 h-8 rounded-full animate-spin"
          style={{ border: "2px solid rgba(99,102,241,0.2)", borderTopColor: "#6366F1" }} />
      </div>
    );
  }

  const remaining = jobs.slice(currentIndex);

  return (
    <div className="min-h-screen bg-mesh flex flex-col" style={{ paddingBottom: "env(safe-area-inset-bottom)" }}>
      {/* Fixed ambient glow */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden">
        <div className="absolute top-[-20%] right-[-10%] w-[500px] h-[500px] rounded-full"
          style={{ background: "radial-gradient(circle, rgba(99,102,241,0.06) 0%, transparent 70%)" }} />
      </div>

      {/* Header */}
      <div className="flex items-center justify-between px-5 pt-safe pt-5 pb-3">
        <div>
          <h1 className="text-xl font-bold" style={{ fontFamily: "Syne, sans-serif" }}>
            Your Feed
          </h1>
          {candidate && (
            <p className="text-xs" style={{ color: "var(--text-muted)" }}>
              {remaining.length} jobs waiting
            </p>
          )}
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => router.push("/candidate/matches")}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium transition-all hover:opacity-80"
            style={{ background: "rgba(99,102,241,0.12)", color: "#818CF8", border: "1px solid rgba(99,102,241,0.2)" }}
          >
            <svg width="10" height="10" viewBox="0 0 10 10" fill="none">
              <path d="M5 1C3 1 1 2.5 1 5s2 4 4 4 4-2 4-4-2-4-4-4z" stroke="#818CF8" strokeWidth="1.2"/>
              <path d="M3 5l1.5 1.5L7 3.5" stroke="#818CF8" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
            Matches
          </button>
          <button
            onClick={() => router.push("/candidate/onboarding")}
            className="w-8 h-8 rounded-full flex items-center justify-center transition-all hover:bg-white/5"
            style={{ border: "1px solid rgba(255,255,255,0.08)" }}
          >
            <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
              <circle cx="7" cy="5" r="2.5" stroke="rgba(255,255,255,0.4)" strokeWidth="1.2"/>
              <path d="M1.5 12c0-2.5 2.5-4 5.5-4s5.5 1.5 5.5 4" stroke="rgba(255,255,255,0.4)" strokeWidth="1.2" strokeLinecap="round"/>
            </svg>
          </button>
        </div>
      </div>

      {/* Card stack */}
      <div className="flex-1 flex items-center justify-center px-4">
        <div className="relative w-full max-w-[380px]" style={{ height: "560px" }}>
          <AnimatePresence>
            {remaining.length === 0 ? (
              <EmptyState key="empty" swipedCount={swipedCount} />
            ) : (
              remaining.slice(0, 3).map((job, i) => (
                <motion.div
                  key={job.id}
                  className="absolute w-full"
                  initial={{ scale: 1 - i * 0.04, y: i * 10 }}
                  animate={{ scale: 1 - i * 0.04, y: i * 10 }}
                  transition={{ type: "spring", stiffness: 200, damping: 20 }}
                  style={{ zIndex: 10 - i }}
                >
                  {candidate && (
                    <SwipeCard
                      job={job}
                      candidate={candidate}
                      onSwipe={handleSwipe}
                      isTop={i === 0}
                    />
                  )}
                </motion.div>
              ))
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* Swipe hint */}
      {remaining.length > 0 && swipedCount === 0 && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 1 }}
          className="pb-8 text-center"
        >
          <p className="text-xs" style={{ color: "var(--text-muted)" }}>
            ← swipe to pass · swipe to interest →
          </p>
        </motion.div>
      )}
    </div>
  );
}

function EmptyState({ swipedCount }: { swipedCount: number }) {
  const router = useRouter();
  return (
    <motion.div
      key="empty"
      initial={{ opacity: 0, scale: 0.9 }}
      animate={{ opacity: 1, scale: 1 }}
      className="absolute inset-0 flex flex-col items-center justify-center text-center px-6"
    >
      <div className="w-16 h-16 rounded-2xl mb-5 flex items-center justify-center mx-auto"
        style={{ background: "rgba(99,102,241,0.1)", border: "1px solid rgba(99,102,241,0.2)" }}>
        <span className="text-2xl">✦</span>
      </div>
      <h2 className="text-xl font-bold mb-2" style={{ fontFamily: "Syne, sans-serif" }}>
        {swipedCount > 0 ? "You're all caught up" : "No jobs yet"}
      </h2>
      <p className="text-sm mb-6" style={{ color: "var(--text-muted)" }}>
        {swipedCount > 0
          ? `You reviewed ${swipedCount} job${swipedCount > 1 ? "s" : ""} — check back soon for new ones.`
          : "No active jobs match your profile yet. Check back soon."}
      </p>
      <button
        onClick={() => router.push("/candidate/onboarding")}
        className="px-5 py-2.5 rounded-xl text-sm font-medium transition-all hover:opacity-80"
        style={{ background: "rgba(99,102,241,0.15)", color: "#818CF8", border: "1px solid rgba(99,102,241,0.25)" }}
      >
        Update your profile
      </button>
    </motion.div>
  );
}
