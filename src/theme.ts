/** Palette from the TradeRiser web app (Tailwind zinc / blue / emerald / rose / pink / purple, dark mode). */
const DARK = {
  bg: "#09090B", // zinc-950
  card: "#18181B", // zinc-900
  cardAlt: "#27272A", // zinc-800
  border: "#27272A",
  border700: "#3F3F46",
  glass: "rgba(255,255,255,0.07)",
  glassStrong: "rgba(255,255,255,0.12)",
  glassBorder: "rgba(255,255,255,0.16)",
  text: "#FAFAFA",
  muted: "#A1A1AA", // zinc-400
  faint: "#71717A", // zinc-500
  blue: "#2563EB",
  blue500: "#3B82F6",
  blueLight: "#60A5FA",
  blue800: "#1E40AF",
  emerald: "#10B981",
  emerald600: "#059669",
  emerald700: "#047857",
  emeraldLight: "#34D399",
  rose: "#F43F5E",
  rose600: "#E11D48",
  roseLight: "#FB7185",
  red600: "#DC2626",
  red700: "#B91C1C",
  pink: "#EC4899",
  pink600: "#DB2777",
  pinkLight: "#F9A8D4",
  purple: "#9333EA",
  amber: "#F59E0B",
  amber600: "#D97706",
  amberLight: "#FCD34D",
  orange: "#F97316",
  // page chrome
  page: ["#000000", "#09090B", "#000000"] as [string, string, string],
  pageTint: ["transparent", "rgba(59,7,100,0.30)", "rgba(80,7,36,0.20)"] as [string, string, string],
  orbA: "rgba(147,51,234,0.22)",
  orbB: "rgba(219,39,119,0.18)",
  headerBg: "#000000",
  sidebarBg: "rgba(9,9,11,0.96)",
  sidebarText: "rgba(255,255,255,0.7)",
  activeNavText: "#FBCFE8",
  statusBar: "light" as "light" | "dark",
  // liquid glass (overridden per glass mode in applyTheme)
  glassMode: "clear" as GlassMode,
  blur: 40,
  shine: ["rgba(255,255,255,0.42)", "rgba(255,255,255,0.12)", "rgba(255,255,255,0)"] as [string, string, string],
};

const LIGHT: typeof DARK = {
  ...DARK,
  bg: "#FFFFFF",
  card: "#F8FAFC",
  cardAlt: "#F1F5F9",
  border: "#E2E8F0",
  border700: "#CBD5E1",
  glass: "rgba(255,255,255,0.72)",
  glassStrong: "rgba(255,255,255,0.85)",
  glassBorder: "rgba(0,0,0,0.08)",
  text: "#0F172A",
  muted: "#64748B",
  faint: "#94A3B8",
  blueLight: "#2563EB",
  emeraldLight: "#059669",
  roseLight: "#E11D48",
  pinkLight: "#DB2777",
  amberLight: "#B45309",
  page: ["#F8FAFC", "#FFFFFF", "#F1F5F9"],
  pageTint: ["transparent", "rgba(192,132,252,0.08)", "rgba(244,114,182,0.06)"],
  orbA: "rgba(192,132,252,0.22)",
  orbB: "rgba(244,114,182,0.18)",
  headerBg: "#FFFFFF",
  sidebarBg: "rgba(255,255,255,0.97)",
  sidebarText: "#475569",
  activeNavText: "#BE185D",
  statusBar: "dark",
};

/** Current palette. Mutated by applyTheme(); the app remounts after a theme change. */
export const c = { ...DARK };
export type ThemeMode = "dark" | "light";
export type GlassMode = "clear" | "frosted" | "solid";

/** The web app's Clear / Frosted / Solid glass variables (globals.css, html[data-glass]). */
const GLASS: Record<ThemeMode, Record<GlassMode, { glass: string; glassStrong: string; glassBorder: string; blur: number }>> = {
  dark: {
    clear: { glass: "rgba(255,255,255,0.07)", glassStrong: "rgba(255,255,255,0.12)", glassBorder: "rgba(255,255,255,0.22)", blur: 40 },
    frosted: { glass: "rgba(9,9,11,0.68)", glassStrong: "rgba(9,9,11,0.80)", glassBorder: "rgba(255,255,255,0.14)", blur: 22 },
    solid: { glass: "#09090B", glassStrong: "#09090B", glassBorder: "rgba(255,255,255,0.08)", blur: 0 },
  },
  light: {
    clear: { glass: "rgba(255,255,255,0.28)", glassStrong: "rgba(255,255,255,0.42)", glassBorder: "rgba(255,255,255,0.45)", blur: 36 },
    frosted: { glass: "rgba(255,255,255,0.68)", glassStrong: "rgba(255,255,255,0.82)", glassBorder: "rgba(0,0,0,0.08)", blur: 20 },
    solid: { glass: "#FFFFFF", glassStrong: "#FFFFFF", glassBorder: "rgba(15,23,42,0.10)", blur: 0 },
  },
};
const SHINE: Record<ThemeMode, [string, string, string]> = {
  dark: ["rgba(255,255,255,0.42)", "rgba(255,255,255,0.12)", "rgba(255,255,255,0)"],
  light: ["rgba(255,255,255,0.70)", "rgba(255,255,255,0.25)", "rgba(255,255,255,0)"],
};

export function applyTheme(mode: ThemeMode, glass: GlassMode = "clear") {
  Object.assign(c, mode === "light" ? LIGHT : DARK, GLASS[mode][glass], { glassMode: glass, shine: SHINE[mode] });
}

/** Format money like the PWA: $10.00 */
export const money = (v: number, _currency = "USD") => {
  const n = Number(v);
  if (!Number.isFinite(n)) return "$0.00";
  return `$${n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
};

export const signed = (v: number) => `${v >= 0 ? "+" : "-"}$${Math.abs(v).toFixed(2)}`;
