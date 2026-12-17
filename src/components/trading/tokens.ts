import { c } from "@/theme";

/** The web app's shadcn tokens from globals.css (.dark: translucent white on black; light: neutral greys). */
export function tok() {
  const dark = c.statusBar === "light";
  return dark
    ? { card: "rgba(255,255,255,0.09)", border: "rgba(255,255,255,0.16)", muted: "rgba(255,255,255,0.06)", mutedFg: "#C2C2C2", fg: "#FAFAFA", blue: "#60A5FA", blueBorder: "rgba(59,130,246,0.6)" }
    : { card: "#FFFFFF", border: "#E3E3E3", muted: "#F4F4F4", mutedFg: "#5C5C5C", fg: "#0A0A0A", blue: "#2563EB", blueBorder: "rgba(59,130,246,0.6)" };
}
