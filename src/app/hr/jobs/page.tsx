"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { useAuth } from "@/hooks/useAuth";
import { collection, query, where, getDocs, doc, getDoc } from "firebase/firestore";
import { db } from "@/lib/firebase/client";
import type { Job } from "@/types";

type DisplayStatus = "active" | "reviewing" | "high_velocity" | "draft";

function getDisplayStatus(job: Job): DisplayStatus {
  if (job.status === "draft") return "draft";
  if (job.status === "active") return "active";
  return "reviewing";
}

const STATUS_CONFIG: Record<DisplayStatus, { label: string; color: string; bg: string }> = {
  active: { label: "Active", color: "#c7fff0", bg: "rgba(199,255,240,0.1)" },
  reviewing: { label: "Reviewing", color: "#9c8fff", bg: "rgba(156,143,255,0.1)" },
  high_velocity: { label: "High Velocity", color: "#c7fff0", bg: "rgba(199,255,240,0.1)" },
  draft: { label: "Draft", color: "#adaaaa", bg: "#262626" },
};

const SENIORITY_LABELS: Record<string, string> = {
  junior: "Junior",
  mid: "Mid-Senior",
  senior: "Expert / Staff",
  lead: "Lead",
  executive: "Executive",
  director: "Director",
};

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
      <div className="min-h-screen flex items-center justify-center" style={{ background: "#0e0e0e" }}>
        <div className="w-8 h-8 rounded-full animate-spin"
          style={{ border: "2px solid rgba(185,159,255,0.15)", borderTopColor: "#b99fff" }} />
      </div>
    );
  }

  if (!hasCompany) {
    router.replace("/hr/onboarding");
    return null;
  }

  return (
    <div className="min-h-screen relative" style={{ background: "#0e0e0e" }}>
      {/* Ambient glow */}
      <div className="fixed inset-0 pointer-events-none -z-10 overflow-hidden">
        <div className="absolute top-[-20%] right-0 w-[500px] h-[500px] rounded-full"
          style={{ background: "radial-gradient(circle, rgba(185,159,255,0.06) 0%, transparent 70%)" }} />
      </div>

      <main className="pt-10 pb-32 px-6 max-w-7xl mx-auto">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-12"
        >
          <h2 className="font-headline text-5xl font-extrabold tracking-tighter mb-4" style={{ color: "#ffffff" }}>
            Active Postings<span style={{ color: "#b99fff" }}>.</span>
          </h2>
          <p className="font-body max-w-xl text-lg" style={{ color: "#adaaaa" }}>
            Manage your high-fidelity talent pipelines. Select a role to view validated rankings and bias-free candidate insights.
          </p>
        </motion.div>

        {jobs.length === 0 ? (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="rounded-2xl p-14 text-center"
            style={{ background: "#131313" }}
          >
            <div className="w-14 h-14 rounded-2xl mx-auto mb-4 flex items-center justify-center"
              style={{ background: "rgba(185,159,255,0.08)", border: "1px solid rgba(185,159,255,0.15)" }}>
              <svg width="22" height="22" viewBox="0 0 22 22" fill="none">
                <rect x="2" y="6" width="18" height="14" rx="2" stroke="#b99fff" strokeWidth="1.5"/>
                <path d="M7 6V5a4 4 0 018 0v1" stroke="#b99fff" strokeWidth="1.5" strokeLinecap="round"/>
                <path d="M11 11v4M9 13h4" stroke="#b99fff" strokeWidth="1.5" strokeLinecap="round"/>
              </svg>
            </div>
            <h3 className="font-headline font-bold text-lg mb-2">No jobs yet</h3>
            <p className="text-sm mb-6" style={{ color: "#adaaaa" }}>
              Post your first job opening to start receiving matched candidates.
            </p>
            <button
              onClick={() => router.push("/hr/jobs/new")}
              className="px-6 py-3 rounded-full text-sm font-bold transition-all hover:opacity-90"
              style={{ background: "linear-gradient(135deg, #b99fff, #ad8eff)", color: "#38008d" }}
            >
              Post your first job
            </button>
          </motion.div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {jobs.map((job, i) => {
              const displayStatus = getDisplayStatus(job);
              const statusCfg = STATUS_CONFIG[displayStatus];
              const isValidating = displayStatus === "reviewing";
              const isDraft = displayStatus === "draft";
              const applicantCount = (job as any).applicantCount ?? 0;

              return (
                <motion.div
                  key={job.id}
                  initial={{ opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.06 }}
                  className="group relative rounded-xl p-8 cursor-pointer transition-all duration-300"
                  style={{ background: "#131313" }}
                  onMouseEnter={(e) => (e.currentTarget.style.background = "#1a1a1a")}
                  onMouseLeave={(e) => (e.currentTarget.style.background = "#131313")}
                  onClick={() => !isDraft && router.push(`/hr/jobs/${job.id}`)}
                >
                  {/* Top row: status badge + avatar stack */}
                  <div className="flex justify-between items-start mb-10">
                    <span
                      className="font-body text-[10px] font-bold uppercase tracking-[0.2em] px-3 py-1 rounded-full"
                      style={{ color: statusCfg.color, background: statusCfg.bg }}
                    >
                      {statusCfg.label}
                    </span>

                    {/* Avatar stack — only for non-draft */}
                    {!isDraft && applicantCount > 0 && (
                      <div className="flex -space-x-3">
                        <div className="w-8 h-8 rounded-full border-2 flex items-center justify-center text-[10px] font-bold font-headline"
                          style={{ background: "rgba(185,159,255,0.2)", borderColor: "#131313", color: "#b99fff" }}>
                          +{applicantCount}
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Title */}
                  <h3
                    className="font-headline text-2xl font-bold mb-2 transition-colors group-hover:text-[#b99fff]"
                    style={{ color: "#ffffff" }}
                  >
                    {job.title}
                  </h3>
                  <p className="font-body text-xs uppercase tracking-widest mb-8" style={{ color: "#adaaaa" }}>
                    Seniority: {SENIORITY_LABELS[job.seniority] ?? job.seniority}
                  </p>

                  {/* Bottom: pipeline strength + CTA */}
                  <div className="flex items-end justify-between">
                    <div>
                      <p className="font-body text-[10px] uppercase tracking-widest mb-1"
                        style={{ color: "rgba(173,170,170,0.6)" }}>
                        Pipeline Strength
                      </p>
                      {isDraft ? (
                        <span className="text-3xl font-bold" style={{ color: "rgba(173,170,170,0.3)" }}>0</span>
                      ) : isValidating ? (
                        <div className="flex items-baseline gap-2">
                          <span className="text-3xl font-bold" style={{ color: "#ffffff", filter: "blur(6px)", userSelect: "none" }}>
                            {applicantCount || 88}
                          </span>
                          <span className="text-[10px] px-2 py-0.5 rounded font-bold uppercase tracking-tight"
                            style={{ background: "#262626", color: "#adaaaa" }}>
                            Validating
                          </span>
                        </div>
                      ) : (
                        <div className="flex items-baseline gap-1">
                          <span className="text-3xl font-bold" style={{ color: "#ffffff" }}>{applicantCount}</span>
                          <span className="text-sm font-medium" style={{ color: "#adaaaa" }}>Applicants</span>
                        </div>
                      )}
                    </div>

                    <button
                      onClick={(e) => { e.stopPropagation(); if (!isDraft) router.push(`/hr/jobs/${job.id}`); }}
                      className="px-6 py-3 rounded-full text-sm font-bold transition-all active:scale-95"
                      style={
                        isDraft || isValidating
                          ? { background: "rgba(38,38,38,0.4)", backdropFilter: "blur(8px)", color: isDraft ? "#adaaaa" : "#ffffff", cursor: isDraft ? "not-allowed" : "pointer" }
                          : { background: "#b99fff", color: "#38008d" }
                      }
                    >
                      View Rankings
                    </button>
                  </div>
                </motion.div>
              );
            })}
          </div>
        )}
      </main>

      {/* Floating Action Button */}
      <button
        onClick={() => router.push("/hr/jobs/new")}
        className="fixed bottom-28 right-8 md:bottom-12 md:right-12 z-50 flex items-center gap-3 px-8 py-5 rounded-full font-bold font-headline tracking-tight transition-all active:scale-95"
        style={{
          background: "linear-gradient(135deg, #b99fff, #ad8eff)",
          color: "#38008d",
          boxShadow: "0 10px 40px rgba(185,159,255,0.4)",
        }}
        onMouseEnter={(e) => (e.currentTarget.style.boxShadow = "0 20px 50px rgba(185,159,255,0.6)")}
        onMouseLeave={(e) => (e.currentTarget.style.boxShadow = "0 10px 40px rgba(185,159,255,0.4)")}
      >
        <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
          <path d="M10 3V17M3 10H17" stroke="#38008d" strokeWidth="2.5" strokeLinecap="round"/>
        </svg>
        Post New Job
      </button>
    </div>
  );
}
