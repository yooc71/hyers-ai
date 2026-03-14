"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { useAuth } from "@/hooks/useAuth";
import { collection, query, where, getDocs, doc, getDoc } from "firebase/firestore";
import { db } from "@/lib/firebase/client";
import type { Job } from "@/types";

export default function HRJobsList() {
  const { user } = useAuth();
  const router = useRouter();
  const [jobs, setJobs] = useState<Job[]>([]);
  const [loading, setLoading] = useState(true);
  const [hasCompany, setHasCompany] = useState(true);

  useEffect(() => {
    if (!user) return;

    async function load() {
      try {
        const userSnap = await getDoc(doc(db, "users", user!.uid));
        const companyId = userSnap.data()?.companyId;
        if (!companyId) {
          setHasCompany(false);
          setLoading(false);
          return;
        }

        const snap = await getDocs(
          query(collection(db, "jobs"), where("recruiterId", "==", user!.uid))
        );
        setJobs(snap.docs.map((d) => ({ id: d.id, ...d.data() } as Job)));
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    }

    load();
  }, [user]);

  if (loading) {
    return (
      <div className="min-h-screen bg-mesh flex items-center justify-center">
        <div className="w-8 h-8 rounded-full animate-spin"
          style={{ border: "2px solid rgba(99,102,241,0.2)", borderTopColor: "#6366F1" }} />
      </div>
    );
  }

  if (!hasCompany) {
    router.replace("/hr/onboarding");
    return null;
  }

  const seniorityLabel: Record<string, string> = {
    junior: "Junior", mid: "Mid-level", senior: "Senior", lead: "Lead",
  };

  return (
    <div className="min-h-screen bg-mesh px-4 py-8">
      <div className="fixed inset-0 pointer-events-none overflow-hidden">
        <div className="absolute top-[-20%] right-0 w-[500px] h-[500px] rounded-full"
          style={{ background: "radial-gradient(circle, rgba(99,102,241,0.06) 0%, transparent 70%)" }} />
      </div>

      <div className="w-full max-w-[720px] mx-auto">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex items-center justify-between mb-8"
        >
          <div>
            <h1 className="text-2xl font-bold" style={{ fontFamily: "Syne, sans-serif" }}>Jobs</h1>
            <p className="text-sm" style={{ color: "var(--text-muted)" }}>
              {jobs.length} active opening{jobs.length !== 1 ? "s" : ""}
            </p>
          </div>
          <button
            onClick={() => router.push("/hr/jobs/new")}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold text-white transition-all hover:opacity-90"
            style={{
              background: "linear-gradient(135deg, #6366F1, #8B5CF6)",
              boxShadow: "0 4px 20px rgba(99,102,241,0.3)",
            }}
          >
            <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
              <path d="M7 2V12M2 7H12" stroke="white" strokeWidth="2" strokeLinecap="round"/>
            </svg>
            Post job
          </button>
        </motion.div>

        {jobs.length === 0 ? (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="glass rounded-2xl p-12 text-center"
          >
            <div className="w-14 h-14 rounded-2xl mx-auto mb-4 flex items-center justify-center"
              style={{ background: "rgba(99,102,241,0.1)", border: "1px solid rgba(99,102,241,0.2)" }}>
              <svg width="22" height="22" viewBox="0 0 22 22" fill="none">
                <rect x="2" y="6" width="18" height="14" rx="2" stroke="#818CF8" strokeWidth="1.5"/>
                <path d="M7 6V5a4 4 0 018 0v1" stroke="#818CF8" strokeWidth="1.5" strokeLinecap="round"/>
                <path d="M11 11v4M9 13h4" stroke="#818CF8" strokeWidth="1.5" strokeLinecap="round"/>
              </svg>
            </div>
            <h3 className="font-bold mb-2" style={{ fontFamily: "Syne, sans-serif" }}>No jobs yet</h3>
            <p className="text-sm mb-5" style={{ color: "var(--text-muted)" }}>
              Post your first job opening to start receiving matched candidates.
            </p>
            <button
              onClick={() => router.push("/hr/jobs/new")}
              className="px-5 py-2.5 rounded-xl text-sm font-medium text-white transition-all hover:opacity-80"
              style={{ background: "linear-gradient(135deg, #6366F1, #8B5CF6)" }}
            >
              Post your first job
            </button>
          </motion.div>
        ) : (
          <div className="space-y-3">
            {jobs.map((job, i) => (
              <motion.button
                key={job.id}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.05 }}
                onClick={() => router.push(`/hr/jobs/${job.id}`)}
                className="w-full glass rounded-2xl p-5 text-left transition-all hover:bg-white/5 group"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <h3 className="font-bold truncate" style={{ fontFamily: "Syne, sans-serif" }}>
                        {job.title}
                      </h3>
                      <span className="flex-shrink-0 text-xs px-2 py-0.5 rounded-full"
                        style={
                          job.status === "active"
                            ? { background: "rgba(16,185,129,0.12)", color: "#10B981" }
                            : { background: "rgba(255,255,255,0.06)", color: "var(--text-muted)" }
                        }>
                        {job.status}
                      </span>
                    </div>
                    <div className="flex items-center gap-3 flex-wrap">
                      <span className="text-xs" style={{ color: "var(--text-muted)" }}>
                        {seniorityLabel[job.seniority]}
                      </span>
                      {job.department && (
                        <>
                          <span style={{ color: "rgba(255,255,255,0.1)" }}>·</span>
                          <span className="text-xs" style={{ color: "var(--text-muted)" }}>{job.department}</span>
                        </>
                      )}
                      <span style={{ color: "rgba(255,255,255,0.1)" }}>·</span>
                      <span className="text-xs" style={{ color: "var(--text-muted)" }}>
                        {job.skills.slice(0, 3).join(", ")}{job.skills.length > 3 ? ` +${job.skills.length - 3}` : ""}
                      </span>
                    </div>
                  </div>
                  <svg
                    width="16" height="16" viewBox="0 0 16 16" fill="none"
                    className="flex-shrink-0 opacity-0 group-hover:opacity-100 transition-opacity"
                  >
                    <path d="M4 8H12M9 5l3 3-3 3" stroke="rgba(255,255,255,0.4)" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                  </svg>
                </div>
              </motion.button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
