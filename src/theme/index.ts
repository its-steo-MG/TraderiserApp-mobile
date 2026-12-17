// Theme matching Traderiser PWA (dark-first, zinc + purple/pink accents)

export const c = {
  // Backgrounds (match PWA dark mode)
  bg: "#09090B", // near-black
  bgCard: "rgba(255,255,255,0.09)",
  bgElevated: "rgba(255,255,255,0.12)",
  bgMuted: "rgba(255,255,255,0.06)",

  // Text
  text: "#FAFAFA",
  textMuted: "rgba(255,255,255,0.65)",
  textDim: "rgba(255,255,255,0.45)",

  // Borders
  border: "rgba(255,255,255,0.14)",
  borderStrong: "rgba(255,255,255,0.22)",
  border700: "rgba(255,255,255,0.18)",
  glassBorder: "rgba(255,255,255,0.16)",

  // Brand accents (from PWA purple/pink gradients)
  primary: "#A855F7", // purple-500
  primarySoft: "rgba(168,85,247,0.18)",
  accent: "#EC4899", // pink-500
  pink: "#EC4899",
  pink600: "#DB2777",
  accentSoft: "rgba(236,72,153,0.18)",
  muted: "rgba(255,255,255,0.65)",
  card: "#18181B",
  statusBar: "light" as const,

  // Blues
  blue: "#3B82F6",
  blue500: "#3B82F6",
  blueLight: "#93C5FD",

  // Greens / rose (P&L and status)
  emerald: "#10B981",
  emeraldLight: "#6EE7B7",
  rose: "#F43F5E",
  roseLight: "#FDA4AF",

  // Trading
  win: "#22C55E", // green-500
  winSoft: "rgba(34,197,94,0.18)",
  loss: "#EF4444", // red-500
  lossSoft: "rgba(239,68,68,0.18)",
  profit: "#22C55E",
  lossColor: "#EF4444",

  // Chart / UI
  chartUp: "#22C55E",
  chartDown: "#EF4444",
  warning: "#F59E0B",
  info: "#3B82F6",

  // Glass
  glass: "rgba(255,255,255,0.08)",
  glassStrong: "rgba(255,255,255,0.14)",
};

export const money = (n: number, currency = "USD") => {
  const sign = n < 0 ? "-" : "";
  return `${sign}${currency === "USD" ? "$" : ""}${Math.abs(n).toFixed(2)}`;
};

export const signed = (n: number) => {
  const prefix = n > 0 ? "+" : "";
  return `${prefix}${n.toFixed(2)}`;
};

export const gradients = {
  primary: ["#A855F7", "#EC4899"] as const,
  dark: ["#09090B", "#18181B"] as const,
  card: ["rgba(255,255,255,0.12)", "rgba(255,255,255,0.04)"] as const,
};
