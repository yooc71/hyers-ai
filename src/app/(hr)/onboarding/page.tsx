"use client";

import { useState } from "react";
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
      // Store companyId on user doc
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
    <div className="min-h-screen bg-mesh flex items-center justify-center px-4 py-12">
      <div className="fixed inset-0 pointer-events-none overflow-hidden">
        <div className="absolute top-[-20%] right-[-10%] w-[600px] h-[600px] rounded-full"
          style={{ background: "radial-gradient(circle, rgba(99,102,241,0.07) 0%, transparent 70%)" }} />
      </div>

      <div className="w-full max-w-[460px]">
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center mb-10"
        >
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-medium mb-4"
            style={{ background: "rgba(99,102,241,0.1)", border: "1px solid rgba(99,102,241,0.2)", color: "#818CF8" }}>
            Recruiter Setup
          </div>
          <h1 className="text-2xl font-bold mb-2" style={{ fontFamily: "Syne, sans-serif" }}>
            Set up your company
          </h1>
          <p className="text-sm" style={{ color: "var(--text-secondary)" }}>
            Create your company profile to start posting jobs and finding candidates.
          </p>
        </motion.div>

        <motion.form
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          onSubmit={handleSubmit}
          className="glass rounded-2xl p-6 space-y-4"
        >
          <div>
            <label className="block text-xs font-medium mb-1.5" style={{ color: "var(--text-muted)" }}>
              Company name <span style={{ color: "#F43F5E" }}>*</span>
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Acme Corp"
              className="input-hyers w-full px-3 py-2.5 rounded-xl text-sm"
              autoFocus
            />
          </div>

          <div>
            <label className="block text-xs font-medium mb-1.5" style={{ color: "var(--text-muted)" }}>
              Company domain
              <span className="ml-1 text-xs" style={{ color: "var(--text-muted)", fontWeight: 400 }}>(optional)</span>
            </label>
            <input
              type="text"
              value={domain}
              onChange={(e) => setDomain(e.target.value)}
              placeholder="acmecorp.com"
              className="input-hyers w-full px-3 py-2.5 rounded-xl text-sm"
            />
          </div>

          {error && (
            <p className="text-sm px-3 py-2 rounded-lg"
              style={{ color: "#F87171", background: "rgba(248,113,113,0.08)", border: "1px solid rgba(248,113,113,0.15)" }}>
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={saving}
            className="w-full py-3.5 rounded-xl font-semibold text-white transition-all disabled:opacity-50 text-sm mt-2"
            style={{
              background: "linear-gradient(135deg, #6366F1, #8B5CF6)",
              boxShadow: "0 4px 24px rgba(99,102,241,0.3)",
            }}
          >
            {saving ? "Saving…" : "Create company →"}
          </button>
        </motion.form>
      </div>
    </div>
  );
}
