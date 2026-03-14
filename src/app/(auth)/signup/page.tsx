"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import { useAuth } from "@/hooks/useAuth";
import type { UserRole } from "@/types";
import { doc, setDoc, serverTimestamp } from "firebase/firestore";
import { db } from "@/lib/firebase/client";

const ROLE_OPTIONS: { value: UserRole; label: string; tagline: string; icon: string }[] = [
  {
    value: "candidate",
    label: "I'm looking for work",
    tagline: "Prove your skills, not just your CV",
    icon: "✦",
  },
  {
    value: "recruiter",
    label: "I'm hiring",
    tagline: "Find validated talent in minutes",
    icon: "◈",
  },
];

export default function SignupPage() {
  const [step, setStep] = useState<"role" | "details">("role");
  const [role, setRole] = useState<UserRole | null>(null);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const { signUp, signInWithGoogle, user } = useAuth();
  const router = useRouter();

  const saveUserRole = async (uid: string, userRole: UserRole, userEmail: string) => {
    await setDoc(doc(db, "users", uid), {
      uid,
      email: userEmail,
      role: userRole,
      createdAt: serverTimestamp(),
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!role) return;
    if (password.length < 6) {
      setError("Password must be at least 6 characters");
      return;
    }
    setError(null);
    setIsLoading(true);
    try {
      await signUp(email, password);
      // user is now set in auth context — get uid from firebase directly
      const { getAuth } = await import("firebase/auth");
      const currentUser = getAuth().currentUser;
      if (currentUser) {
        await saveUserRole(currentUser.uid, role, email);
      }
      router.push(role === "candidate" ? "/candidate/onboarding" : "/hr/onboarding");
    } catch (err: unknown) {
      const firebaseError = err as { code?: string };
      setError(
        firebaseError.code === "auth/email-already-in-use"
          ? "Email already in use. Sign in instead."
          : "Something went wrong. Please try again."
      );
    } finally {
      setIsLoading(false);
    }
  };

  const handleGoogle = async () => {
    if (!role) return;
    setError(null);
    setIsLoading(true);
    try {
      await signInWithGoogle();
      const { getAuth } = await import("firebase/auth");
      const currentUser = getAuth().currentUser;
      if (currentUser) {
        await saveUserRole(currentUser.uid, role, currentUser.email ?? "");
      }
      router.push(role === "candidate" ? "/candidate/onboarding" : "/hr/onboarding");
    } catch {
      setError("Google sign-in failed. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-mesh flex items-center justify-center px-4 py-16">
      {/* Ambient glows */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden">
        <div className="absolute top-[-20%] left-[-10%] w-[600px] h-[600px] rounded-full"
          style={{ background: "radial-gradient(circle, rgba(99,102,241,0.08) 0%, transparent 70%)" }} />
        <div className="absolute bottom-[-20%] right-[-10%] w-[500px] h-[500px] rounded-full"
          style={{ background: "radial-gradient(circle, rgba(139,92,246,0.06) 0%, transparent 70%)" }} />
      </div>

      <motion.div
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
        className="w-full max-w-[440px] relative"
      >
        {/* Logo */}
        <div className="text-center mb-10">
          <Link href="/" className="inline-flex flex-col items-center gap-1">
            <div className="w-10 h-10 rounded-xl flex items-center justify-center mb-1"
              style={{ background: "linear-gradient(135deg, #6366F1, #8B5CF6)" }}>
              <HyersIcon />
            </div>
            <span className="text-white font-bold text-xl tracking-tight" style={{ fontFamily: "Syne, sans-serif" }}>
              hyers.ai
            </span>
          </Link>
          <p className="mt-3 text-sm" style={{ color: "var(--text-secondary)" }}>
            {step === "role" ? "Who are you?" : "Create your account"}
          </p>
        </div>

        <AnimatePresence mode="wait">
          {step === "role" ? (
            <motion.div
              key="role"
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              transition={{ duration: 0.3 }}
            >
              <div className="space-y-3 mb-6">
                {ROLE_OPTIONS.map((opt) => (
                  <button
                    key={opt.value}
                    onClick={() => setRole(opt.value)}
                    className="w-full text-left p-5 rounded-2xl transition-all duration-200 group"
                    style={{
                      background: role === opt.value
                        ? "rgba(99,102,241,0.12)"
                        : "rgba(255,255,255,0.03)",
                      border: role === opt.value
                        ? "1px solid rgba(99,102,241,0.4)"
                        : "1px solid rgba(255,255,255,0.07)",
                    }}
                  >
                    <div className="flex items-start gap-4">
                      <div className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 text-lg"
                        style={{
                          background: role === opt.value
                            ? "rgba(99,102,241,0.2)"
                            : "rgba(255,255,255,0.05)",
                          color: role === opt.value ? "#818CF8" : "var(--text-muted)",
                        }}>
                        {opt.icon}
                      </div>
                      <div>
                        <div className="font-semibold text-sm mb-0.5" style={{
                          color: role === opt.value ? "#F4F4FF" : "var(--text-secondary)",
                          fontFamily: "Syne, sans-serif",
                        }}>
                          {opt.label}
                        </div>
                        <div className="text-xs" style={{ color: "var(--text-muted)" }}>
                          {opt.tagline}
                        </div>
                      </div>
                      {role === opt.value && (
                        <div className="ml-auto w-5 h-5 rounded-full flex items-center justify-center flex-shrink-0"
                          style={{ background: "#6366F1" }}>
                          <svg width="10" height="8" viewBox="0 0 10 8" fill="none">
                            <path d="M1 4L3.5 6.5L9 1" stroke="white" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                          </svg>
                        </div>
                      )}
                    </div>
                  </button>
                ))}
              </div>

              <button
                onClick={() => role && setStep("details")}
                disabled={!role}
                className="w-full py-3 rounded-xl font-semibold text-white transition-all disabled:opacity-30 text-sm"
                style={{
                  background: "linear-gradient(135deg, #6366F1, #8B5CF6)",
                  boxShadow: role ? "0 4px 24px rgba(99,102,241,0.3)" : "none",
                }}
              >
                Continue
              </button>

              <p className="text-center text-sm mt-6" style={{ color: "var(--text-muted)" }}>
                Already have an account?{" "}
                <Link href="/login" className="hover:opacity-80 transition-opacity font-medium" style={{ color: "#818CF8" }}>
                  Sign in
                </Link>
              </p>
            </motion.div>
          ) : (
            <motion.div
              key="details"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 20 }}
              transition={{ duration: 0.3 }}
            >
              <div className="glass-strong rounded-2xl p-8">
                {/* Role badge */}
                <div className="flex items-center gap-2 mb-6 pb-5"
                  style={{ borderBottom: "1px solid rgba(255,255,255,0.07)" }}>
                  <button
                    onClick={() => setStep("role")}
                    className="text-xs px-2 py-1 rounded-md transition-colors hover:bg-white/5"
                    style={{ color: "var(--text-muted)" }}
                  >
                    ← Back
                  </button>
                  <div className="ml-auto flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-medium"
                    style={{ background: "rgba(99,102,241,0.12)", border: "1px solid rgba(99,102,241,0.25)", color: "#818CF8" }}>
                    {role === "candidate" ? "✦ Candidate" : "◈ Recruiter"}
                  </div>
                </div>

                <button
                  onClick={handleGoogle}
                  disabled={isLoading}
                  className="w-full flex items-center justify-center gap-3 py-3 px-4 rounded-xl transition-all mb-6 disabled:opacity-50 hover:bg-white/5 text-sm font-medium"
                  style={{ border: "1px solid rgba(255,255,255,0.1)", color: "var(--text-primary)" }}
                >
                  <GoogleIcon />
                  Continue with Google
                </button>

                <Divider />

                <form onSubmit={handleSubmit} className="space-y-4">
                  <Field label="Email">
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      required
                      placeholder="you@company.com"
                      className="input-hyers w-full px-4 py-3 rounded-xl text-sm"
                    />
                  </Field>
                  <Field label="Password">
                    <input
                      type="password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      required
                      placeholder="Min 6 characters"
                      minLength={6}
                      className="input-hyers w-full px-4 py-3 rounded-xl text-sm"
                    />
                  </Field>

                  {error && (
                    <motion.p
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      className="text-sm px-3 py-2 rounded-lg"
                      style={{ color: "#F87171", background: "rgba(248,113,113,0.08)", border: "1px solid rgba(248,113,113,0.2)" }}
                    >
                      {error}
                    </motion.p>
                  )}

                  <button
                    type="submit"
                    disabled={isLoading}
                    className="w-full py-3 rounded-xl font-semibold text-white transition-all disabled:opacity-50 text-sm"
                    style={{
                      background: "linear-gradient(135deg, #6366F1, #8B5CF6)",
                      boxShadow: "0 4px 24px rgba(99,102,241,0.3)",
                    }}
                  >
                    {isLoading ? "Creating account…" : "Create Account"}
                  </button>
                </form>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <label className="block text-sm mb-1.5 font-medium" style={{ color: "var(--text-secondary)" }}>
        {label}
      </label>
      {children}
    </div>
  );
}

function Divider() {
  return (
    <div className="relative mb-6">
      <div className="absolute inset-0 flex items-center">
        <div className="w-full" style={{ borderTop: "1px solid rgba(255,255,255,0.07)" }} />
      </div>
      <div className="relative flex justify-center">
        <span className="px-3 text-xs" style={{ color: "var(--text-muted)" }}>or</span>
      </div>
    </div>
  );
}

function HyersIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
      <path d="M10 2L13.5 8H6.5L10 2Z" fill="white" fillOpacity="0.9" />
      <path d="M6 10L3 16H10L6 10Z" fill="white" fillOpacity="0.6" />
      <path d="M14 10L17 16H10L14 10Z" fill="white" fillOpacity="0.8" />
    </svg>
  );
}

function GoogleIcon() {
  return (
    <svg className="w-4 h-4" viewBox="0 0 24 24">
      <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
      <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
      <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
      <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
    </svg>
  );
}
