"use client";

import { useState, useRef, useCallback } from "react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { useAuth } from "@/hooks/useAuth";
import { doc, setDoc, serverTimestamp } from "firebase/firestore";
import { ref, uploadBytes, getDownloadURL } from "firebase/storage";
import { db, storage } from "@/lib/firebase/client";
import type { CVExtraction } from "@/types";
import { calculateProfileStrength } from "@/lib/scoring";

type Step = "upload" | "extracting" | "review";

export default function CandidateOnboarding() {
  const [step, setStep] = useState<Step>("upload");
  const [isDragging, setIsDragging] = useState(false);
  const [extraction, setExtraction] = useState<(CVExtraction & { cv_url?: string }) | null>(null);
  const [skills, setSkills] = useState<string[]>([]);
  const [newSkill, setNewSkill] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { user } = useAuth();
  const router = useRouter();

  const processFile = useCallback(async (file: File) => {
    if (!user) return;
    setError(null);
    setStep("extracting");

    try {
      const buffer = await file.arrayBuffer();
      const bytes = new Uint8Array(buffer);
      // Chunk to avoid call stack overflow for large files
      let binary = "";
      const chunkSize = 8192;
      for (let i = 0; i < bytes.length; i += chunkSize) {
        binary += String.fromCharCode(...Array.from(bytes.subarray(i, i + chunkSize)));
      }
      const base64 = btoa(binary);
      const mediaType = file.type === "application/pdf" ? "application/pdf" : "text/plain";

      // Upload to Firebase Storage
      const storageRef = ref(storage, `cvs/${user.uid}/cv`);
      await uploadBytes(storageRef, bytes, { contentType: file.type });
      const cv_url = await getDownloadURL(storageRef);

      // Extract via Claude API route
      const res = await fetch("/api/cv/parse", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ fileContent: base64, mediaType }),
      });

      if (!res.ok) throw new Error("Extraction failed");
      const data = await res.json() as CVExtraction;

      setExtraction({ ...data, cv_url });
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
    <div className="min-h-screen bg-mesh flex items-center justify-center px-4 py-12">
      <div className="fixed inset-0 pointer-events-none overflow-hidden">
        <div className="absolute top-[-20%] left-[-10%] w-[600px] h-[600px] rounded-full"
          style={{ background: "radial-gradient(circle, rgba(99,102,241,0.08) 0%, transparent 70%)" }} />
      </div>

      <div className="w-full max-w-[500px]">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center mb-10"
        >
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-medium mb-4"
            style={{ background: "rgba(99,102,241,0.1)", border: "1px solid rgba(99,102,241,0.2)", color: "#818CF8" }}>
            Profile Setup
          </div>
          <h1 className="text-2xl font-bold mb-2" style={{ fontFamily: "Syne, sans-serif" }}>
            {step === "review" ? "Confirm your skills" : "Import your CV"}
          </h1>
          <p className="text-sm" style={{ color: "var(--text-secondary)" }}>
            {step === "review"
              ? "AI extracted these from your CV. Edit anything that looks off."
              : "Upload your CV — AI will extract your skills in seconds."}
          </p>
        </motion.div>

        <AnimatePresence mode="wait">
          {step === "upload" && (
            <motion.div
              key="upload"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              transition={{ duration: 0.3 }}
            >
              {/* Drop zone */}
              <div
                onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
                onDragLeave={() => setIsDragging(false)}
                onDrop={handleDrop}
                onClick={() => fileInputRef.current?.click()}
                className="relative cursor-pointer rounded-2xl p-12 text-center transition-all duration-200"
                style={{
                  background: isDragging ? "rgba(99,102,241,0.08)" : "rgba(255,255,255,0.02)",
                  border: isDragging
                    ? "2px dashed rgba(99,102,241,0.5)"
                    : "2px dashed rgba(255,255,255,0.1)",
                }}
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".pdf,.doc,.docx,.txt"
                  onChange={handleFileChange}
                  className="hidden"
                />
                <div className="w-14 h-14 rounded-2xl mx-auto mb-4 flex items-center justify-center"
                  style={{
                    background: isDragging ? "rgba(99,102,241,0.2)" : "rgba(255,255,255,0.05)",
                    border: "1px solid rgba(255,255,255,0.08)",
                  }}>
                  <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
                    <path d="M12 15V3M12 3L8 7M12 3L16 7"
                      stroke={isDragging ? "#818CF8" : "rgba(255,255,255,0.4)"}
                      strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                    <path d="M4 17V19C4 20.1046 4.89543 21 6 21H18C19.1046 21 20 20.1046 20 19V17"
                      stroke={isDragging ? "#818CF8" : "rgba(255,255,255,0.4)"}
                      strokeWidth="1.5" strokeLinecap="round"/>
                  </svg>
                </div>
                <p className="font-medium text-sm mb-1"
                  style={{ color: isDragging ? "#818CF8" : "var(--text-secondary)" }}>
                  {isDragging ? "Drop it here" : "Drop your CV here"}
                </p>
                <p className="text-xs" style={{ color: "var(--text-muted)" }}>
                  PDF, DOC, or TXT — Max 10MB
                </p>
              </div>

              <div className="flex items-center gap-4 my-4">
                <div className="flex-1" style={{ borderTop: "1px solid rgba(255,255,255,0.07)" }} />
                <span className="text-xs" style={{ color: "var(--text-muted)" }}>or</span>
                <div className="flex-1" style={{ borderTop: "1px solid rgba(255,255,255,0.07)" }} />
              </div>

              <button
                onClick={() => fileInputRef.current?.click()}
                className="w-full py-3 rounded-xl text-sm font-medium transition-all hover:bg-white/5"
                style={{ border: "1px solid rgba(255,255,255,0.1)", color: "var(--text-secondary)" }}
              >
                Browse files
              </button>

              {error && (
                <p className="mt-4 text-sm text-center px-3 py-2 rounded-lg"
                  style={{ color: "#F87171", background: "rgba(248,113,113,0.08)", border: "1px solid rgba(248,113,113,0.15)" }}>
                  {error}
                </p>
              )}
            </motion.div>
          )}

          {step === "extracting" && (
            <motion.div
              key="extracting"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="text-center py-16"
            >
              <div className="w-16 h-16 mx-auto mb-6 relative">
                <svg className="w-16 h-16 -rotate-90" viewBox="0 0 64 64">
                  <circle cx="32" cy="32" r="28" fill="none" stroke="rgba(99,102,241,0.15)" strokeWidth="3" />
                  <motion.circle
                    cx="32" cy="32" r="28"
                    fill="none" stroke="#6366F1" strokeWidth="3" strokeLinecap="round"
                    strokeDasharray="175.9"
                    initial={{ strokeDashoffset: 175.9 }}
                    animate={{ strokeDashoffset: 0 }}
                    transition={{ duration: 3, ease: "easeInOut", repeat: Infinity }}
                  />
                </svg>
                <div className="absolute inset-0 flex items-center justify-center text-lg">✦</div>
              </div>
              <p className="font-semibold mb-1" style={{ fontFamily: "Syne, sans-serif" }}>
                Analysing your CV
              </p>
              <p className="text-sm" style={{ color: "var(--text-muted)" }}>
                Extracting skills, experience, and Human Edge score…
              </p>
            </motion.div>
          )}

          {step === "review" && extraction && (
            <motion.div
              key="review"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.4 }}
              className="space-y-4"
            >
              {/* Human Edge Score */}
              <div className="glass rounded-2xl p-5 flex items-center gap-4">
                <HumanEdgeRing score={extraction.human_edge_score} />
                <div className="flex-1">
                  <div className="text-xs font-medium mb-0.5" style={{ color: "var(--text-muted)" }}>
                    Human Edge Score
                  </div>
                  <div className="font-bold text-xl mb-1" style={{ fontFamily: "Syne, sans-serif", color: "#F59E0B" }}>
                    {extraction.human_edge_score}
                    <span className="text-sm font-normal ml-1" style={{ color: "var(--text-muted)" }}>/100</span>
                  </div>
                  <div className="text-xs" style={{ color: "var(--text-secondary)" }}>
                    Automation risk:{" "}
                    <span style={{
                      color: extraction.automation_risk === "low" ? "#10B981"
                        : extraction.automation_risk === "medium" ? "#F59E0B" : "#F43F5E",
                    }}>
                      {extraction.automation_risk}
                    </span>
                  </div>
                </div>
              </div>

              {/* Experience summary */}
              <div className="glass rounded-2xl p-5">
                <div className="text-xs font-medium mb-2" style={{ color: "var(--text-muted)" }}>
                  Experience Summary
                </div>
                <p className="text-sm leading-relaxed" style={{ color: "var(--text-secondary)" }}>
                  {extraction.experience_summary}
                </p>
              </div>

              {/* Skills */}
              <div className="glass rounded-2xl p-5">
                <div className="flex items-center justify-between mb-3">
                  <div className="text-xs font-medium" style={{ color: "var(--text-muted)" }}>
                    Your Skills
                  </div>
                  <span className="px-2 py-0.5 rounded text-xs"
                    style={{ background: "rgba(99,102,241,0.15)", color: "#818CF8" }}>
                    {skills.length}
                  </span>
                </div>
                <div className="flex flex-wrap gap-2 mb-4">
                  {skills.map((skill) => (
                    <motion.button
                      key={skill}
                      initial={{ scale: 0.8, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      onClick={() => removeSkill(skill)}
                      className="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium chip-matched transition-all hover:opacity-70 group"
                    >
                      {skill}
                      <span className="opacity-0 group-hover:opacity-100 transition-opacity text-xs">×</span>
                    </motion.button>
                  ))}
                </div>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={newSkill}
                    onChange={(e) => setNewSkill(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && addSkill()}
                    placeholder="Add a skill…"
                    className="input-hyers flex-1 px-3 py-2 rounded-xl text-sm"
                  />
                  <button
                    onClick={addSkill}
                    className="px-4 py-2 rounded-xl text-sm font-medium transition-all hover:opacity-80"
                    style={{ background: "rgba(99,102,241,0.15)", color: "#818CF8", border: "1px solid rgba(99,102,241,0.25)" }}
                  >
                    Add
                  </button>
                </div>
              </div>

              {error && (
                <p className="text-sm px-3 py-2 rounded-lg"
                  style={{ color: "#F87171", background: "rgba(248,113,113,0.08)", border: "1px solid rgba(248,113,113,0.15)" }}>
                  {error}
                </p>
              )}

              <button
                onClick={handleSave}
                disabled={isSaving || skills.length === 0}
                className="w-full py-3.5 rounded-xl font-semibold text-white transition-all disabled:opacity-50 text-sm"
                style={{
                  background: "linear-gradient(135deg, #6366F1, #8B5CF6)",
                  boxShadow: "0 4px 24px rgba(99,102,241,0.3)",
                }}
              >
                {isSaving ? "Saving…" : "Looks good — show me jobs →"}
              </button>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}

function HumanEdgeRing({ score }: { score: number }) {
  const radius = 22;
  const circumference = 2 * Math.PI * radius;
  const progress = (score / 100) * circumference;

  return (
    <div className="relative w-14 h-14 flex-shrink-0">
      <svg className="w-14 h-14 -rotate-90" viewBox="0 0 56 56">
        <circle cx="28" cy="28" r={radius} fill="none"
          stroke="rgba(245,158,11,0.15)" strokeWidth="3" />
        <motion.circle
          cx="28" cy="28" r={radius}
          fill="none" stroke="#F59E0B" strokeWidth="3" strokeLinecap="round"
          strokeDasharray={circumference}
          initial={{ strokeDashoffset: circumference }}
          animate={{ strokeDashoffset: circumference - progress }}
          transition={{ duration: 1, ease: "easeOut", delay: 0.3 }}
          style={{ filter: "drop-shadow(0 0 4px rgba(245,158,11,0.5))" }}
        />
      </svg>
      <div className="absolute inset-0 flex items-center justify-center text-xs font-bold"
        style={{ color: "#F59E0B" }}>
        {score}
      </div>
    </div>
  );
}
