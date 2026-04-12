"use client";

import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";
import { useAuth } from "@/hooks/useAuth";

const HIDE_NAV_PATHS = ["/candidate/onboarding", "/candidate/challenge", "/candidate/chat"];

function shouldHideNav(pathname: string) {
  return HIDE_NAV_PATHS.some((p) => pathname.startsWith(p));
}

export default function CandidateLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { logout } = useAuth();
  const hideNav = shouldHideNav(pathname);

  return (
    <div className="flex flex-col min-h-screen" style={{ background: "#0e0e0e" }}>
      {/* ── Top logo bar ────────────────────────────────────── */}
      {!hideNav && (
        <header
          className="fixed top-0 left-0 right-0 z-40 flex items-center justify-between px-5 py-3"
          style={{
            background: "rgba(14,14,14,0.9)",
            backdropFilter: "blur(20px)",
            borderBottom: "1px solid rgba(255,255,255,0.04)",
            boxShadow: "0 40px 60px rgba(185,159,255,0.04)",
          }}
        >
          <button
            onClick={() => router.push("/candidate/home")}
            className="flex items-center hover:opacity-80 transition-opacity"
          >
            <Image src="/logo.png" alt="hyerly.ai" width={72} height={72} className="mix-blend-screen" />
          </button>
          <button
            onClick={() => logout().then(() => router.replace("/"))}
            className="text-xs px-3 py-1.5 rounded-lg transition-all hover:opacity-80"
            style={{ color: "#adaaaa", border: "1px solid rgba(255,255,255,0.06)" }}
          >
            Sign out
          </button>
        </header>
      )}

      {/* ── Page content ──────────────────────────────────────── */}
      <main className={!hideNav ? "flex-1 pt-[52px] pb-[72px]" : "flex-1"}>
        {children}
      </main>

      {/* ── Bottom tab bar ────────────────────────────────────── */}
      {!hideNav && (
        <nav
          className="fixed bottom-0 left-0 right-0 z-40 flex items-center justify-around px-2 py-2"
          style={{
            background: "rgba(19,19,19,0.9)",
            backdropFilter: "blur(20px)",
            borderTop: "1px solid rgba(255,255,255,0.05)",
            boxShadow: "0 -10px 40px rgba(0,0,0,0.4)",
            paddingBottom: "max(8px, env(safe-area-inset-bottom))",
          }}
        >
          <NavTab
            label="Home"
            active={pathname === "/candidate/home"}
            onClick={() => router.push("/candidate/home")}
            icon={
              <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
                <path d="M3 8.5L10 3l7 5.5V17a1 1 0 01-1 1H4a1 1 0 01-1-1V8.5z"
                  stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
                <path d="M7 18v-6h6v6" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
              </svg>
            }
          />
          <NavTab
            label="Swipe"
            active={pathname === "/candidate/swipe"}
            onClick={() => router.push("/candidate/swipe")}
            icon={
              <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
                <rect x="3" y="5" width="10" height="13" rx="2" stroke="currentColor" strokeWidth="1.5" />
                <rect x="7" y="3" width="10" height="13" rx="2" stroke="currentColor" strokeWidth="1.5" />
              </svg>
            }
          />
          <NavTab
            label="Matches"
            active={pathname === "/candidate/matches"}
            onClick={() => router.push("/candidate/matches")}
            icon={
              <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
                <path d="M3 5a2 2 0 012-2h10a2 2 0 012 2v7a2 2 0 01-2 2H7l-4 3V5z"
                  stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
              </svg>
            }
          />
          <NavTab
            label="Profile"
            active={pathname.startsWith("/candidate/profile")}
            onClick={() => router.push("/candidate/profile")}
            icon={
              <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
                <circle cx="10" cy="7" r="3.5" stroke="currentColor" strokeWidth="1.5" />
                <path d="M3 17c0-3.5 3.1-6 7-6s7 2.5 7 6" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
              </svg>
            }
          />
        </nav>
      )}
    </div>
  );
}

function NavTab({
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
      className="flex flex-col items-center gap-1 px-4 py-1.5 rounded-xl transition-all"
      style={{
        color: active ? "#c7fff0" : "rgba(173,170,170,0.5)",
        background: active ? "rgba(26,26,26,0.8)" : "transparent",
      }}
    >
      {icon}
      <span className="text-[10px] font-medium tracking-wide uppercase">{label}</span>
    </button>
  );
}
