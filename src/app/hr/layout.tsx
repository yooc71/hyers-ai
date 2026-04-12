"use client";

import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";
import { useAuth } from "@/hooks/useAuth";

const HIDE_NAV_PATHS = ["/hr/onboarding", "/hr/chat"];

function shouldHideNav(pathname: string) {
  return HIDE_NAV_PATHS.some((p) => pathname.startsWith(p));
}

export default function HRLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { logout } = useAuth();
  const hideNav = shouldHideNav(pathname);

  return (
    <div className="flex flex-col min-h-screen" style={{ background: "#0e0e0e" }}>
      {/* ── Top bar ── */}
      {!hideNav && (
        <header
          className="fixed top-0 left-0 right-0 z-40 flex items-center justify-between px-6 h-16"
          style={{
            background: "#0e0e0e",
            boxShadow: "0 20px 40px rgba(185,159,255,0.06)",
          }}
        >
          {/* Logo */}
          <button
            onClick={() => router.push("/hr/jobs")}
            className="flex items-center hover:opacity-80 transition-opacity"
          >
            <Image src="/logo.png" alt="hyerly.ai" width={72} height={72} className="mix-blend-screen" />
          </button>

          {/* Desktop nav links */}
          <div className="hidden md:flex items-center gap-8">
            <nav className="flex items-center gap-8 font-body text-sm font-bold uppercase tracking-widest">
              <button
                onClick={() => router.push("/hr/jobs")}
                style={{ color: pathname.startsWith("/hr/jobs") ? "#b99fff" : "#adaaaa" }}
                className="transition-colors hover:text-[#b99fff]"
              >
                Jobs
              </button>
              <button
                style={{ color: "#adaaaa" }}
                className="transition-colors hover:text-[#b99fff]"
              >
                Candidates
              </button>
              <button
                style={{ color: "#adaaaa" }}
                className="transition-colors hover:text-[#b99fff]"
              >
                Inbox
              </button>
              <button
                onClick={() => logout().then(() => router.replace("/"))}
                style={{ color: "#adaaaa" }}
                className="transition-colors hover:text-[#b99fff]"
              >
                Sign out
              </button>
            </nav>
          </div>

          {/* Mobile: sign out */}
          <button
            onClick={() => logout().then(() => router.replace("/"))}
            className="md:hidden text-xs px-3 py-1.5 rounded-lg transition-all hover:opacity-80"
            style={{ color: "#adaaaa", border: "1px solid rgba(255,255,255,0.06)" }}
          >
            Sign out
          </button>
        </header>
      )}

      <main className={!hideNav ? "flex-1 pt-16 pb-24" : "flex-1"}>
        {children}
      </main>

      {/* ── Mobile bottom nav ── */}
      {!hideNav && (
        <nav
          className="md:hidden fixed bottom-0 left-0 right-0 z-40 flex items-center justify-around px-4 h-20 rounded-t-3xl"
          style={{
            background: "rgba(19,19,19,0.8)",
            backdropFilter: "blur(20px)",
            boxShadow: "0 -10px 40px rgba(0,0,0,0.4)",
          }}
        >
          <MobileNavTab
            label="Jobs"
            active={pathname.startsWith("/hr/jobs")}
            onClick={() => router.push("/hr/jobs")}
            icon={
              <svg width="24" height="24" viewBox="0 0 24 24" fill={pathname.startsWith("/hr/jobs") ? "currentColor" : "none"}>
                <rect x="2" y="7" width="20" height="15" rx="2" stroke="currentColor" strokeWidth="1.5"/>
                <path d="M8 7V5a4 4 0 018 0v2" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
              </svg>
            }
          />
          <MobileNavTab
            label="Candidates"
            active={false}
            onClick={() => {}}
            icon={
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
                <circle cx="12" cy="8" r="4" stroke="currentColor" strokeWidth="1.5"/>
                <path d="M4 20c0-4 3.6-7 8-7s8 3 8 7" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
              </svg>
            }
          />
          <MobileNavTab
            label="Inbox"
            active={false}
            onClick={() => {}}
            icon={
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
                <path d="M4 4h16a1 1 0 011 1v11a1 1 0 01-1 1H4a1 1 0 01-1-1V5a1 1 0 011-1z" stroke="currentColor" strokeWidth="1.5"/>
                <path d="M3 5l9 7 9-7" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
              </svg>
            }
          />
          <MobileNavTab
            label="Profile"
            active={false}
            onClick={() => {}}
            icon={
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
                <circle cx="12" cy="8" r="4" stroke="currentColor" strokeWidth="1.5"/>
                <rect x="4" y="16" width="16" height="6" rx="3" stroke="currentColor" strokeWidth="1.5"/>
              </svg>
            }
          />
        </nav>
      )}
    </div>
  );
}

function MobileNavTab({
  label, icon, active, onClick,
}: {
  label: string;
  icon: React.ReactNode;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      className="flex flex-col items-center justify-center gap-1 px-4 py-1 rounded-xl transition-all"
      style={{
        color: active ? "#c7fff0" : "rgba(173,170,170,0.7)",
        background: active ? "rgba(185,159,255,0.1)" : "transparent",
      }}
    >
      {icon}
      <span className="text-[10px] font-semibold uppercase tracking-wider font-body">{label}</span>
    </button>
  );
}
