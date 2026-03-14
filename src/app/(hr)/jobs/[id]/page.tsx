"use client";

import { useState, useEffect, useCallback } from "react";
import { useRouter, useParams } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { useAuth } from "@/hooks/useAuth";
import {
  doc, getDoc, getDocs, collection, query, where,
  setDoc, serverTimestamp
} from "firebase/firestore";
import { db } from "@/lib/firebase/client";
import type { Job, Candidate, HrApproval, Challenge, RankingBucket, Match } from "@/types";
import { calculateCandidateScore, getRankingBucket, getMatchingSkills } from "@/lib/scoring";

interface CandidateRowData {
  candidateId: string;
  candidate: Candidate;
  score: number;
  bucket: RankingBucket;
  challengeStatus?: Challenge["status"];
  approval?: HrApproval["decision"];
  matchId?: string;
  matchStatus?: Match["status"];
}

const BUCKET_CONFIG: Record<RankingBucket, { label: string; color: string; bg: string }> = {
  bestNow: { label: "Best Now", color: "#10B981", bg: "rgba(16,185,129,0.1)" },
  highPotential: { label: "High Potential", color: "#F59E0B", bg: "rgba(245,158,11,0.1)" },
  emerging: { label: "Emerging", color: "#818CF8", bg: "rgba(99,102,241,0.1)" },
};

export default function JobCandidates() {
  const { user } = useAuth();
  const router = useRouter();
  const params = useParams();
  const jobId = params.id as string;

  const [job, setJob] = useState<Job | null>(null);
  const [rows, setRows] = useState<CandidateRowData[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeBucket, setActiveBucket] = useState<RankingBucket | "all">("all");
  const [acting, setActing] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    if (!user) return;
    try {
      // Fetch job
      const jobSnap = await getDoc(doc(db, "jobs", jobId));
      if (!jobSnap.exists()) { router.replace("/hr/jobs"); return; }
      const jobData = { id: jobId, ...jobSnap.data() } as Job;
      setJob(jobData);

      // Fetch all right-swipes on this job
      const swipesSnap = await getDocs(
        query(collection(db, "swipes"), where("jobId", "==", jobId), where("direction", "==", "right"))
      );
      const candidateIds = swipesSnap.docs.map((d) => d.data().candidateId as string);
      if (candidateIds.length === 0) { setLoading(false); return; }

      // Fetch candidates
      const candidateSnaps = await Promise.all(
        candidateIds.map((id) => getDoc(doc(db, "candidates", id)))
      );

      // Fetch HR approvals for this job
      const approvalsSnap = await getDocs(
        query(collection(db, "hrApprovals"), where("jobId", "==", jobId))
      );
      const approvalMap = new Map(
        approvalsSnap.docs.map((d) => [d.data().candidateId, d.data().decision as HrApproval["decision"]])
      );

      // Fetch challenge statuses
      const challengesSnap = await getDocs(
        query(collection(db, "challenges"), where("jobId", "==", jobId))
      );
      const challengeMap = new Map(
        challengesSnap.docs.map((d) => [d.data().candidateId, d.data().status as Challenge["status"]])
      );

      // Fetch matches for this job
      const matchesSnap = await getDocs(
        query(collection(db, "matches"), where("jobId", "==", jobId))
      );
      const matchMap = new Map(
        matchesSnap.docs.map((d) => [
          d.data().candidateId,
          { matchId: d.id, matchStatus: d.data().status as Match["status"] }
        ])
      );

      const builtRows: CandidateRowData[] = candidateSnaps
        .filter((snap) => snap.exists())
        .map((snap) => {
          const cand = snap.data() as Candidate;
          const scoreResult = calculateCandidateScore(jobData, cand);
          const matchInfo = matchMap.get(snap.id);
          return {
            candidateId: snap.id,
            candidate: cand,
            score: scoreResult.total,
            bucket: getRankingBucket(scoreResult.total),
            challengeStatus: challengeMap.get(snap.id),
            approval: approvalMap.get(snap.id),
            matchId: matchInfo?.matchId,
            matchStatus: matchInfo?.matchStatus,
          };
        })
        .sort((a, b) => b.score - a.score);

      setRows(builtRows);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, [user, jobId, router]);

  useEffect(() => { loadData(); }, [loadData]);

  const handleApprove = async (candidateId: string, decision: HrApproval["decision"]) => {
    if (!job) return;
    setActing(candidateId);
    try {
      const score = rows.find((r) => r.candidateId === candidateId)?.score ?? 0;
      await setDoc(doc(db, "hrApprovals", `${jobId}_${candidateId}`), {
        jobId,
        candidateId,
        decision,
        score,
        createdAt: serverTimestamp(),
      });

      if (decision === "approved") {
        await fetch("/api/matches", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ candidateId, jobId }),
        });
      }

      setRows((prev) => prev.map((r) =>
        r.candidateId === candidateId ? { ...r, approval: decision } : r
      ));
    } catch (err) {
      console.error(err);
    } finally {
      setActing(null);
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

  const filtered = activeBucket === "all" ? rows : rows.filter((r) => r.bucket === activeBucket);
  const bucketCounts = {
    bestNow: rows.filter((r) => r.bucket === "bestNow").length,
    highPotential: rows.filter((r) => r.bucket === "highPotential").length,
    emerging: rows.filter((r) => r.bucket === "emerging").length,
  };

  return (
    <div className="min-h-screen bg-mesh px-4 py-8">
      <div className="fixed inset-0 pointer-events-none overflow-hidden">
        <div className="absolute top-[-20%] right-0 w-[500px] h-[500px] rounded-full"
          style={{ background: "radial-gradient(circle, rgba(99,102,241,0.05) 0%, transparent 70%)" }} />
      </div>

      <div className="w-full max-w-[780px] mx-auto">
        {/* Header */}
        <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} className="mb-8">
          <div className="flex items-center gap-3 mb-4">
            <button
              onClick={() => router.push("/hr/jobs")}
              className="w-9 h-9 rounded-xl flex items-center justify-center hover:bg-white/5 transition-all"
              style={{ border: "1px solid rgba(255,255,255,0.08)" }}
            >
              <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
                <path d="M8.5 2L4 7l4.5 5" stroke="rgba(255,255,255,0.4)" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
              </svg>
            </button>
            <div>
              <h1 className="text-xl font-bold" style={{ fontFamily: "Syne, sans-serif" }}>
                {job?.title}
              </h1>
              <p className="text-xs" style={{ color: "var(--text-muted)" }}>
                {job?.companyName} · {rows.length} candidate{rows.length !== 1 ? "s" : ""}
              </p>
            </div>
          </div>

          {/* Stats */}
          <div className="grid grid-cols-3 gap-3">
            {(["bestNow", "highPotential", "emerging"] as RankingBucket[]).map((b) => {
              const cfg = BUCKET_CONFIG[b];
              return (
                <div key={b} className="glass rounded-xl p-3 text-center">
                  <div className="text-lg font-bold" style={{ color: cfg.color }}>{bucketCounts[b]}</div>
                  <div className="text-xs" style={{ color: "var(--text-muted)" }}>{cfg.label}</div>
                </div>
              );
            })}
          </div>
        </motion.div>

        {/* Filter tabs */}
        <div className="flex gap-2 mb-5">
          {(["all", "bestNow", "highPotential", "emerging"] as const).map((tab) => {
            const cfg = tab !== "all" ? BUCKET_CONFIG[tab] : null;
            const count = tab === "all" ? rows.length : bucketCounts[tab];
            return (
              <button
                key={tab}
                onClick={() => setActiveBucket(tab)}
                className="px-3 py-1.5 rounded-lg text-xs font-medium transition-all"
                style={
                  activeBucket === tab
                    ? { background: cfg?.bg ?? "rgba(255,255,255,0.08)", color: cfg?.color ?? "var(--text-primary)", border: `1px solid ${cfg?.color ?? "rgba(255,255,255,0.15)"}33` }
                    : { background: "transparent", color: "var(--text-muted)", border: "1px solid rgba(255,255,255,0.07)" }
                }
              >
                {tab === "all" ? "All" : BUCKET_CONFIG[tab].label} · {count}
              </button>
            );
          })}
        </div>

        {/* Candidate rows */}
        {filtered.length === 0 ? (
          <div className="glass rounded-2xl p-10 text-center">
            <p className="text-sm" style={{ color: "var(--text-muted)" }}>
              {rows.length === 0
                ? "No candidates have swiped right on this job yet."
                : "No candidates in this category."}
            </p>
          </div>
        ) : (
          <div className="space-y-2">
            {filtered.map((row, i) => (
              <CandidateRow
                key={row.candidateId}
                row={row}
                job={job!}
                index={i}
                acting={acting === row.candidateId}
                onApprove={handleApprove}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function CandidateRow({
  row, job, index, acting, onApprove
}: {
  row: CandidateRowData;
  job: Job;
  index: number;
  acting: boolean;
  onApprove: (id: string, decision: HrApproval["decision"]) => void;
}) {
  const router = useRouter();
  const [expanded, setExpanded] = useState(false);
  const cfg = BUCKET_CONFIG[row.bucket];
  const { matched } = getMatchingSkills(job.skills, row.candidate.skills);

  const bucketStyle = {
    background: cfg.bg,
    color: cfg.color,
    border: `1px solid ${cfg.color}33`,
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.04 }}
      className="glass rounded-2xl overflow-hidden"
    >
      {/* Row header */}
      <div className="flex items-center gap-3 p-4">
        {/* Blurred avatar */}
        <div className="w-10 h-10 rounded-xl flex-shrink-0 flex items-center justify-center text-sm font-bold"
          style={{ background: "rgba(99,102,241,0.1)", color: "#818CF8", border: "1px solid rgba(99,102,241,0.2)" }}>
          {row.candidateId.slice(0, 2).toUpperCase()}
        </div>

        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-0.5">
            <span className="text-sm font-semibold" style={{ color: "var(--text-primary)", filter: "blur(4px)", userSelect: "none" }}>
              Candidate
            </span>
            <span className="text-xs px-1.5 py-0.5 rounded" style={bucketStyle}>
              {cfg.label}
            </span>
            {row.challengeStatus === "submitted" && (
              <span className="text-xs px-1.5 py-0.5 rounded"
                style={{ background: "rgba(16,185,129,0.1)", color: "#10B981", border: "1px solid rgba(16,185,129,0.2)" }}>
                Challenge done
              </span>
            )}
          </div>
          <p className="text-xs truncate" style={{ color: "var(--text-muted)" }}>
            {matched.slice(0, 3).join(", ")}{matched.length > 3 ? ` +${matched.length - 3}` : ""} skills match
          </p>
        </div>

        {/* Score */}
        <div className="flex-shrink-0 text-right">
          <div className="text-xl font-bold" style={{ fontFamily: "Syne, sans-serif", color: cfg.color }}>
            {row.score}
          </div>
          <div className="text-xs" style={{ color: "var(--text-muted)" }}>fit score</div>
        </div>

        {/* Expand */}
        <button
          onClick={() => setExpanded((v) => !v)}
          className="ml-1 w-8 h-8 rounded-lg flex items-center justify-center transition-all hover:bg-white/5"
        >
          <svg width="12" height="12" viewBox="0 0 12 12" fill="none"
            style={{ transform: expanded ? "rotate(180deg)" : "rotate(0deg)", transition: "transform 0.2s" }}>
            <path d="M2 4l4 4 4-4" stroke="rgba(255,255,255,0.35)" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
          </svg>
        </button>
      </div>

      {/* Expanded detail */}
      <AnimatePresence>
        {expanded && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2 }}
            style={{ overflow: "hidden" }}
          >
            <div className="px-4 pb-4 pt-0 space-y-3" style={{ borderTop: "1px solid rgba(255,255,255,0.05)" }}>
              <div className="pt-3">
                <div className="text-xs font-medium mb-1.5" style={{ color: "var(--text-muted)" }}>
                  Experience
                </div>
                <p className="text-sm leading-relaxed" style={{ color: "var(--text-secondary)" }}>
                  {row.candidate.experience_summary}
                </p>
              </div>

              <div>
                <div className="text-xs font-medium mb-1.5" style={{ color: "var(--text-muted)" }}>Skills</div>
                <div className="flex flex-wrap gap-1.5">
                  {row.candidate.skills.map((s) => {
                    const isMatch = job.skills.some(
                      (js) => js.toLowerCase() === s.toLowerCase() ||
                        js.toLowerCase().includes(s.toLowerCase()) ||
                        s.toLowerCase().includes(js.toLowerCase())
                    );
                    return (
                      <span
                        key={s}
                        className={isMatch ? "chip-matched" : "chip-stretch"}
                        style={{ padding: "2px 10px", borderRadius: "999px", fontSize: "11px" }}
                      >
                        {s}
                      </span>
                    );
                  })}
                </div>
              </div>

              {/* Human edge */}
              <div className="flex items-center gap-3">
                <div className="text-xs" style={{ color: "var(--text-muted)" }}>Human Edge</div>
                <div className="flex-1 h-1.5 rounded-full" style={{ background: "rgba(255,255,255,0.05)" }}>
                  <div className="h-full rounded-full" style={{
                    width: `${row.candidate.human_edge_score}%`,
                    background: "linear-gradient(90deg, #F59E0B, #FCD34D)"
                  }} />
                </div>
                <div className="text-xs font-bold" style={{ color: "#F59E0B" }}>
                  {row.candidate.human_edge_score}
                </div>
                <span className="text-xs px-1.5 py-0.5 rounded"
                  style={{
                    color: row.candidate.automation_risk === "low" ? "#10B981" : row.candidate.automation_risk === "medium" ? "#F59E0B" : "#F43F5E",
                    background: row.candidate.automation_risk === "low" ? "rgba(16,185,129,0.1)" : row.candidate.automation_risk === "medium" ? "rgba(245,158,11,0.1)" : "rgba(244,63,94,0.1)",
                  }}>
                  {row.candidate.automation_risk} risk
                </span>
              </div>

              {/* Actions */}
              {!row.approval && (
                <div className="flex gap-2 pt-1">
                  <button
                    onClick={() => onApprove(row.candidateId, "passed")}
                    disabled={acting}
                    className="flex-1 py-2 rounded-xl text-xs font-medium transition-all hover:opacity-80 disabled:opacity-50"
                    style={{ border: "1px solid rgba(244,63,94,0.3)", color: "#F43F5E", background: "rgba(244,63,94,0.06)" }}
                  >
                    Pass
                  </button>
                  <button
                    onClick={() => onApprove(row.candidateId, "approved")}
                    disabled={acting}
                    className="flex-1 py-2 rounded-xl text-xs font-semibold text-white transition-all hover:opacity-80 disabled:opacity-50"
                    style={{ background: "linear-gradient(135deg, #6366F1, #8B5CF6)" }}
                  >
                    {acting ? "Approving…" : "Approve →"}
                  </button>
                </div>
              )}
              {row.approval && (
                <div className="flex items-center justify-center gap-2 py-1 flex-wrap">
                  {row.matchStatus === "chat_open" && row.matchId ? (
                    <button
                      onClick={() => router.push(`/hr/chat/${row.matchId}`)}
                      className="px-4 py-2 rounded-xl text-xs font-semibold text-white transition-all hover:opacity-80"
                      style={{ background: "linear-gradient(135deg, #6366F1, #8B5CF6)" }}
                    >
                      Open chat →
                    </button>
                  ) : (
                    <span className="text-xs px-3 py-1.5 rounded-full"
                      style={
                        row.approval === "approved"
                          ? { background: "rgba(16,185,129,0.1)", color: "#10B981", border: "1px solid rgba(16,185,129,0.2)" }
                          : { background: "rgba(255,255,255,0.04)", color: "var(--text-muted)", border: "1px solid rgba(255,255,255,0.07)" }
                      }>
                      {row.approval === "approved" ? "✓ Approved — challenge pending" : "Passed"}
                    </span>
                  )}
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
