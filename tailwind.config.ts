import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: ["class"],
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        // ── Hyers.ai Dark Design System ──────────────────────────
        "hyers-bg":                   "#0e0e0e",
        "hyers-surface":              "#0e0e0e",
        "hyers-surface-low":          "#131313",
        "hyers-surface-mid":          "#1a1a1a",
        "hyers-surface-high":         "#20201f",
        "hyers-surface-highest":      "#262626",
        "hyers-surface-bright":       "#2c2c2c",
        "hyers-primary":              "#b99fff",
        "hyers-primary-container":    "#ad8eff",
        "hyers-primary-dim":          "#844eff",
        "hyers-secondary":            "#9c8fff",
        "hyers-tertiary":             "#c7fff0",
        "hyers-tertiary-container":   "#6bfde0",
        "hyers-tertiary-dim":         "#4fe5ca",
        "hyers-on-surface":           "#ffffff",
        "hyers-on-surface-variant":   "#adaaaa",
        "hyers-on-primary":           "#38008d",
        "hyers-outline":              "#767575",
        "hyers-outline-variant":      "#484847",
        "hyers-error":                "#ff6e84",
        "hyers-error-container":      "#a70138",
        // ── shadcn/radix compat ──────────────────────────────────
        background: "hsl(var(--background))",
        foreground: "hsl(var(--foreground))",
        card: {
          DEFAULT: "hsl(var(--card))",
          foreground: "hsl(var(--card-foreground))",
        },
        popover: {
          DEFAULT: "hsl(var(--popover))",
          foreground: "hsl(var(--popover-foreground))",
        },
        primary: {
          DEFAULT: "hsl(var(--primary))",
          foreground: "hsl(var(--primary-foreground))",
        },
        secondary: {
          DEFAULT: "hsl(var(--secondary))",
          foreground: "hsl(var(--secondary-foreground))",
        },
        muted: {
          DEFAULT: "hsl(var(--muted))",
          foreground: "hsl(var(--muted-foreground))",
        },
        accent: {
          DEFAULT: "hsl(var(--accent))",
          foreground: "hsl(var(--accent-foreground))",
        },
        destructive: {
          DEFAULT: "hsl(var(--destructive))",
          foreground: "hsl(var(--destructive-foreground))",
        },
        border: "hsl(var(--border))",
        input: "hsl(var(--input))",
        ring: "hsl(var(--ring))",
      },
      fontFamily: {
        headline: ["Syne", "var(--font-display)", "sans-serif"],
        body:     ["Manrope", "var(--font-body)", "sans-serif"],
        display:  ["var(--font-display)"],
      },
      borderRadius: {
        lg: "var(--radius)",
        md: "calc(var(--radius) - 2px)",
        sm: "calc(var(--radius) - 4px)",
      },
      keyframes: {
        "accordion-down": {
          from: { height: "0" },
          to: { height: "var(--radix-accordion-content-height)" },
        },
        "accordion-up": {
          from: { height: "var(--radix-accordion-content-height)" },
          to: { height: "0" },
        },
        confetti: {
          "0%":   { transform: "translateY(0) rotate(0deg)", opacity: "1" },
          "100%": { transform: "translateY(100vh) rotate(720deg)", opacity: "0" },
        },
        "reel-flash": {
          "0%, 100%": { opacity: "1" },
          "50%":      { opacity: "0.4" },
        },
        shimmer: {
          "0%":   { backgroundPosition: "-200% 0" },
          "100%": { backgroundPosition: "200% 0" },
        },
        float: {
          "0%, 100%": { transform: "translateY(0px)" },
          "50%":      { transform: "translateY(-10px)" },
        },
      },
      animation: {
        "accordion-down": "accordion-down 0.2s ease-out",
        "accordion-up":   "accordion-up 0.2s ease-out",
        confetti:         "confetti 3s ease-in-out forwards",
        "reel-flash":     "reel-flash 0.3s ease-in-out",
        shimmer:          "shimmer 2s linear infinite",
        float:            "float 3s ease-in-out infinite",
      },
    },
  },
  plugins: [],
};

export default config;
