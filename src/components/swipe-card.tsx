"use client";

import { useRef } from "react";
import { motion, useMotionValue, useTransform, animate } from "framer-motion";
import type { Job, Candidate } from "@/types";
import { getMatchingSkills, calculateCandidateScore } from "@/lib/scoring";

interface SwipeCardProps {
  job: Job;
  candidate: Candidate;
  onSwipe: (direction: "left" | "right") => void;
  isTop: boolean;
}

export function SwipeCard({ job, candidate, onSwipe, isTop }: SwipeCardProps) {
  const x = useMotionValue(0);
  const rotate = useTransform(x, [-200, 200], [-18, 18]);
  const cardOpacity = useTransform(x, [-200, -80, 0, 80, 200], [0, 1, 1, 1, 0]);

  // Overlay colors
  const passOpacity = useTransform(x, [-80, -20, 0], [1, 0, 0]);
  const likeOpacity = useTransform(x, [0, 20, 80], [0, 0, 1]);

  const { matched, stretch } = getMatchingSkills(job.skills, candidate.skills);
  const score = calculateCandidateScore(job, candidate);

  const whyFit = matched.length > 0
    ? `${matched.length} of your skills match directly — including ${matched.slice(0, 2).join(", ")}${matched.length > 2 ? " and more" : ""}.`
    : stretch.length > 0
    ? `${stretch.length} stretch skills you're close to — a strong growth move.`
    : "New territory — explore your potential here.";

  const formatSalary = (min?: number, max?: number) => {
    if (!min && !max) return null;
    const fmt = (n: number) => n >= 1000 ? `$${Math.round(n / 1000)}k` : `$${n}`;
    if (min && max) return `${fmt(min)} – ${fmt(max)}`;
    if (min) return `${fmt(min)}+`;
    return `Up to ${fmt(max!)}`;
  };

  const salary = formatSalary(job.salary_min, job.salary_max);

  const seniorityLabel: Record<string, string> = {
    junior: "Junior",
    mid: "Mid-level",
    senior: "Senior",
    lead: "Lead",
  };

  const dragEnd = (_: unknown, info: { offset: { x: number } }) => {
    const threshold = 80;
    if (info.offset.x > threshold) {
      animate(x, 500, { duration: 0.3 });
      setTimeout(() => onSwipe("right"), 150);
    } else if (info.offset.x < -threshold) {
      animate(x, -500, { duration: 0.3 });
      setTimeout(() => onSwipe("left"), 150);
    } else {
      animate(x, 0, { type: "spring", stiffness: 300, damping: 20 });
    }
  };

  return (
    <motion.div
      className="absolute w-full"
      style={{ x, rotate, opacity: cardOpacity }}
      drag={isTop ? "x" : false}
      dragConstraints={{ left: 0, right: 0 }}
      dragElastic={0.8}
      onDragEnd={dragEnd}
      whileTap={isTop ? { cursor: "grabbing" } : undefined}
    >
      <div className="swipe-card rounded-3xl overflow-hidden select-none"
        style={{ cursor: isTop ? "grab" : "default" }}>

        {/* Pass overlay */}
        <motion.div
          className="absolute inset-0 rounded-3xl z-10 flex items-center justify-center pointer-events-none"
          style={{ opacity: passOpacity, background: "rgba(244,63,94,0.08)", border: "2px solid rgba(244,63,94,0.4)" }}
        >
          <span className="text-3xl font-bold tracking-widest" style={{ color: "#F43F5E", fontFamily: "Syne, sans-serif" }}>PASS</span>
        </motion.div>

        {/* Like overlay */}
        <motion.div
          className="absolute inset-0 rounded-3xl z-10 flex items-center justify-center pointer-events-none"
          style={{ opacity: likeOpacity, background: "rgba(99,102,241,0.08)", border: "2px solid rgba(99,102,241,0.4)" }}
        >
          <span className="text-3xl font-bold tracking-widest" style={{ color: "#818CF8", fontFamily: "Syne, sans-serif" }}>YES</span>
        </motion.div>

        {/* Card content */}
        <div className="p-5 pb-4">

          {/* Header: company + match score */}
          <div className="flex items-start justify-between mb-3">
            <div>
              <div className="flex items-center gap-1.5 mb-1">
                <span className="text-xs font-medium" style={{ color: "var(--text-muted)" }}>
                  {job.companyName}
                </span>
                <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
                  <circle cx="6" cy="6" r="6" fill="rgba(16,185,129,0.15)" />
                  <path d="M3.5 6L5 7.5L8.5 4" stroke="#10B981" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round"/>
                </svg>
              </div>
              <h2 className="text-lg font-bold leading-tight" style={{ fontFamily: "Syne, sans-serif", color: "var(--text-primary)" }}>
                {job.title}
              </h2>
              <span className="text-xs px-2 py-0.5 rounded-full mt-1 inline-block"
                style={{ background: "rgba(99,102,241,0.12)", color: "#818CF8", border: "1px solid rgba(99,102,241,0.2)" }}>
                {seniorityLabel[job.seniority] ?? job.seniority}
              </span>
            </div>

            {/* Match score ring */}
            <div className="flex-shrink-0 relative w-12 h-12">
              <svg className="w-12 h-12 -rotate-90" viewBox="0 0 48 48">
                <circle cx="24" cy="24" r="19" fill="none" stroke="rgba(99,102,241,0.15)" strokeWidth="3" />
                <circle
                  cx="24" cy="24" r="19"
                  fill="none" stroke="#6366F1" strokeWidth="3" strokeLinecap="round"
                  strokeDasharray={`${2 * Math.PI * 19}`}
                  strokeDashoffset={`${2 * Math.PI * 19 * (1 - score.total / 100)}`}
                  style={{ transition: "stroke-dashoffset 0.5s ease" }}
                />
              </svg>
              <div className="absolute inset-0 flex items-center justify-center text-xs font-bold"
                style={{ color: "#818CF8" }}>
                {score.total}
              </div>
            </div>
          </div>

          {/* Divider */}
          <div style={{ height: "1px", background: "rgba(255,255,255,0.06)", margin: "12px 0" }} />

          {/* Why this fits */}
          <div className="mb-3">
            <div className="flex items-center gap-1.5 mb-1.5">
              <span style={{ color: "#818CF8", fontSize: "10px" }}>✦</span>
              <span className="text-xs font-semibold" style={{ color: "#818CF8" }}>Why this fits you</span>
            </div>
            <p className="text-sm leading-relaxed" style={{ color: "var(--text-secondary)" }}>
              {whyFit}
            </p>
          </div>

          {/* Divider */}
          <div style={{ height: "1px", background: "rgba(255,255,255,0.06)", margin: "12px 0" }} />

          {/* Skills */}
          <div className="mb-3">
            <div className="text-xs font-medium mb-2" style={{ color: "var(--text-muted)" }}>Skills</div>
            <div className="flex flex-wrap gap-1.5">
              {matched.slice(0, 4).map((s) => (
                <span key={s} className="chip-matched px-2.5 py-1 rounded-full text-xs font-medium">
                  {s}
                </span>
              ))}
              {stretch.slice(0, 3).map((s) => (
                <span key={s} className="chip-stretch px-2.5 py-1 rounded-full text-xs">
                  {s}
                </span>
              ))}
              {(matched.length + stretch.length) > 7 && (
                <span className="chip-stretch px-2.5 py-1 rounded-full text-xs">
                  +{(matched.length + stretch.length) - 7} more
                </span>
              )}
            </div>
          </div>

          {/* Divider */}
          <div style={{ height: "1px", background: "rgba(255,255,255,0.06)", margin: "12px 0" }} />

          {/* Salary + team vibe */}
          <div className="flex items-center gap-3 mb-3">
            {salary && (
              <div className="flex items-center gap-1.5">
                <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
                  <path d="M6 1v10M4 3h3.5a1.5 1.5 0 010 3H4.5a1.5 1.5 0 010 3H8" stroke="rgba(255,255,255,0.3)" strokeWidth="1.2" strokeLinecap="round"/>
                </svg>
                <span className="text-sm font-medium" style={{ color: "var(--text-secondary)", filter: "blur(4px)", userSelect: "none" }}>
                  {salary}
                </span>
              </div>
            )}
            {job.team_vibe && (
              <div className="flex items-center gap-1.5">
                <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
                  <circle cx="4" cy="4" r="2" stroke="rgba(255,255,255,0.3)" strokeWidth="1.2"/>
                  <circle cx="8" cy="4" r="2" stroke="rgba(255,255,255,0.3)" strokeWidth="1.2"/>
                  <path d="M1 10c0-2 1.3-3 3-3h4c1.7 0 3 1 3 3" stroke="rgba(255,255,255,0.3)" strokeWidth="1.2" strokeLinecap="round"/>
                </svg>
                <span className="text-xs" style={{ color: "var(--text-muted)" }}>{job.team_vibe}</span>
              </div>
            )}
          </div>
        </div>

        {/* Action bar */}
        {isTop && (
          <div className="flex items-center justify-around px-4 py-4"
            style={{ borderTop: "1px solid rgba(255,255,255,0.05)" }}>
            <button
              onClick={() => { animate(x, -500, { duration: 0.3 }); setTimeout(() => onSwipe("left"), 150); }}
              className="w-12 h-12 rounded-full flex items-center justify-center transition-all hover:scale-110 active:scale-95"
              style={{ background: "rgba(244,63,94,0.1)", border: "1px solid rgba(244,63,94,0.25)" }}
            >
              <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
                <path d="M4 4L14 14M14 4L4 14" stroke="#F43F5E" strokeWidth="2" strokeLinecap="round"/>
              </svg>
            </button>

            <button
              className="w-10 h-10 rounded-full flex items-center justify-center transition-all hover:scale-110 active:scale-95"
              style={{ background: "rgba(255,255,255,0.05)", border: "1px solid rgba(255,255,255,0.08)" }}
            >
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                <path d="M8 3V13M3 8H13" stroke="rgba(255,255,255,0.3)" strokeWidth="1.5" strokeLinecap="round"/>
              </svg>
            </button>

            <button
              onClick={() => { animate(x, 500, { duration: 0.3 }); setTimeout(() => onSwipe("right"), 150); }}
              className="w-12 h-12 rounded-full flex items-center justify-center transition-all hover:scale-110 active:scale-95"
              style={{ background: "rgba(99,102,241,0.15)", border: "1px solid rgba(99,102,241,0.3)" }}
            >
              <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
                <path d="M3 9c0-3.3 2.7-6 6-6 2 0 3.8 1 4.9 2.5" stroke="#818CF8" strokeWidth="2" strokeLinecap="round"/>
                <path d="M15 9c0 3.3-2.7 6-6 6-2 0-3.8-1-4.9-2.5" stroke="#818CF8" strokeWidth="2" strokeLinecap="round"/>
                <path d="M9 3.5L11.5 2.5 11 6" stroke="#818CF8" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                <path d="M9 14.5L6.5 15.5 7 12" stroke="#818CF8" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
              </svg>
            </button>
          </div>
        )}
      </div>
    </motion.div>
  );
}
