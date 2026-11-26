import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        navy: { DEFAULT: "#021F67", 700: "#0A2F86", 600: "#133A9A", 50: "#EEF3FF" },
        teal: { DEFAULT: "#019C9E", 600: "#018789", 400: "#2DBFC1", 100: "#D9F4F4", 50: "#EEFAFA" },
      },
      fontFamily: { sans: ['"Plus Jakarta Sans Variable"', "system-ui", "sans-serif"] },
      boxShadow: {
        glass: "0 10px 40px -12px rgba(2,31,103,0.25)",
        glow: "0 12px 30px -8px rgba(1,156,158,0.55)",
        card: "0 1px 2px rgba(2,31,103,0.06), 0 8px 24px -12px rgba(2,31,103,0.18)",
      },
      keyframes: {
        pulseRing: { "0%": { transform: "scale(0.9)", opacity: "0.7" }, "100%": { transform: "scale(1.7)", opacity: "0" } },
        slideIn: { "0%": { transform: "translateY(-8px)", opacity: "0", backgroundColor: "#D9F4F4" }, "100%": { transform: "translateY(0)", opacity: "1" } },
      },
      animation: {
        pulseRing: "pulseRing 1.8s ease-out infinite",
        slideIn: "slideIn 0.7s ease-out",
      },
    },
  },
  plugins: [],
};
export default config;
