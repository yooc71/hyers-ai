"use client";

import { useState, useRef, useCallback, useEffect } from "react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { useAuth } from "@/hooks/useAuth";
import { doc, setDoc, serverTimestamp } from "firebase/firestore";
import { db } from "@/lib/firebase/client";
import type { CVExtraction } from "@/types";
import { calculateProfileStrength } from "@/lib/scoring";

type Step = "upload" | "extracting" | "review";

export default function CandidateOnboarding() {
  const [step, setStep] = useState<Step>("upload");
  const [isDragging, setIsDragging] = useState(false);
  const [fileName, setFileName] = useState<string | null>(null);
  const [extraction, setExtraction] = useState<(CVExtraction & { cv_url?: string }) | null>(null);
  const [skills, setSkills] = useState<string[]>([]);
  const [newSkill, setNewSkill] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!authLoading && !user) router.replace("/login");
  }, [authLoading, user, router]);

  const processFile = useCallback(async (file: File) => {
    if (!user) return;
    setError(null);
    setFileName(file.name);
    setStep("extracting");

    try {
      const buffer = await file.arrayBuffer();
      const bytes = new Uint8Array(buffer);
      let binary = "";
      const chunkSize = 8192;
      for (let i = 0; i < bytes.length; i += chunkSize) {
        binary += String.fromCharCode(...Array.from(bytes.subarray(i, i + chunkSize)));
      }
      const base64 = btoa(binary);
      const mediaType = file.type === "application/pdf" ? "application/pdf" : "text/plain";

      const res = await fetch("/api/cv/parse", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ fileContent: base64, mediaType }),
      });

      if (!res.ok) throw new Error("Extraction failed");
      const data = await res.json() as CVExtraction;
      setExtraction({ ...data, cv_url: "" });
      setSkills(data.skills);
      setStep("review");
    } catch (err) {
      console.error(err);
      setError("Failed to extract CV. Please try again.");
      setStep("upload");
    }
  }, [user]);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files[0];
    if (file) processFile(file);
  }, [processFile]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) processFile(file);
  };

  const removeSkill = (skill: string) => setSkills(s => s.filter(x => x !== skill));

  const addSkill = () => {
    const trimmed = newSkill.trim();
    if (trimmed && !skills.includes(trimmed)) {
      setSkills(s => [...s, trimmed]);
      setNewSkill("");
    }
  };

  const handleSave = async () => {
    if (!user || !extraction) return;
    setIsSaving(true);
    try {
      await setDoc(doc(db, "candidates", user.uid), {
        userId: user.uid,
        cv_url: extraction.cv_url ?? "",
        skills,
        experience_summary: extraction.experience_summary,
        human_edge_score: extraction.human_edge_score,
        automation_risk: extraction.automation_risk,
        profile_strength: calculateProfileStrength({
          cv_url: extraction.cv_url,
          skills,
          experience_summary: extraction.experience_summary,
          human_edge_score: extraction.human_edge_score,
        }),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      router.push("/candidate/swipe");
    } catch (err) {
      console.error(err);
      setError("Failed to save profile. Please try again.");
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0e0e0e] font-body relative overflow-hidden">
      {/* Ambient glow orbs */}
      <div className="fixed inset-0 pointer-events-none -z-10 overflow-hidden">
        <div className="absolute -top-[20%] -left-[10%] w-[60%] h-[60%] rounded-full opacity-60"
          style={{ background: "radial-gradient(circle, rgba(185,159,255,0.06) 0%, transparent 70%)" }} />
        <div className="absolute top-[40%] -right-[15%] w-[50%] h-[50%] rounded-full opacity-60"
          style={{ background: "radial-gradient(circle, rgba(156,143,255,0.05) 0%, transparent 70%)" }} />
        <div className="absolute bottom-0 left-[20%] w-[40%] h-[40%] rounded-full opacity-60"
          style={{ background: "radial-gradient(circle, rgba(199,255,240,0.04) 0%, transparent 70%)" }} />
      </div>

      {/* Top bar */}
      <header className="fixed top-0 w-full z-50 flex items-center justify-between px-6 h-16"
        style={{ background: "rgba(14,14,14,0.9)", backdropFilter: "blur(20px)", borderBottom: "1px solid rgba(255,255,255,0.04)" }}>
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-lg flex items-center justify-center text-white text-xs font-bold font-headline"
            style={{ background: "linear-gradient(135deg, #b99fff, #ad8eff)" }}>
            H
          </div>
          <span className="text-sm font-bold tracking-tight font-headline" style={{ color: "#b99fff" }}>
            hyers<span style={{ color: "#c7fff0" }}>.ai</span>
          </span>
        </div>
        <span className="text-[10px] font-medium uppercase tracking-widest px-3 py-1 rounded-full"
          style={{ background: "rgba(185,159,255,0.08)", color: "#b99fff", border: "1px solid rgba(185,159,255,0.15)" }}>
          Profile Setup
        </span>
      </header>

      <main className="pt-20 pb-32 px-5 max-w-lg mx-auto">
        <AnimatePresence mode="wait">

          {/* ── UPLOAD STEP ─────────────────────────────────────── */}
          {step === "upload" && (
            <motion.div key="upload"
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -24 }}
              transition={{ duration: 0.35 }}
            >
              {/* Hero headline */}
              <section className="mt-8 mb-10">
                <h1 className="font-headline text-5xl font-extrabold tracking-tight leading-none mb-4"
                  style={{ color: "#ffffff" }}>
                  Unveil Your{" "}
                  <span className="italic" style={{ color: "#b99fff" }}>Edge.</span>
                </h1>
                <p className="text-base leading-relaxed" style={{ color: "#adaaaa" }}>
                  We don&apos;t just scan resumes. We decode talent. Upload your CV to start your high-fidelity skill validation journey.
                </p>
              </section>

              {/* Upload card */}
              <div className="rounded-3xl p-7 mb-5 relative overflow-hidden"
                style={{ background: "#1a1a1a", border: "1px solid rgba(255,255,255,0.04)" }}>
                <div className="flex items-center justify-between mb-6">
                  <h2 className="font-headline text-xl font-bold">Upload CV</h2>
                  <span className="text-[10px] uppercase tracking-widest px-3 py-1 rounded-full"
                    style={{ background: "#262626", color: "#adaaaa" }}>
                    PDF / DOCX
                  </span>
                </div>

                {/* Drop zone */}
                <div
                  onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
                  onDragLeave={() => setIsDragging(false)}
                  onDrop={handleDrop}
                  onClick={() => fileInputRef.current?.click()}
                  className="rounded-2xl p-10 flex flex-col items-center justify-center text-center cursor-pointer transition-all"
                  style={{
                    border: isDragging
                      ? "2px dashed rgba(185,159,255,0.6)"
                      : "2px dashed rgba(72,72,71,0.4)",
                    background: isDragging ? "rgba(185,159,255,0.05)" : "transparent",
                  }}
                >
                  <input ref={fileInputRef} type="file" accept=".pdf,.doc,.docx,.txt"
                    onChange={handleFileChange} className="hidden" />
                  <div className="w-14 h-14 rounded-full flex items-center justify-center mb-4"
                    style={{ background: "rgba(185,159,255,0.1)" }}>
                    <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
                      <path d="M12 15V3M12 3L8 7M12 3L16 7"
                        stroke={isDragging ? "#b99fff" : "#adaaaa"}
                        strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                      <path d="M4 17V19C4 20.1046 4.89543 21 6 21H18C19.1046 21 20 20.1046 20 19V17"
                        stroke={isDragging ? "#b99fff" : "#adaaaa"}
                        strokeWidth="1.5" strokeLinecap="round" />
                    </svg>
                  </div>
                  <p className="font-semibold text-sm mb-1" style={{ color: isDragging ? "#b99fff" : "#ffffff" }}>
                    Drag and drop your file here
                  </p>
                  <p className="text-xs" style={{ color: "#adaaaa" }}>
                    or tap to browse files on your device
                  </p>
                </div>
              </div>

              {/* LinkedIn tip */}
              <div className="rounded-2xl px-5 py-4 flex gap-4 items-start"
                style={{ background: "rgba(10,102,194,0.08)", border: "1px solid rgba(10,102,194,0.2)" }}>
                <div className="flex-shrink-0 w-8 h-8 rounded-lg flex items-center justify-center mt-0.5"
                  style={{ background: "rgba(10,102,194,0.15)" }}>
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="#0a66c2">
                    <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433a2.062 2.062 0 01-2.063-2.065 2.064 2.064 0 112.063 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z"/>
                  </svg>
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold mb-1" style={{ color: "#5b9bd5" }}>
                    Have a LinkedIn profile?
                  </p>
                  <p className="text-xs leading-relaxed" style={{ color: "#adaaaa" }}>
                    Export it as a PDF and upload it here. On LinkedIn: go to your profile → <span style={{ color: "#ffffff" }}>More → Save to PDF</span> — then drag it into the box above.
                  </p>
                </div>
              </div>

              {error && (
                <p className="text-sm text-center px-4 py-3 rounded-2xl mb-4"
                  style={{ color: "#ff6e84", background: "rgba(255,110,132,0.08)", border: "1px solid rgba(255,110,132,0.15)" }}>
                  {error}
                </p>
              )}
            </motion.div>
          )}

          {/* ── EXTRACTING STEP ──────────────────────────────────── */}
          {step === "extracting" && (
            <motion.div key="extracting"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="flex flex-col items-center justify-center min-h-[70vh] text-center"
            >
              {/* Animated conic ring */}
              <div className="relative w-32 h-32 mb-8">
                <svg className="w-32 h-32 -rotate-90" viewBox="0 0 128 128">
                  <circle cx="64" cy="64" r="56" fill="none"
                    stroke="rgba(185,159,255,0.1)" strokeWidth="6" />
                  <motion.circle
                    cx="64" cy="64" r="56"
                    fill="none" stroke="#b99fff" strokeWidth="6" strokeLinecap="round"
                    strokeDasharray="351.9"
                    initial={{ strokeDashoffset: 351.9 }}
                    animate={{ strokeDashoffset: 0 }}
                    transition={{ duration: 3, ease: "easeInOut", repeat: Infinity }}
                    style={{ filter: "drop-shadow(0 0 8px rgba(185,159,255,0.5))" }}
                  />
                </svg>
                <div className="absolute inset-0 flex items-center justify-center text-2xl">✦</div>
              </div>

              <h2 className="font-headline text-2xl font-bold mb-2">Analysing your CV</h2>
              <p style={{ color: "#adaaaa" }}>
                Extracting skills, experience &amp; Human Edge score…
              </p>
              {fileName && (
                <p className="mt-4 text-xs px-4 py-2 rounded-full"
                  style={{ background: "#1a1a1a", color: "#adaaaa", border: "1px solid rgba(255,255,255,0.06)" }}>
                  {fileName}
                </p>
              )}
            </motion.div>
          )}

          {/* ── REVIEW STEP ──────────────────────────────────────── */}
          {step === "review" && extraction && (
            <motion.div key="review"
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.4 }}
              className="space-y-5"
            >
              <section className="mt-8 mb-8">
                <h1 className="font-headline text-4xl font-extrabold tracking-tight leading-none mb-3"
                  style={{ color: "#ffffff" }}>
                  Unveil Your{" "}
                  <span className="italic" style={{ color: "#b99fff" }}>Edge.</span>
                </h1>
                <p className="text-sm" style={{ color: "#adaaaa" }}>
                  AI extracted these from your CV. Edit anything that looks off.
                </p>
              </section>

              {/* Human Edge Score */}
              <div className="rounded-3xl p-7 relative overflow-hidden"
                style={{ background: "#20201f", border: "1px solid rgba(185,159,255,0.08)" }}>
                <div className="absolute top-0 right-0 w-32 h-32 rounded-full blur-[60px]"
                  style={{ background: "rgba(185,159,255,0.08)" }} />
                <div className="relative flex flex-col items-center">
                  <p className="text-[10px] uppercase tracking-[0.2em] mb-6"
                    style={{ color: "#adaaaa" }}>
                    Human Edge Score
                  </p>

                  {/* Conic score ring */}
                  <div className="relative w-44 h-44 flex items-center justify-center mb-6">
                    <div className="absolute inset-0 rounded-full"
                      style={{ background: "#262626", opacity: 0.3 }} />
                    <div className="absolute inset-0 rounded-full"
                      style={{
                        background: `conic-gradient(from -90deg, #c7fff0 0%, #c7fff0 ${extraction.human_edge_score}%, #262626 ${extraction.human_edge_score}%, #262626 100%)`,
                      }} />
                    <div className="absolute inset-3 rounded-full flex flex-col items-center justify-center"
                      style={{ background: "#20201f" }}>
                      <span className="font-headline text-5xl font-black" style={{ color: "#c7fff0" }}>
                        {extraction.human_edge_score}
                      </span>
                      <span className="text-[10px] uppercase tracking-widest font-bold" style={{ color: "#adaaaa" }}>
                        Validated
                      </span>
                    </div>
                  </div>

                  {extraction.experience_summary && (
                    <p className="text-sm text-center italic mb-5 px-2" style={{ color: "#ffffff" }}>
                      &ldquo;{extraction.experience_summary.slice(0, 120)}…&rdquo;
                    </p>
                  )}

                  {/* Automation Risk */}
                  <div className="flex items-center gap-2 px-4 py-2 rounded-full"
                    style={{ background: "rgba(199,255,240,0.08)", border: "1px solid rgba(199,255,240,0.15)" }}>
                    <div className="w-2 h-2 rounded-full" style={{ background: "#c7fff0" }} />
                    <span className="text-[10px] font-bold uppercase tracking-widest" style={{ color: "#c7fff0" }}>
                      Automation Risk: {extraction.automation_risk}
                    </span>
                  </div>
                </div>
              </div>

              {/* Extracted Skills */}
              <div className="rounded-3xl p-7"
                style={{ background: "#1a1a1a", border: "1px solid rgba(255,255,255,0.04)" }}>
                <div className="flex items-center justify-between mb-5">
                  <h3 className="font-headline text-lg font-bold">Extracted Skills</h3>
                  <span className="text-[10px] uppercase tracking-wider" style={{ color: "#adaaaa" }}>
                    {skills.length} IDENTIFIED
                  </span>
                </div>
                <div className="flex flex-wrap gap-2 mb-5">
                  {skills.map((skill) => (
                    <motion.button
                      key={skill}
                      initial={{ scale: 0.8, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      onClick={() => removeSkill(skill)}
                      className="px-4 py-2 rounded-lg text-sm font-medium transition-colors group flex items-center gap-1"
                      style={{ background: "#262626", color: "#ffffff" }}
                    >
                      {skill}
                      <span className="opacity-0 group-hover:opacity-60 transition-opacity text-xs ml-0.5">×</span>
                    </motion.button>
                  ))}
                  <button
                    onClick={() => fileInputRef.current?.click()}
                    className="px-4 py-2 rounded-lg text-sm font-medium flex items-center gap-1 transition-all"
                    style={{
                      border: "1px dashed rgba(72,72,71,0.6)",
                      color: "#adaaaa",
                      background: "transparent",
                    }}
                  >
                    + Add Skill
                  </button>
                </div>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={newSkill}
                    onChange={(e) => setNewSkill(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && addSkill()}
                    placeholder="Add a skill…"
                    className="flex-1 px-4 py-3 rounded-xl text-sm input-hyers"
                  />
                  <button
                    onClick={addSkill}
                    className="px-5 py-3 rounded-xl text-sm font-semibold transition-all"
                    style={{ background: "rgba(185,159,255,0.15)", color: "#b99fff", border: "1px solid rgba(185,159,255,0.2)" }}
                  >
                    Add
                  </button>
                </div>
              </div>

              {/* AI Experience Summary */}
              <div className="rounded-3xl p-7"
                style={{ background: "#131313", border: "1px solid rgba(255,255,255,0.04)" }}>
                <h3 className="font-headline text-lg font-bold mb-4 flex items-center gap-2">
                  <span style={{ color: "#b99fff" }}>✦</span>
                  AI Experience Summary
                </h3>
                <p className="text-sm leading-relaxed" style={{ color: "#adaaaa" }}>
                  {extraction.experience_summary}
                </p>
              </div>

              {error && (
                <p className="text-sm px-4 py-3 rounded-2xl"
                  style={{ color: "#ff6e84", background: "rgba(255,110,132,0.08)", border: "1px solid rgba(255,110,132,0.15)" }}>
                  {error}
                </p>
              )}

              {/* CTA */}
              <div className="pt-2 pb-4">
                <button
                  onClick={handleSave}
                  disabled={isSaving || skills.length === 0}
                  className="w-full py-5 rounded-2xl font-headline text-lg font-bold transition-all disabled:opacity-50 flex items-center justify-center gap-3 active:scale-[0.97]"
                  style={{
                    background: "linear-gradient(135deg, #b99fff, #ad8eff)",
                    color: "#38008d",
                    boxShadow: "0 8px 32px rgba(185,159,255,0.25)",
                  }}
                >
                  {isSaving ? "Saving…" : "Edit & Confirm Profile"}
                  {!isSaving && (
                    <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
                      <path d="M4 10h12M12 6l4 4-4 4" stroke="#38008d" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  )}
                </button>
                <p className="text-center text-[11px] mt-4 px-6" style={{ color: "#adaaaa" }}>
                  By confirming, you agree to our Skill Validation terms and allow Hyers.ai to curate your professional identity.
                </p>
              </div>
            </motion.div>
          )}

        </AnimatePresence>
      </main>
    </div>
  );
}
