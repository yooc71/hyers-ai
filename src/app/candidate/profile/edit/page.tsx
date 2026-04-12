"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { useAuth } from "@/hooks/useAuth";
import { doc, getDoc, updateDoc, serverTimestamp } from "firebase/firestore";
import { db } from "@/lib/firebase/client";
import type { Candidate } from "@/types";

export default function EditProfile() {
  const { user } = useAuth();
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [name, setName] = useState("");
  const [title, setTitle] = useState("");
  const [location, setLocation] = useState("");
  const [linkedin, setLinkedin] = useState("");
  const [github, setGithub] = useState("");
  const [portfolio, setPortfolio] = useState("");

  useEffect(() => {
    if (!user) return;
    getDoc(doc(db, "candidates", user.uid))
      .then((snap) => {
        if (snap.exists()) {
          const d = snap.data() as Candidate;
          setName(d.name ?? user.displayName ?? "");
          setTitle(d.professional_title ?? "");
          setLocation(d.location ?? "");
          setLinkedin(d.linkedin ?? "");
          setGithub(d.github ?? "");
          setPortfolio(d.portfolio ?? "");
        }
      })
      .finally(() => setLoading(false));
  }, [user]);

  const handleSave = async () => {
    if (!user) return;
    setSaving(true);
    setError(null);
    try {
      await updateDoc(doc(db, "candidates", user.uid), {
        name,
        professional_title: title,
        location,
        linkedin,
        github,
        portfolio,
        updatedAt: serverTimestamp(),
      });
      router.push("/candidate/profile");
    } catch (err) {
      console.error(err);
      setError("Failed to save. Please try again.");
    } finally {
      setSaving(false);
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

  return (
    <div className="min-h-screen font-body" style={{ background: "#0e0e0e" }}>
      {/* Ambient glow */}
      <div className="fixed inset-0 pointer-events-none -z-10 overflow-hidden">
        <div className="absolute -top-[20%] left-[10%] w-[60%] h-[60%] rounded-full"
          style={{ background: "radial-gradient(circle, rgba(185,159,255,0.05) 0%, transparent 70%)" }} />
      </div>

      <main className="pt-6 pb-32 px-5 max-w-lg mx-auto">

        {/* ── Profile photo + title ───────────────────────── */}
        <motion.section
          initial={{ opacity: 0, y: -12 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex flex-col items-center text-center mt-4 mb-10"
        >
          <div className="relative mb-6">
            <div className="w-32 h-32 rounded-full flex items-center justify-center text-3xl font-bold font-headline"
              style={{
                background: "linear-gradient(135deg, #262626, #1a1a1a)",
                border: "3px solid rgba(185,159,255,0.15)",
                boxShadow: "0 0 50px rgba(185,159,255,0.1)",
              }}>
              {name[0]?.toUpperCase() ?? "?"}
            </div>
            {/* Camera button */}
            <button className="absolute bottom-1 right-1 w-10 h-10 rounded-full flex items-center justify-center transition-transform active:scale-90"
              style={{ background: "#b99fff", boxShadow: "0 4px 16px rgba(185,159,255,0.4)" }}>
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                <path d="M14 12a1 1 0 01-1 1H3a1 1 0 01-1-1V6a1 1 0 011-1h2l1-2h4l1 2h2a1 1 0 011 1v6z"
                  stroke="#38008d" strokeWidth="1.3" strokeLinejoin="round" />
                <circle cx="8" cy="8.5" r="2" stroke="#38008d" strokeWidth="1.3" />
              </svg>
            </button>
          </div>
          <h1 className="font-headline text-3xl font-bold mb-1">Edit Profile</h1>
          <p className="text-[11px] uppercase tracking-[0.25em] font-semibold" style={{ color: "#adaaaa" }}>
            The Visionary Curator
          </p>
        </motion.section>

        {/* ── Core Identity ───────────────────────────────── */}
        <motion.section
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.07 }}
          className="mb-8"
        >
          <div className="flex items-center gap-3 mb-5">
            <span className="w-1 h-6 rounded-full" style={{ background: "#b99fff" }} />
            <h2 className="font-headline text-xl font-semibold">Core Identity</h2>
          </div>

          <div className="space-y-4">
            <Field label="Full Name">
              <input
                type="text"
                value={name}
                onChange={e => setName(e.target.value)}
                placeholder="Your full name"
                className="w-full bg-transparent border-none focus:ring-0 py-4 px-4 text-lg font-medium"
                style={{ color: "#ffffff", outline: "none" }}
              />
            </Field>

            <Field label="Professional Title">
              <input
                type="text"
                value={title}
                onChange={e => setTitle(e.target.value)}
                placeholder="e.g. Senior Product Designer"
                className="w-full bg-transparent border-none focus:ring-0 py-4 px-4 text-lg font-medium"
                style={{ color: "#ffffff", outline: "none" }}
              />
            </Field>

            <Field label="Location" icon={
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none" className="flex-shrink-0 ml-4">
                <path d="M8 1.5A4.5 4.5 0 003.5 6C3.5 9.5 8 14 8 14S12.5 9.5 12.5 6A4.5 4.5 0 008 1.5z"
                  stroke="#adaaaa" strokeWidth="1.3" />
                <circle cx="8" cy="6" r="1.5" stroke="#adaaaa" strokeWidth="1.3" />
              </svg>
            }>
              <input
                type="text"
                value={location}
                onChange={e => setLocation(e.target.value)}
                placeholder="City, Country"
                className="w-full bg-transparent border-none focus:ring-0 py-4 px-3 text-lg font-medium"
                style={{ color: "#ffffff", outline: "none" }}
              />
            </Field>
          </div>
        </motion.section>

        {/* ── Digital Presence ────────────────────────────── */}
        <motion.section
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.12 }}
          className="mb-8"
        >
          <div className="flex items-center gap-3 mb-5">
            <span className="w-1 h-6 rounded-full" style={{ background: "#c7fff0" }} />
            <h2 className="font-headline text-xl font-semibold">Digital Presence</h2>
          </div>

          <div className="space-y-3">
            <SocialField
              icon={
                <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
                  <path d="M5 9l4-4M3 5.5a2.5 2.5 0 003.5 3.5l1-1A2.5 2.5 0 003 5.5z"
                    stroke="#b99fff" strokeWidth="1.3" strokeLinecap="round" />
                  <path d="M9 8.5a2.5 2.5 0 00-3.5-3.5l-1 1A2.5 2.5 0 009 8.5z"
                    stroke="#b99fff" strokeWidth="1.3" strokeLinecap="round" />
                </svg>
              }
              label="LINKEDIN"
              value={linkedin}
              onChange={setLinkedin}
              placeholder="linkedin.com/in/username"
              verified={!!linkedin}
            />

            <SocialField
              icon={
                <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
                  <path d="M4 10l-2 2.5V3a1 1 0 011-1h8a1 1 0 011 1v6a1 1 0 01-1 1H4z"
                    stroke="#b99fff" strokeWidth="1.3" strokeLinejoin="round" />
                </svg>
              }
              label="GITHUB"
              value={github}
              onChange={setGithub}
              placeholder="github.com/username"
              verified={false}
            />

            <SocialField
              icon={
                <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
                  <circle cx="7" cy="7" r="5.5" stroke="#b99fff" strokeWidth="1.3" />
                  <path d="M2 7h10M7 1.5C5.5 3 4.5 5 4.5 7s1 4 2.5 5.5M7 1.5C8.5 3 9.5 5 9.5 7s-1 4-2.5 5.5"
                    stroke="#b99fff" strokeWidth="1.3" />
                </svg>
              }
              label="PORTFOLIO"
              value={portfolio}
              onChange={setPortfolio}
              placeholder="www.yourportfolio.com"
              verified={false}
            />
          </div>
        </motion.section>

        {error && (
          <p className="text-sm px-4 py-3 rounded-2xl mb-4"
            style={{ color: "#ff6e84", background: "rgba(255,110,132,0.08)", border: "1px solid rgba(255,110,132,0.15)" }}>
            {error}
          </p>
        )}

        {/* ── Actions ──────────────────────────────────────── */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.18 }}
          className="pt-2 pb-4 space-y-3"
        >
          <button
            onClick={handleSave}
            disabled={saving}
            className="w-full py-5 rounded-full font-headline text-lg font-bold transition-all disabled:opacity-50 active:scale-[0.97]"
            style={{
              background: "linear-gradient(135deg, #b99fff, #ad8eff)",
              color: "#38008d",
              boxShadow: "0 8px 32px rgba(185,159,255,0.25)",
            }}
          >
            {saving ? "Saving…" : "Save Changes"}
          </button>
          <button
            onClick={() => router.back()}
            className="w-full py-4 text-sm font-semibold tracking-widest uppercase transition-colors"
            style={{ color: "#adaaaa" }}
          >
            Cancel
          </button>
        </motion.div>

      </main>
    </div>
  );
}

function Field({ label, icon, children }: { label: string; icon?: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="space-y-1.5">
      <label className="text-[10px] uppercase tracking-widest font-bold px-1" style={{ color: "#adaaaa" }}>
        {label}
      </label>
      <div className="rounded-xl flex items-center focus-within:ring-1 focus-within:ring-[rgba(185,159,255,0.2)] transition-all"
        style={{ background: "#131313" }}>
        {icon}
        {children}
      </div>
    </div>
  );
}

function SocialField({
  icon, label, value, onChange, placeholder, verified,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  onChange: (v: string) => void;
  placeholder: string;
  verified: boolean;
}) {
  return (
    <div className="rounded-xl p-4 space-y-2 focus-within:ring-1 focus-within:ring-[rgba(185,159,255,0.15)] transition-all"
      style={{ background: "#131313" }}>
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          {icon}
          <span className="text-[10px] uppercase tracking-widest font-bold" style={{ color: "#adaaaa" }}>{label}</span>
        </div>
        {verified && (
          <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
            <path d="M7 1L8.7 4.6H13L9.7 7l1.2 3.8L7 8.8l-3.9 2.2L4.3 7 1 4.6h4.3L7 1z"
              fill="#c7fff0" />
          </svg>
        )}
      </div>
      <input
        type="text"
        value={value}
        onChange={e => onChange(e.target.value)}
        placeholder={placeholder}
        className="w-full bg-transparent border-none focus:ring-0 text-sm font-medium"
        style={{ color: "#ffffff", outline: "none" }}
      />
    </div>
  );
}
