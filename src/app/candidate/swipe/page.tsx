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
        const candidateSnap = await getDoc(doc(db, "candidates", user!.uid));
        if (!candidateSnap.exists()) {
          router.replace("/candidate/onboarding");
          return;
        }
        const cand = candidateSnap.data() as Candidate;
        setCandidate(cand);

        const jobsSnap = await getDocs(
          query(collection(db, "jobs"), where("status", "==", "active"))
        );
        const allJobs = jobsSnap.docs.map((d) => ({ id: d.id, ...d.data() } as Job));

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

    try {
      await setDoc(doc(db, "swipes", `${user.uid}_${job.id}`), {
        candidateId: user.uid,
        jobId: job.id,
        direction,
        createdAt: serverTimestamp(),
      });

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
      <div className="min-h-screen flex items-center justify-center" style={{ background: "#0e0e0e" }}>
        <div className="w-8 h-8 rounded-full animate-spin"
          style={{ border: "2px solid rgba(185,159,255,0.15)", borderTopColor: "#b99fff" }} />
      </div>
    );
  }

  const remaining = jobs.slice(currentIndex);

  return (
    <div className="min-h-screen flex flex-col relative" style={{ background: "#0e0e0e" }}>
      {/* Ambient glow */}
      <div className="fixed inset-0 pointer-events-none -z-10 overflow-hidden">
        <div className="absolute top-[20%] left-[10%] w-[60%] h-[60%] rounded-full"
          style={{ background: "radial-gradient(circle, rgba(185,159,255,0.06) 0%, transparent 70%)" }} />
      </div>

      {/* Header */}
      <div className="px-5 pt-6 pb-3">
        <h1 className="font-headline text-2xl font-extrabold">Discover Roles</h1>
        <p className="text-sm mt-0.5" style={{ color: "#adaaaa" }}>
          {remaining.length} role{remaining.length !== 1 ? "s" : ""} to review
        </p>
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
          transition={{ delay: 1.2 }}
          className="pb-8 text-center"
        >
          <p className="text-xs" style={{ color: "#adaaaa" }}>
            ← pass &nbsp;·&nbsp; like →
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
      <div className="w-16 h-16 rounded-2xl mb-5 flex items-center justify-center mx-auto text-2xl"
        style={{ background: "rgba(185,159,255,0.08)", border: "1px solid rgba(185,159,255,0.15)" }}>
        ✦
      </div>
      <h2 className="font-headline text-xl font-bold mb-2">
        {swipedCount > 0 ? "You&apos;re all caught up" : "No jobs yet"}
      </h2>
      <p className="text-sm mb-6" style={{ color: "#adaaaa" }}>
        {swipedCount > 0
          ? `You reviewed ${swipedCount} job${swipedCount > 1 ? "s" : ""} — check back soon.`
          : "No active jobs match your profile yet. Check back soon."}
      </p>
      <button
        onClick={() => router.push("/candidate/profile")}
        className="px-6 py-3 rounded-2xl text-sm font-semibold transition-all"
        style={{ background: "linear-gradient(135deg, #b99fff, #ad8eff)", color: "#38008d" }}
      >
        Update your profile
      </button>
    </motion.div>
  );
}
