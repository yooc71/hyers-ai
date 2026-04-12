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
  bestNow:       { label: "Best Now",       color: "#c7fff0", bg: "rgba(199,255,240,0.08)" },
  highPotential: { label: "High Potential", color: "#b99fff", bg: "rgba(185,159,255,0.08)" },
  emerging:      { label: "Emerging",       color: "#9c8fff", bg: "rgba(156,143,255,0.08)" },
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
      const jobSnap = await getDoc(doc(db, "jobs", jobId));
      if (!jobSnap.exists()) { router.replace("/hr/jobs"); return; }
      const jobData = { id: jobId, ...jobSnap.data() } as Job;
      setJob(jobData);

      const swipesSnap = await getDocs(
        query(collection(db, "swipes"), where("jobId", "==", jobId), where("direction", "==", "right"))
      );
      const candidateIds = swipesSnap.docs.map((d) => d.data().candidateId as string);
      if (candidateIds.length === 0) { setLoading(false); return; }

      const candidateSnaps = await Promise.all(
        candidateIds.map((id) => getDoc(doc(db, "candidates", id)))
      );

      const approvalsSnap = await getDocs(
        query(collection(db, "hrApprovals"), where("jobId", "==", jobId))
      );
      const approvalMap = new Map(
        approvalsSnap.docs.map((d) => [d.data().candidateId, d.data().decision as HrApproval["decision"]])
      );

      const challengesSnap = await getDocs(
        query(collection(db, "challenges"), where("jobId", "==", jobId))
      );
      const challengeMap = new Map(
        challengesSnap.docs.map((d) => [d.data().candidateId, d.data().status as Challenge["status"]])
      );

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
        jobId, candidateId, decision, score, createdAt: serverTimestamp(),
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
      <div className="min-h-screen flex items-center justify-center" style={{ background: "#0e0e0e" }}>
        <div className="w-8 h-8 rounded-full animate-spin"
          style={{ border: "2px solid rgba(185,159,255,0.15)", borderTopColor: "#b99fff" }} />
      </div>
    );
  }

  const filtered = activeBucket === "all" ? rows : rows.filter((r) => r.bucket === activeBucket);
  const bucketCounts = {
    bestNow:       rows.filter((r) => r.bucket === "bestNow").length,
    highPotential: rows.filter((r) => r.bucket === "highPotential").length,
    emerging:      rows.filter((r) => r.bucket === "emerging").length,
  };

  const [featured, second, ...rest] = filtered;

  return (
    <div className="min-h-screen" style={{ background: "#0e0e0e", fontFamily: "Manrope, sans-serif" }}>
      {/* Ambient glow */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden">
        <div className="absolute -right-20 -top-20 w-[500px] h-[500px] rounded-full"
          style={{ background: "radial-gradient(circle, rgba(185,159,255,0.06) 0%, transparent 70%)" }} />
      </div>

      <main className="max-w-7xl mx-auto px-6 py-12 pb-32">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: -12 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-12 flex flex-col md:flex-row md:items-end justify-between gap-6"
        >
          <div>
            <div className="flex items-center gap-3 mb-3">
              <button
                onClick={() => router.push("/hr/jobs")}
                className="w-9 h-9 rounded-full flex items-center justify-center transition-all hover:opacity-70"
                style={{ background: "rgba(255,255,255,0.05)", border: "1px solid rgba(255,255,255,0.08)" }}
              >
                <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
                  <path d="M8.5 2L4 7l4.5 5" stroke="rgba(255,255,255,0.5)" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                </svg>
              </button>
              <p className="text-xs font-bold tracking-[0.2em] uppercase" style={{ color: "#b99fff", fontFamily: "Manrope, sans-serif" }}>
                Active Recruitment
              </p>
            </div>
            <h2 className="text-5xl md:text-6xl font-extrabold tracking-tight leading-none"
              style={{ fontFamily: "Syne, sans-serif", color: "#ffffff" }}>
              {job?.title ?? "Job Intelligence"}
            </h2>
            <p className="mt-2 text-sm" style={{ color: "#adaaaa" }}>
              {job?.companyName} · {rows.length} candidate{rows.length !== 1 ? "s" : ""}
            </p>
          </div>

          {/* Bucket filter tabs */}
          <div className="flex gap-1 p-1 rounded-xl self-start md:self-auto"
            style={{ background: "#131313" }}>
            {(["all", "bestNow", "highPotential", "emerging"] as const).map((tab) => {
              const cfg = tab !== "all" ? BUCKET_CONFIG[tab] : null;
              const count = tab === "all" ? rows.length : bucketCounts[tab];
              const isActive = activeBucket === tab;
              return (
                <button
                  key={tab}
                  onClick={() => setActiveBucket(tab)}
                  className="px-5 py-2 rounded-lg text-sm font-bold transition-all"
                  style={
                    isActive
                      ? { background: "#1a1a1a", color: cfg?.color ?? "#c7fff0" }
                      : { background: "transparent", color: "#adaaaa" }
                  }
                >
                  {tab === "all" ? `All · ${count}` : `${cfg!.label}`}
                </button>
              );
            })}
          </div>
        </motion.div>

        {/* Empty state */}
        {filtered.length === 0 && (
          <div className="rounded-3xl p-16 text-center" style={{ background: "#131313" }}>
            <p className="text-sm" style={{ color: "#adaaaa" }}>
              {rows.length === 0
                ? "No candidates have swiped right on this job yet."
                : "No candidates in this category."}
            </p>
          </div>
        )}

        {/* Candidate Grid */}
        {filtered.length > 0 && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            {/* Rank 01: Featured large card */}
            {featured && (
              <FeaturedCard
                row={featured}
                rank={1}
                job={job!}
                acting={acting === featured.candidateId}
                onApprove={handleApprove}
                onChat={(matchId) => router.push(`/hr/chat/${matchId}`)}
                onViewProfile={(cid) => router.push(`/hr/candidates/${cid}?jobId=${jobId}`)}
              />
            )}

            {/* Rank 02: Vertical side card */}
            {second && (
              <SecondCard
                row={second}
                rank={2}
                job={job!}
                acting={acting === second.candidateId}
                onApprove={handleApprove}
                onChat={(matchId) => router.push(`/hr/chat/${matchId}`)}
                onViewProfile={(cid) => router.push(`/hr/candidates/${cid}?jobId=${jobId}`)}
              />
            )}

            {/* Rank 03+: Horizontal list */}
            {rest.length > 0 && (
              <div className="lg:col-span-12 space-y-4">
                <h4 className="text-sm font-bold uppercase tracking-[0.3em] ml-2 mb-4"
                  style={{ fontFamily: "Syne, sans-serif", color: "#adaaaa" }}>
                  Under Review
                </h4>
                {rest.map((row, i) => (
                  <ListRow
                    key={row.candidateId}
                    row={row}
                    rank={i + 3}
                    job={job!}
                    acting={acting === row.candidateId}
                    onApprove={handleApprove}
                    onChat={(matchId) => router.push(`/hr/chat/${matchId}`)}
                  />
                ))}
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  );
}

/* ─── Featured Card (Rank #01) ──────────────────────────────────────────── */
function FeaturedCard({
  row, rank, job, acting, onApprove, onChat, onViewProfile,
}: {
  row: CandidateRowData; rank: number; job: Job;
  acting: boolean;
  onApprove: (id: string, decision: HrApproval["decision"]) => void;
  onChat: (matchId: string) => void;
  onViewProfile: (candidateId: string) => void;
}) {
  const { matched } = getMatchingSkills(job.skills, row.candidate.skills);
  const skillPct = Math.round((matched.length / Math.max(job.skills.length, 1)) * 100);

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      className="lg:col-span-8 group relative overflow-hidden rounded-3xl p-8 flex flex-col justify-between transition-transform duration-500 hover:scale-[1.01]"
      style={{ background: "#131313" }}
    >
      {/* Glow */}
      <div className="absolute -right-20 -top-20 w-80 h-80 rounded-full pointer-events-none"
        style={{ background: "rgba(185,159,255,0.06)", filter: "blur(80px)" }} />

      <div className="relative z-10 flex flex-col md:flex-row gap-10">
        {/* Identity (bias-blurred) */}
        <div className="flex-shrink-0 flex flex-col items-center">
          <div
            className="w-36 h-36 rounded-3xl mb-4 flex items-center justify-center text-4xl font-bold relative overflow-hidden"
            style={{ background: "#262626", color: "#b99fff" }}
          >
            <span style={{ filter: "blur(10px)", userSelect: "none" }}>
              {row.candidateId.slice(0, 2).toUpperCase()}
            </span>
            <div className="absolute inset-0 flex items-center justify-center" style={{ color: "rgba(185,159,255,0.3)" }}>
              <svg width="28" height="28" viewBox="0 0 24 24" fill="currentColor">
                <path d="M12 1C8.7 1 6 3.7 6 7v2H4v14h16V9h-2V7c0-3.3-2.7-6-6-6zm0 2c2.2 0 4 1.8 4 4v2H8V7c0-2.2 1.8-4 4-4zm0 10c1.1 0 2 .9 2 2s-.9 2-2 2-2-.9-2-2 .9-2 2-2z"/>
              </svg>
            </div>
          </div>
          <div className="text-center">
            <h3 className="text-xl font-bold tracking-tight mb-1" style={{ fontFamily: "Syne, sans-serif", color: "#ffffff" }}>
              Candidate Alpha
            </h3>
            <span className="text-xs font-bold uppercase tracking-widest" style={{ color: "#adaaaa" }}>
              Rank #{String(rank).padStart(2, "0")}
            </span>
          </div>
        </div>

        {/* Stats Bento */}
        <div className="flex-grow grid grid-cols-2 md:grid-cols-3 gap-4">
          <div className="rounded-2xl p-5 flex flex-col justify-between"
            style={{ background: "#1a1a1a", borderBottom: "2px solid rgba(199,255,240,0.15)" }}>
            <span className="text-[10px] font-bold tracking-widest uppercase" style={{ color: "#adaaaa" }}>
              Match Score
            </span>
            <div className="text-4xl font-extrabold" style={{ fontFamily: "Syne, sans-serif", color: "#c7fff0" }}>
              {row.score}<span className="text-lg font-medium opacity-60">%</span>
            </div>
          </div>
          <div className="rounded-2xl p-5 flex flex-col justify-between" style={{ background: "#1a1a1a" }}>
            <span className="text-[10px] font-bold tracking-widest uppercase" style={{ color: "#adaaaa" }}>
              Skill Match
            </span>
            <div className="flex items-center gap-2">
              <span className="text-xl font-bold" style={{ color: "#ffffff" }}>{skillPct}%</span>
              <svg width="14" height="14" viewBox="0 0 14 14" fill="#c7fff0">
                <path d="M7 1a6 6 0 100 12A6 6 0 007 1zm2.7 4.4L6.5 9.3 4.3 7.1a.6.6 0 10-.8.8l2.6 2.6a.6.6 0 00.8 0l3.6-3.6a.6.6 0 10-.8-.5z"/>
              </svg>
            </div>
          </div>
          <div className="rounded-2xl p-5 flex flex-col justify-between" style={{ background: "#1a1a1a" }}>
            <span className="text-[10px] font-bold tracking-widest uppercase" style={{ color: "#adaaaa" }}>
              Human Edge
            </span>
            <div className="text-xl font-bold" style={{ color: "#b99fff" }}>
              {row.candidate.human_edge_score} <span className="text-xs opacity-60">/ 100</span>
            </div>
          </div>
          {/* Automation risk + skills – full width */}
          <div className="rounded-2xl p-5 col-span-2 md:col-span-3" style={{ background: "#1a1a1a" }}>
            <div className="flex justify-between items-center mb-4">
              <span className="text-[10px] font-bold tracking-widest uppercase" style={{ color: "#adaaaa" }}>
                Automation Risk
              </span>
              <span className="px-3 py-1 rounded-full text-[10px] font-extrabold uppercase tracking-widest"
                style={{ background: "rgba(199,255,240,0.08)", color: "#c7fff0" }}>
                {row.candidate.automation_risk} Risk
              </span>
            </div>
            <div className="flex flex-wrap gap-2">
              {row.candidate.skills.slice(0, 5).map((s) => (
                <span key={s} className="px-3 py-1 rounded-lg text-xs font-medium"
                  style={{ background: "#262626", color: "#adaaaa" }}>
                  {s}
                </span>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Actions */}
      <div className="mt-10 flex gap-4 relative z-10">
        {!row.approval ? (
          <>
            <button
              onClick={() => onApprove(row.candidateId, "approved")}
              disabled={acting}
              className="flex-grow py-4 rounded-full font-bold text-sm flex items-center justify-center gap-2 transition-all active:scale-95 disabled:opacity-50"
              style={{ background: "linear-gradient(135deg, #b99fff, #ad8eff)", color: "#1c0071" }}
            >
              <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor">
                <path d="M8 0a8 8 0 100 16A8 8 0 008 0zm3.7 6.3L7.5 10.5 4.3 7.3a.7.7 0 10-1 1l3.5 3.5c.3.3.7.3 1 0l4.5-4.5a.7.7 0 10-1-1z"/>
              </svg>
              {acting ? "Approving…" : "Approve Candidate"}
            </button>
            <button
              onClick={() => onApprove(row.candidateId, "passed")}
              disabled={acting}
              className="px-8 py-4 rounded-full font-bold transition-all active:scale-95 disabled:opacity-50 text-sm hover:opacity-70"
              style={{ border: "1px solid rgba(255,255,255,0.12)", color: "#adaaaa" }}
            >
              Pass
            </button>
            <button
              onClick={() => onViewProfile(row.candidateId)}
              className="px-5 py-4 rounded-full transition-all hover:opacity-70 text-sm"
              style={{ border: "1px solid rgba(255,255,255,0.08)", color: "#adaaaa" }}
              title="View full profile"
            >
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                <path d="M8 2a4 4 0 100 8A4 4 0 008 2zM2 13c0-2 2.7-3 6-3s6 1 6 3" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
              </svg>
            </button>
          </>
        ) : row.approval === "approved" && row.matchId && row.matchStatus === "chat_open" ? (
          <button
            onClick={() => onChat(row.matchId!)}
            className="flex-grow py-4 rounded-full font-bold text-sm transition-all active:scale-95"
            style={{ background: "linear-gradient(135deg, #b99fff, #ad8eff)", color: "#1c0071" }}
          >
            Open Chat →
          </button>
        ) : (
          <div className="px-4 py-2 rounded-full text-xs font-bold"
            style={
              row.approval === "approved"
                ? { background: "rgba(199,255,240,0.08)", color: "#c7fff0", border: "1px solid rgba(199,255,240,0.2)" }
                : { background: "rgba(255,255,255,0.04)", color: "#adaaaa", border: "1px solid rgba(255,255,255,0.08)" }
            }>
            {row.approval === "approved" ? "✓ Approved — challenge pending" : "Passed"}
          </div>
        )}
      </div>
    </motion.div>
  );
}

/* ─── Second Card (Rank #02) ────────────────────────────────────────────── */
function SecondCard({
  row, rank, job, acting, onApprove, onChat, onViewProfile,
}: {
  row: CandidateRowData; rank: number; job: Job;
  acting: boolean;
  onApprove: (id: string, decision: HrApproval["decision"]) => void;
  onChat: (matchId: string) => void;
  onViewProfile: (candidateId: string) => void;
}) {
  const { matched } = getMatchingSkills(job.skills, row.candidate.skills);
  const skillPct = Math.round((matched.length / Math.max(job.skills.length, 1)) * 100);

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.08 }}
      className="lg:col-span-4 rounded-3xl p-6 flex flex-col transition-all"
      style={{ background: "#131313", border: "1px solid transparent" }}
    >
      {/* Top row: avatar + match */}
      <div className="flex justify-between items-start mb-6">
        <div className="w-20 h-20 rounded-2xl flex items-center justify-center text-2xl font-bold relative overflow-hidden"
          style={{ background: "#262626", color: "#b99fff" }}>
          <span style={{ filter: "blur(8px)", userSelect: "none" }}>
            {row.candidateId.slice(0, 2).toUpperCase()}
          </span>
        </div>
        <div className="flex flex-col items-end">
          <span className="text-[10px] font-bold uppercase tracking-widest" style={{ color: "#adaaaa" }}>Match</span>
          <div className="text-3xl font-extrabold" style={{ fontFamily: "Syne, sans-serif", color: "#c7fff0" }}>
            {row.score}%
          </div>
        </div>
      </div>

      {/* Name + meta */}
      <div className="mb-6">
        <h3 className="text-lg font-bold mb-1" style={{ fontFamily: "Syne, sans-serif", color: "#ffffff" }}>
          Candidate Bravo
        </h3>
        <p className="text-xs font-medium" style={{ color: "#adaaaa" }}>
          Rank #{String(rank).padStart(2, "0")} · {row.candidate.automation_risk} Risk
        </p>
      </div>

      {/* Skill alignment */}
      <div className="space-y-4 mb-8 flex-grow">
        <div className="p-4 rounded-2xl" style={{ background: "#1a1a1a" }}>
          <div className="flex justify-between items-center mb-2">
            <span className="text-[10px] font-bold uppercase tracking-widest" style={{ color: "#adaaaa" }}>
              Skill Alignment
            </span>
            <span className="text-xs font-bold" style={{ color: "#c7fff0" }}>{skillPct}%</span>
          </div>
          <div className="w-full h-1 rounded-full overflow-hidden" style={{ background: "#262626" }}>
            <div className="h-full rounded-full" style={{ width: `${skillPct}%`, background: "#c7fff0" }} />
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          {matched.slice(0, 4).map((s) => (
            <span key={s} className="px-2 py-1 rounded text-[10px] font-bold uppercase tracking-tight"
              style={{ background: "#262626", color: "#adaaaa" }}>
              {s}
            </span>
          ))}
        </div>
      </div>

      {/* Actions */}
      {!row.approval ? (
        <div className="grid grid-cols-2 gap-3">
          <button
            onClick={() => onApprove(row.candidateId, "passed")}
            disabled={acting}
            className="py-3 rounded-2xl font-bold text-sm transition-all active:scale-95 disabled:opacity-50"
            style={{ background: "#262626", color: "#ffffff" }}
          >
            Pass
          </button>
          <button
            onClick={() => onApprove(row.candidateId, "approved")}
            disabled={acting}
            className="py-3 rounded-2xl font-bold text-sm transition-all active:scale-95 disabled:opacity-50"
            style={{ background: "#b99fff", color: "#1c0071" }}
          >
            {acting ? "…" : "Approve"}
          </button>
        </div>
      ) : row.approval === "approved" && row.matchId && row.matchStatus === "chat_open" ? (
        <button
          onClick={() => onChat(row.matchId!)}
          className="w-full py-3 rounded-2xl font-bold text-sm transition-all"
          style={{ background: "#b99fff", color: "#1c0071" }}
        >
          Open Chat →
        </button>
      ) : (
        <div className="text-center py-2 text-xs font-bold rounded-2xl"
          style={
            row.approval === "approved"
              ? { background: "rgba(199,255,240,0.08)", color: "#c7fff0" }
              : { background: "rgba(255,255,255,0.04)", color: "#adaaaa" }
          }>
          {row.approval === "approved" ? "✓ Approved" : "Passed"}
        </div>
      )}

      {/* View profile */}
      <button
        onClick={() => onViewProfile(row.candidateId)}
        className="w-full mt-3 py-2 rounded-xl text-xs font-medium transition-all hover:opacity-70 text-center"
        style={{ color: "#adaaaa", border: "1px solid rgba(255,255,255,0.06)" }}
      >
        View Full Profile →
      </button>
    </motion.div>
  );
}

/* ─── List Row (Rank #03+) ──────────────────────────────────────────────── */
function ListRow({
  row, rank, job, acting, onApprove, onChat,
}: {
  row: CandidateRowData; rank: number; job: Job;
  acting: boolean;
  onApprove: (id: string, decision: HrApproval["decision"]) => void;
  onChat: (matchId: string) => void;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: (rank - 3) * 0.05 }}
      className="rounded-2xl p-4 flex flex-col md:flex-row items-center justify-between gap-6 transition-colors"
      style={{ background: "#131313" }}
      onMouseEnter={(e) => (e.currentTarget.style.background = "#1a1a1a")}
      onMouseLeave={(e) => (e.currentTarget.style.background = "#131313")}
    >
      {/* Identity */}
      <div className="flex items-center gap-4">
        <div className="w-12 h-12 rounded-full flex items-center justify-center text-sm font-bold overflow-hidden flex-shrink-0"
          style={{ background: "#262626", color: "#b99fff" }}>
          <span style={{ filter: "blur(6px)", userSelect: "none" }}>
            {row.candidateId.slice(0, 2).toUpperCase()}
          </span>
        </div>
        <div>
          <h5 className="font-bold text-sm" style={{ color: "#ffffff", filter: "blur(5px)", userSelect: "none" }}>
            Candidate {String.fromCharCode(64 + rank)}
          </h5>
          <p className="text-[10px] font-bold uppercase tracking-widest" style={{ color: "#adaaaa" }}>
            Human Edge Score: {row.candidate.human_edge_score}
          </p>
        </div>
      </div>

      {/* Stats + actions */}
      <div className="flex items-center gap-8 md:gap-12">
        <div className="text-center">
          <p className="text-[10px] uppercase font-bold tracking-widest mb-1" style={{ color: "#adaaaa" }}>Match</p>
          <p className="text-xl font-extrabold" style={{ fontFamily: "Syne, sans-serif", color: "#c7fff0" }}>
            {row.score}%
          </p>
        </div>
        <div className="hidden md:block text-center">
          <p className="text-[10px] uppercase font-bold tracking-widest mb-1" style={{ color: "#adaaaa" }}>Risk</p>
          <p className="text-xs font-bold uppercase"
            style={{ color: row.candidate.automation_risk === "low" ? "#c7fff0" : "#b99fff" }}>
            {row.candidate.automation_risk}
          </p>
        </div>
        <div className="flex gap-2">
          {!row.approval ? (
            <>
              <button
                onClick={() => onApprove(row.candidateId, "passed")}
                disabled={acting}
                className="p-2.5 rounded-xl transition-all active:scale-95 hover:opacity-70 disabled:opacity-50"
                style={{ background: "#262626", color: "#adaaaa" }}
                title="Pass"
              >
                <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                  <path d="M4 4l8 8M12 4l-8 8" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
                </svg>
              </button>
              <button
                onClick={() => onApprove(row.candidateId, "approved")}
                disabled={acting}
                className="px-5 py-2.5 rounded-xl font-bold text-sm transition-all active:scale-95 disabled:opacity-50"
                style={{ background: "#b99fff", color: "#1c0071" }}
              >
                {acting ? "…" : "Approve"}
              </button>
            </>
          ) : row.approval === "approved" && row.matchId && row.matchStatus === "chat_open" ? (
            <button
              onClick={() => onChat(row.matchId!)}
              className="px-5 py-2.5 rounded-xl font-bold text-sm"
              style={{ background: "#b99fff", color: "#1c0071" }}
            >
              Chat →
            </button>
          ) : (
            <span className="px-3 py-2 rounded-xl text-xs font-bold"
              style={
                row.approval === "approved"
                  ? { background: "rgba(199,255,240,0.08)", color: "#c7fff0" }
                  : { background: "rgba(255,255,255,0.04)", color: "#adaaaa" }
              }>
              {row.approval === "approved" ? "✓ Approved" : "Passed"}
            </span>
          )}
        </div>
      </div>
    </motion.div>
  );
}
