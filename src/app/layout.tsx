import type { Metadata } from "next";
import "./globals.css";
import { AuthProvider } from "@/components/auth/AuthProvider";

export const metadata: Metadata = {
  title: {
    default: "Hyers.ai — AI-Powered Hiring Marketplace",
    template: "%s | Hyers.ai",
  },
  description:
    "Proof over CV. Get matched with top remote jobs through AI-validated skills and micro-challenges.",
  openGraph: {
    title: "Hyers.ai — AI-Powered Hiring",
    description: "Skills over claims. Signal over noise.",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body>
        <AuthProvider>
          {children}
        </AuthProvider>
      </body>
    </html>
  );
}
