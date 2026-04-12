"use client";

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
  const rotate = useTransform(x, [-200, 200], [-12, 12]);
  const cardOpacity = useTransform(x, [-200, -80, 0, 80, 200], [0, 1, 1, 1, 0]);
  const passOpacity = useTransform(x, [-80, -20, 0], [1, 0, 0]);
  const likeOpacity = useTransform(x, [0, 20, 80], [0, 0, 1]);

  const { matched, stretch } = getMatchingSkills(job.skills, candidate.skills);
  const score = calculateCandidateScore(job, candidate);
  const matchPct = score.total;

  const formatSalary = (min?: number, max?: number) => {
    if (!min && !max) return null;
    const fmt = (n: number) => n >= 1000 ? `$${Math.round(n / 1000)}k` : `$${n}`;
    if (min && max) return `${fmt(min)} – ${fmt(max)}`;
    if (min) return `${fmt(min)}+`;
    return `Up to ${fmt(max!)}`;
  };

  const salary = formatSalary(job.salary_min, job.salary_max);
  const companyInitial = job.companyName?.[0]?.toUpperCase() ?? "?";
  const allSkills = [...matched.slice(0, 3), ...stretch.slice(0, 2)];

  const dragEnd = (_: unknown, info: { offset: { x: number } }) => {
    if (info.offset.x > 80) {
      animate(x, 500, { duration: 0.3 });
      setTimeout(() => onSwipe("right"), 150);
    } else if (info.offset.x < -80) {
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
      {/* Card stacking shadow */}
      {!isTop && (
        <div className="absolute inset-0 translate-y-4 scale-95 rounded-2xl pointer-events-none"
          style={{ background: "#262626", opacity: 0.4, border: "1px solid rgba(72,72,71,0.3)" }} />
      )}

      <div
        className="relative rounded-2xl overflow-hidden select-none"
        style={{
          background: "#1a1a1a",
          border: "1px solid rgba(72,72,71,0.5)",
          boxShadow: "0 20px 60px rgba(0,0,0,0.5), 0 0 40px rgba(185,159,255,0.06)",
          cursor: isTop ? "grab" : "default",
        }}
      >
        {/* PASS overlay */}
        <motion.div
          className="absolute inset-0 rounded-2xl z-10 pointer-events-none flex items-start justify-end p-5"
          style={{ opacity: passOpacity }}
        >
          <div className="px-4 py-1.5 rounded-xl border-2 rotate-12"
            style={{ borderColor: "#ff6e84", background: "rgba(255,110,132,0.06)" }}>
            <span className="text-base font-extrabold tracking-widest font-headline" style={{ color: "#ff6e84" }}>
              PASS
            </span>
          </div>
        </motion.div>

        {/* LIKE overlay */}
        <motion.div
          className="absolute inset-0 rounded-2xl z-10 pointer-events-none flex items-start justify-start p-5"
          style={{ opacity: likeOpacity }}
        >
          <div className="px-4 py-1.5 rounded-xl border-2 -rotate-12"
            style={{ borderColor: "#c7fff0", background: "rgba(199,255,240,0.06)" }}>
            <span className="text-base font-extrabold tracking-widest font-headline" style={{ color: "#c7fff0" }}>
              YES ✓
            </span>
          </div>
        </motion.div>

        {/* ── Visual header area (dark ambient) ── */}
        <div className="relative h-48 w-full overflow-hidden"
          style={{ background: "linear-gradient(135deg, #131313 0%, #20201f 50%, #1a1a1a 100%)" }}>
          {/* Ambient light effect */}
          <div className="absolute inset-0 pointer-events-none"
            style={{ background: "radial-gradient(ellipse at 50% 0%, rgba(185,159,255,0.15) 0%, transparent 70%)" }} />

          {/* Match badge */}
          <div className="absolute top-4 right-4 flex items-center gap-1.5 px-3 py-1.5 rounded-full font-headline font-bold text-sm"
            style={{ background: "rgba(199,255,240,0.15)", color: "#c7fff0", border: "1px solid rgba(199,255,240,0.25)", backdropFilter: "blur(8px)" }}>
            ✦ {matchPct}% Match
          </div>

          {/* Company logo — overlaps */}
          <div className="absolute -bottom-5 left-5 w-14 h-14 rounded-xl flex items-center justify-center text-white font-bold text-xl font-headline shadow-xl"
            style={{
              background: "linear-gradient(135deg, #b99fff, #9c8fff)",
              border: "2px solid rgba(255,255,255,0.1)",
              boxShadow: "0 4px 20px rgba(185,159,255,0.3)",
            }}>
            {companyInitial}
          </div>

          {/* Gradient fade to card */}
          <div className="absolute inset-0 pointer-events-none"
            style={{ background: "linear-gradient(to top, #1a1a1a 0%, rgba(26,26,26,0.3) 50%, transparent 100%)" }} />
        </div>

        {/* ── Card content ── */}
        <div className="px-5 pt-8 pb-5">
          {/* Job title + company */}
          <h2 className="text-xl font-extrabold leading-tight mb-1 font-headline">
            {job.title}
          </h2>
          <p className="text-sm font-medium mb-1" style={{ color: "#9c8fff" }}>
            {job.companyName}
          </p>

          {/* Meta: location + salary */}
          <div className="flex flex-wrap gap-3 mb-4">
            {job.location && (
              <span className="flex items-center gap-1 text-xs" style={{ color: "#adaaaa" }}>
                <svg width="11" height="11" viewBox="0 0 11 11" fill="none">
                  <path d="M5.5 1A3.5 3.5 0 002 4.5C2 7.5 5.5 10 5.5 10S9 7.5 9 4.5A3.5 3.5 0 005.5 1z"
                    stroke="rgba(173,170,170,0.5)" strokeWidth="1.2" />
                  <circle cx="5.5" cy="4.5" r="1.2" stroke="rgba(173,170,170,0.5)" strokeWidth="1.1" />
                </svg>
                {job.location}
              </span>
            )}
            {salary && (
              <span className="flex items-center gap-1 text-xs font-medium" style={{ color: "#adaaaa" }}>
                <svg width="10" height="10" viewBox="0 0 10 10" fill="none">
                  <path d="M5 .5v9M3.5 2h2a1.5 1.5 0 010 3H4a1.5 1.5 0 000 3H6.5"
                    stroke="rgba(173,170,170,0.4)" strokeWidth="1.1" strokeLinecap="round" />
                </svg>
                {salary}
              </span>
            )}
            {job.is_premium && (
              <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded-full"
                style={{ background: "rgba(251,191,36,0.1)", color: "#fbbf24", border: "1px solid rgba(251,191,36,0.2)" }}>
                Premium
              </span>
            )}
          </div>

          {/* Skill chips */}
          {allSkills.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {allSkills.map((s, i) => (
                <span
                  key={s}
                  className="text-xs font-medium px-3 py-1.5 rounded-lg"
                  style={
                    i < matched.slice(0, 3).length
                      ? { background: "rgba(185,159,255,0.12)", color: "#b99fff", border: "1px solid rgba(185,159,255,0.2)" }
                      : { background: "rgba(255,255,255,0.04)", color: "#adaaaa", border: "1px solid rgba(255,255,255,0.06)" }
                  }
                >
                  {s}
                </span>
              ))}
              {(matched.length + stretch.length) > 5 && (
                <span className="text-xs font-medium px-3 py-1.5 rounded-lg"
                  style={{ background: "rgba(255,255,255,0.04)", color: "#adaaaa", border: "1px solid rgba(255,255,255,0.06)" }}>
                  +{(matched.length + stretch.length) - 5}
                </span>
              )}
            </div>
          )}
        </div>

        {/* ── Action buttons ── */}
        {isTop && (
          <div
            className="flex items-center justify-center gap-8 px-4 py-5"
            style={{ borderTop: "1px solid rgba(255,255,255,0.05)" }}
          >
            {/* Pass */}
            <button
              onClick={() => { animate(x, -500, { duration: 0.3 }); setTimeout(() => onSwipe("left"), 150); }}
              className="w-14 h-14 rounded-full flex items-center justify-center transition-all hover:scale-110 active:scale-95"
              style={{ background: "rgba(255,110,132,0.06)", border: "1.5px solid rgba(255,110,132,0.25)" }}
            >
              <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
                <path d="M5 5L15 15M15 5L5 15" stroke="#ff6e84" strokeWidth="2" strokeLinecap="round" />
              </svg>
            </button>

            {/* Super like (star) */}
            <button
              className="w-12 h-12 rounded-full flex items-center justify-center transition-all hover:scale-110 active:scale-95"
              style={{ background: "rgba(255,255,255,0.05)", border: "1.5px solid rgba(255,255,255,0.1)" }}
            >
              <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
                <path d="M10 2l2.2 5.5H18l-4.5 3.3 1.7 5.3L10 13l-5.2 3.1 1.7-5.3L2 7.5h5.8L10 2z"
                  stroke="#c7fff0" strokeWidth="1.5" strokeLinejoin="round" />
              </svg>
            </button>

            {/* Like */}
            <button
              onClick={() => { animate(x, 500, { duration: 0.3 }); setTimeout(() => onSwipe("right"), 150); }}
              className="w-16 h-16 rounded-full flex items-center justify-center transition-all hover:scale-110 active:scale-95"
              style={{
                background: "linear-gradient(135deg, #b99fff, #ad8eff)",
                boxShadow: "0 6px 20px rgba(185,159,255,0.35)",
              }}
            >
              <svg width="22" height="22" viewBox="0 0 22 22" fill="none">
                <path d="M11 20s-9-5.5-9-11a5.5 5.5 0 0111 0 5.5 5.5 0 0111 0c0 5.5-9 11-9 11z"
                  fill="#38008d" />
              </svg>
            </button>
          </div>
        )}
      </div>
    </motion.div>
  );
}
