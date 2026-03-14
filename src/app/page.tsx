"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/hooks/useAuth";
import { doc, getDoc } from "firebase/firestore";
import { db } from "@/lib/firebase/client";

export default function RootPage() {
  const { user, loading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (loading) return;

    if (!user) {
      router.replace("/login");
      return;
    }

    // Fetch role and redirect
    getDoc(doc(db, "users", user.uid)).then((snap) => {
      if (!snap.exists()) {
        router.replace("/signup");
        return;
      }
      const role = snap.data()?.role;
      if (role === "recruiter") {
        router.replace("/hr/jobs");
      } else {
        router.replace("/candidate/swipe");
      }
    });
  }, [user, loading, router]);

  return (
    <div className="min-h-screen flex items-center justify-center">
      <div className="w-8 h-8 rounded-full animate-spin"
        style={{ border: "2px solid rgba(99,102,241,0.2)", borderTopColor: "#6366F1" }} />
    </div>
  );
}
