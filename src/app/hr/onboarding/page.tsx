"use client";

import { useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { useAuth } from "@/hooks/useAuth";
import { doc, setDoc, collection, serverTimestamp } from "firebase/firestore";
import { db } from "@/lib/firebase/client";
import { nanoid } from "nanoid";

export default function HROnboarding() {
  const { user } = useAuth();
  const router = useRouter();
  const [name, setName] = useState("");
  const [domain, setDomain] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    if (!name.trim()) { setError("Company name is required."); return; }

    setSaving(true);
    setError(null);
    try {
      const companyId = nanoid(10);
      await setDoc(doc(collection(db, "companies"), companyId), {
        id: companyId,
        name: name.trim(),
        domain: domain.trim().toLowerCase(),
        recruiterId: user.uid,
        verified: false,
        createdAt: serverTimestamp(),
      });
      await setDoc(doc(db, "users", user.uid), { companyId }, { merge: true });
      router.push("/hr/jobs");
    } catch (err) {
      console.error(err);
      setError("Failed to save company. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="min-h-screen flex flex-col font-body relative overflow-hidden"
      style={{ background: "#0e0e0e", color: "#ffffff" }}
    >
      {/* Ambient glows */}
      <div className="absolute top-[-10%] left-[-5%] w-[40%] h-[40%] rounded-full pointer-events-none"
        style={{ background: "rgba(185,159,255,0.1)", filter: "blur(120px)" }} />
      <div className="absolute bottom-[-10%] right-[-5%] w-[30%] h-[30%] rounded-full pointer-events-none"
        style={{ background: "rgba(199,255,240,0.05)", filter: "blur(100px)" }} />
      <div className="fixed top-1/2 -right-24 w-64 h-64 rounded-full pointer-events-none"
        style={{ background: "rgba(185,159,255,0.1)", filter: "blur(100px)" }} />

      {/* Header */}
      <header className="flex items-center justify-between px-8 py-4" style={{ background: "#0e0e0e" }}>
        <div className="flex items-center">
          <Image src="/logo.png" alt="hyerly.ai" width={72} height={72} className="mix-blend-screen" />
        </div>
      </header>

      {/* Main */}
      <main className="flex-grow flex flex-col items-center justify-center px-6 py-12 lg:py-24 relative z-10">
        <div className="w-full max-w-4xl grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">

          {/* Left: branding + progress */}
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            className="lg:col-span-5 flex flex-col gap-8"
          >
            <div className="space-y-4">
              <span
                className="inline-block px-4 py-1.5 rounded-full text-[10px] font-bold tracking-[0.2em] uppercase font-body"
                style={{ background: "#20201f", color: "#b99fff" }}
              >
                Phase 01 — Identity
              </span>
              <h1 className="font-headline text-5xl lg:text-6xl font-extrabold tracking-tighter leading-[0.95]">
                Build Your <br />
                <span style={{ background: "linear-gradient(135deg, #b99fff, #ad8eff)", WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent" }}>
                  Pipeline.
                </span>
              </h1>
              <p className="text-lg max-w-sm leading-relaxed" style={{ color: "#adaaaa" }}>
                Establish your company presence to start attracting validated talent.
              </p>
            </div>

            {/* Progress */}
            <div className="flex flex-col gap-6 pt-4">
              <div className="space-y-2">
                <div className="flex justify-between items-end">
                  <span className="font-headline font-bold text-sm tracking-widest uppercase" style={{ color: "#adaaaa" }}>
                    Profile Completion
                  </span>
                  <span className="font-headline font-bold" style={{ color: "#c7fff0" }}>25%</span>
                </div>
                <div className="h-1.5 w-full rounded-full overflow-hidden" style={{ background: "#262626" }}>
                  <div className="h-full w-1/4 rounded-full" style={{ background: "linear-gradient(135deg, #b99fff, #ad8eff)" }} />
                </div>
              </div>
              <ul className="space-y-4">
                {[
                  { label: "Company Identity", done: true },
                  { label: "Team Structure", done: false },
                  { label: "Preference Suite", done: false },
                ].map((step) => (
                  <li key={step.label} className="flex items-center gap-3"
                    style={{ color: step.done ? "#b99fff" : "rgba(173,170,170,0.4)" }}>
                    <div className="w-4 h-4 rounded-full border-2 flex items-center justify-center flex-shrink-0"
                      style={{ borderColor: step.done ? "#b99fff" : "rgba(173,170,170,0.3)" }}>
                      {step.done && <div className="w-2 h-2 rounded-full" style={{ background: "#b99fff" }} />}
                    </div>
                    <span className="text-sm font-semibold tracking-wide">{step.label}</span>
                  </li>
                ))}
              </ul>
            </div>
          </motion.div>

          {/* Right: form */}
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.1 }}
            className="lg:col-span-7 flex flex-col gap-6"
          >
            {/* Logo upload bento */}
            <div
              className="rounded-3xl p-8 flex flex-col sm:flex-row items-center gap-8 transition-all duration-500 cursor-pointer"
              style={{ background: "#131313" }}
              onMouseEnter={(e) => (e.currentTarget.style.background = "#1a1a1a")}
              onMouseLeave={(e) => (e.currentTarget.style.background = "#131313")}
            >
              <div className="relative">
                <div
                  className="w-32 h-32 rounded-2xl flex items-center justify-center overflow-hidden"
                  style={{ background: "#262626", border: "2px dashed rgba(72,72,71,0.3)" }}
                >
                  <div className="text-center space-y-2">
                    <svg width="32" height="32" viewBox="0 0 32 32" fill="none" className="mx-auto">
                      <rect x="3" y="5" width="26" height="22" rx="3" stroke="#adaaaa" strokeWidth="1.5"/>
                      <circle cx="11" cy="12" r="3" stroke="#adaaaa" strokeWidth="1.5"/>
                      <path d="M3 21l7-5 5 4 4-4 8 7" stroke="#adaaaa" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                    </svg>
                    <p className="text-[10px] font-bold uppercase tracking-tighter" style={{ color: "#adaaaa" }}>
                      Upload Logo
                    </p>
                  </div>
                </div>
                <div
                  className="absolute -bottom-2 -right-2 w-8 h-8 rounded-lg flex items-center justify-center shadow-lg"
                  style={{ background: "#b99fff" }}
                >
                  <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
                    <path d="M9.5 2.5L11.5 4.5M2 12h2l6-6-2-2-6 6v2z" stroke="#38008d" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                  </svg>
                </div>
              </div>
              <div className="flex-1 text-center sm:text-left space-y-2">
                <h3 className="font-headline font-bold text-xl">Brand Assets</h3>
                <p className="text-sm leading-relaxed" style={{ color: "#adaaaa" }}>
                  Upload a high-resolution logo (SVG or PNG). This will be visible to all candidates on your job postings.
                </p>
              </div>
            </div>

            {/* Input fields */}
            <form onSubmit={handleSubmit} className="rounded-3xl p-8 space-y-6" style={{ background: "#131313" }}>
              <div className="space-y-2">
                <label className="block text-[10px] font-bold uppercase tracking-widest ml-1" style={{ color: "#b99fff" }}>
                  Company Name
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Hyers Disruptive"
                  autoFocus
                  className="w-full rounded-xl px-4 py-4 font-medium transition-all outline-none"
                  style={{ background: "#1a1a1a", border: "none", color: "#ffffff", fontSize: "15px" }}
                  onFocus={(e) => (e.currentTarget.style.outline = "1px solid rgba(185,159,255,0.4)")}
                  onBlur={(e) => (e.currentTarget.style.outline = "none")}
                />
              </div>

              <div className="space-y-2">
                <label className="block text-[10px] font-bold uppercase tracking-widest ml-1" style={{ color: "#b99fff" }}>
                  Company Domain
                </label>
                <div className="relative flex items-center">
                  <span className="absolute left-4 font-medium" style={{ color: "rgba(173,170,170,0.4)" }}>https://</span>
                  <input
                    type="text"
                    value={domain}
                    onChange={(e) => setDomain(e.target.value)}
                    placeholder="hyers.ai"
                    className="w-full rounded-xl py-4 pr-4 font-medium transition-all outline-none"
                    style={{ background: "#1a1a1a", border: "none", color: "#ffffff", paddingLeft: "4.5rem", fontSize: "15px" }}
                    onFocus={(e) => (e.currentTarget.style.outline = "1px solid rgba(185,159,255,0.4)")}
                    onBlur={(e) => (e.currentTarget.style.outline = "none")}
                  />
                </div>
              </div>

              {error && (
                <p className="text-sm px-3 py-2 rounded-lg"
                  style={{ color: "#ff6e84", background: "rgba(255,110,132,0.08)", border: "1px solid rgba(255,110,132,0.15)" }}>
                  {error}
                </p>
              )}

              <button
                type="submit"
                disabled={saving}
                className="w-full py-5 rounded-full font-headline font-extrabold text-lg tracking-tight flex items-center justify-center gap-2 transition-all active:scale-[0.98] disabled:opacity-50"
                style={{ background: "linear-gradient(135deg, #b99fff, #ad8eff)", color: "#38008d" }}
                onMouseEnter={(e) => (e.currentTarget.style.boxShadow = "0 0 30px rgba(185,159,255,0.3)")}
                onMouseLeave={(e) => (e.currentTarget.style.boxShadow = "none")}
              >
                {saving ? "Saving…" : (
                  <>
                    Continue
                    <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
                      <path d="M4 9H14M10 5l4 4-4 4" stroke="#38008d" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/>
                    </svg>
                  </>
                )}
              </button>
            </form>

            {/* Trust chip */}
            <div
              className="flex items-center gap-4 px-4 py-3 rounded-2xl self-start"
              style={{ background: "rgba(19,19,19,0.5)", border: "1px solid rgba(72,72,71,0.05)" }}
            >
              <div className="w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0"
                style={{ background: "rgba(199,255,240,0.1)" }}>
                <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
                  <path d="M7 1L2 3.5v4c0 2.5 2.1 4.8 5 5.5 2.9-.7 5-3 5-5.5v-4L7 1z" stroke="#c7fff0" strokeWidth="1.2" strokeLinejoin="round"/>
                  <path d="M5 7l1.5 1.5L9 5.5" stroke="#c7fff0" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round"/>
                </svg>
              </div>
              <p className="text-[11px] font-semibold uppercase tracking-wider" style={{ color: "#adaaaa" }}>
                Your identity data is encrypted and used only for verification.
              </p>
            </div>
          </motion.div>
        </div>
      </main>
    </div>
  );
}
