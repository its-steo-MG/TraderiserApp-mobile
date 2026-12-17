import { createContext, useContext, useEffect, useRef, type ReactNode, type RefObject } from "react";
import { ActivityIndicator, Animated, Easing, Platform, Pressable, StyleSheet, Text, TextInput, View, type StyleProp, type TextInputProps, type ViewStyle, type TextStyle } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { BlurTargetView, BlurView } from "expo-blur";
import Svg, { Defs, Ellipse, RadialGradient, Stop } from "react-native-svg";
import { useSettings } from "@/store/settings";
import { c } from "@/theme";

/** Lets glass surfaces blur the page background on Android (BlurTargetView); iOS and web blur natively. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const BlurTarget = createContext<RefObject<any> | null>(null);

/** Page background used across the web app: black → zinc-950 gradient with purple / pink glow orbs. */
export function Backdrop({ children }: { children: ReactNode }) {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const target = useRef<any>(null);
  return (
    <View style={{ flex: 1, backgroundColor: c.bg, overflow: "hidden" }}>
      <BlurTargetView ref={target} style={StyleSheet.absoluteFill} pointerEvents="none">
        <BgLayers />
      </BlurTargetView>
      <BlurTarget.Provider value={target}>
        {/* Responsive: full width on phones, centred column on tablets and desktop web. */}
        <View style={{ flex: 1, width: "100%", maxWidth: 960, alignSelf: "center" }}>{children}</View>
      </BlurTarget.Provider>
    </View>
  );
}

/** The web app's blurred glow orbs (w-96 h-96 blur-3xl): soft radial gradients that drift slowly ("animate-float"). */
function Orb({ color, style, delay = 0, size = 480 }: { color: string; style: ViewStyle; delay?: number; size?: number }) {
  const gid = `orb${color.replace(/[^0-9a-z]/gi, "")}`;
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const a = Animated.loop(
      Animated.sequence([
        Animated.delay(delay),
        Animated.timing(v, { toValue: 1, duration: 6000, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
        Animated.timing(v, { toValue: 0, duration: 6000, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
      ]),
    );
    a.start();
    return () => a.stop();
  }, [v, delay]);
  const translateY = v.interpolate({ inputRange: [0, 1], outputRange: [0, -20] });
  return (
    <Animated.View pointerEvents="none" style={[{ position: "absolute", width: size, height: size, transform: [{ translateY }] }, style]}>
      <Svg width="100%" height="100%" viewBox="0 0 100 100">
        <Defs>
          <RadialGradient id={gid} cx="50%" cy="50%" r="50%">
            <Stop offset="0" stopColor={color} stopOpacity={1} />
            <Stop offset="0.5" stopColor={color} stopOpacity={0.7} />
            <Stop offset="1" stopColor={color} stopOpacity={0} />
          </RadialGradient>
        </Defs>
        <Ellipse cx="50" cy="50" rx="50" ry="50" fill={`url(#${gid})`} />
      </Svg>
    </Animated.View>
  );
}

function Orbs() {
  return (
    <>
      <Orb color={c.orbA} style={{ top: "15%", left: -220 }} />
      <Orb color={c.orbB} style={{ bottom: "15%", right: -220 }} delay={1000} />
      {c.statusBar === "light" && <Orb color="rgba(126,34,206,0.10)" style={{ top: "40%", left: "10%" }} delay={500} />}
    </>
  );
}

/** Full-screen page background (same layers as Backdrop) for screens that manage their own layout. */
/**
 * Page background layers.
 * Dark mode everywhere uses the Digits Trading page's background from the web app:
 * from-black via-zinc-950 to-black, a purple-600/30 glow top-left and a fuchsia-600/20 glow on the right.
 * Light mode keeps each page's soft slate background (Digits Trading adds its purple/pink glows).
 */
function BgLayers({ variant = "page" }: { variant?: "page" | "digits" }) {
  const dark = c.statusBar === "light";
  if (dark || variant === "digits") {
    return (
      <>
        <LinearGradient colors={dark ? ["#000000", "#09090B", "#000000"] : ["#F8FAFC", "#FFFFFF", "#F1F5F9"]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} />
        <Orb size={460} color={dark ? "rgba(147,51,234,0.30)" : "rgba(192,132,252,0.20)"} style={{ top: -230, left: -230 }} />
        <Orb size={500} color={dark ? "rgba(192,38,211,0.20)" : "rgba(249,168,212,0.20)"} style={{ top: "33%", right: -250 }} delay={1000} />
      </>
    );
  }
  return (
    <>
      <LinearGradient colors={c.page} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} />
      <LinearGradient colors={c.pageTint} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} />
      <Orbs />
    </>
  );
}

/** Full-screen page background (same layers as Backdrop) for screens that manage their own layout. */
export function PageBackground({ variant = "page" }: { variant?: "page" | "digits" }) {
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <BgLayers variant={variant} />
    </View>
  );
}

/**
 * The web app's "drop-on-top" liquid bubble: a curved shine across the top half and a soft specular highlight.
 * Put it inside any rounded, overflow-hidden surface.
 */
export function DropShine({ radius = 16 }: { radius?: number }) {
  return (
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, { borderRadius: radius, overflow: "hidden" }]}>
      <LinearGradient
        colors={c.shine}
        locations={[0, 0.42, 1]}
        style={{ position: "absolute", left: "3%", right: "3%", top: 0, height: "58%", opacity: 0.85, borderTopLeftRadius: radius, borderTopRightRadius: radius, borderBottomLeftRadius: 400, borderBottomRightRadius: 400 }}
      />
      <Svg style={{ position: "absolute", top: "8%", left: "14%", width: "26%", height: "22%", opacity: 0.75 }} viewBox="0 0 100 100" preserveAspectRatio="none">
        <Defs>
          <RadialGradient id="dropHighlight" cx="50%" cy="50%" r="50%">
            <Stop offset="0" stopColor="#FFFFFF" stopOpacity={0.95} />
            <Stop offset="0.6" stopColor="#FFFFFF" stopOpacity={0.25} />
            <Stop offset="1" stopColor="#FFFFFF" stopOpacity={0} />
          </RadialGradient>
        </Defs>
        <Ellipse cx="50" cy="50" rx="50" ry="50" fill="url(#dropHighlight)" />
      </Svg>
    </View>
  );
}

/** Clear liquid glass surface: background blur + translucent fill + light border, following the Clear / Frosted / Solid setting. */
export function GlassView({ children, style, strong, shine, radius = 16 }: { children?: ReactNode; style?: StyleProp<ViewStyle>; strong?: boolean; shine?: boolean; radius?: number }) {
  const target = useContext(BlurTarget);
  return (
    <View style={[{ borderRadius: radius, borderWidth: 1, borderColor: c.glassBorder, overflow: "hidden" }, style]}>
      {c.blur > 0 && (
        <BlurView
          intensity={c.blur}
          tint={c.statusBar === "light" ? "dark" : "light"}
          blurTarget={Platform.OS === "android" && target ? target : undefined}
          blurMethod={Platform.OS === "android" && target ? "dimezisBlurViewSdk31Plus" : "none"}
          style={StyleSheet.absoluteFill}
        />
      )}
      <View pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: strong ? c.glassStrong : c.glass }]} />
      {shine && <DropShine radius={radius} />}
      {children}
    </View>
  );
}

/** Glass mode switch from the web app's sidebar (Clear / Frosted / Solid). */
export function GlassControl() {
  const mode = useSettings((s) => s.glass ?? "clear");
  const set = useSettings((s) => s.set);
  return (
    <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 8, paddingVertical: 4 }}>
      <Text style={{ color: c.muted, fontSize: 12, fontWeight: "500" }}>Glass</Text>
      <View style={{ flexDirection: "row", borderRadius: 999, backgroundColor: "rgba(127,127,127,0.15)", padding: 2 }}>
        {(["clear", "frosted", "solid"] as const).map((m) => (
          <Pressable key={m} accessibilityLabel={`Glass ${m}`} onPress={() => set({ glass: m })} style={{ paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999, backgroundColor: mode === m ? c.card : "transparent" }}>
            <Text style={{ color: mode === m ? c.text : c.muted, fontSize: 11, fontWeight: "600", textTransform: "capitalize" }}>{m}</Text>
          </Pressable>
        ))}
      </View>
    </View>
  );
}

export function DemoBanner() {
  return null;
}

/** Liquid-glass card (bg-white/5, border-white/10, rounded-2xl). */
export function Glass({ children, style }: { children: ReactNode; style?: ViewStyle | ViewStyle[] }) {
  return <GlassView radius={18} style={[{ padding: 16 }, style as ViewStyle]}>{children}</GlassView>;
}

/** Solid card (bg-zinc-950 border-zinc-800 rounded-3xl). */
export function Panel({ children, style }: { children: ReactNode; style?: ViewStyle | ViewStyle[] }) {
  return <View style={[styles.panel, style as ViewStyle]}>{children}</View>;
}

export function GradientButton({
  title,
  onPress,
  colors = [c.pink, c.purple],
  disabled,
  loading,
  style,
  textStyle,
  left,
}: {
  title: string;
  onPress: () => void;
  colors?: [string, string, ...string[]];
  disabled?: boolean;
  loading?: boolean;
  style?: ViewStyle;
  textStyle?: TextStyle;
  left?: ReactNode;
}) {
  return (
    <Pressable onPress={onPress} disabled={disabled || loading} style={({ pressed }) => [{ opacity: disabled ? 0.5 : pressed ? 0.85 : 1 }, style]}>
      <LinearGradient colors={colors} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={[styles.gbtn, styles.dropShadow]}>
        <DropShine radius={16} />
        {loading ? (
          <ActivityIndicator color="#fff" />
        ) : (
          <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
            {left}
            <Text style={[styles.gbtnText, textStyle]}>{title}</Text>
          </View>
        )}
      </LinearGradient>
    </Pressable>
  );
}

export function OutlineButton({ title, onPress, color = c.text, style, left }: { title: string; onPress: () => void; color?: string; style?: ViewStyle; left?: ReactNode }) {
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [styles.obtn, { opacity: pressed ? 0.8 : 1 }, style]}>
      {left}
      <Text style={{ color, fontWeight: "600", fontSize: 14 }}>{title}</Text>
    </Pressable>
  );
}

export function Input({ label, ...props }: TextInputProps & { label?: string }) {
  return (
    <View style={{ marginBottom: 14 }}>
      {label && <Text style={styles.label}>{label}</Text>}
      <TextInput placeholderTextColor="rgba(255,255,255,0.4)" style={styles.input} {...props} />
    </View>
  );
}

/** Pill tab list (Tabs/TabsTrigger in the web app). Active tab gets the pink → purple gradient. */
export function PillTabs<T extends string>({ tabs, value, onChange }: { tabs: { value: T; label: string }[]; value: T; onChange: (v: T) => void }) {
  return (
    <View style={styles.pillTabs}>
      {tabs.map((t) => {
        const active = t.value === value;
        return (
          <Pressable key={t.value} onPress={() => onChange(t.value)} style={{ flex: 1 }}>
            {active ? (
              <LinearGradient colors={[c.pink, c.purple]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={[styles.pillTab, { overflow: "hidden" }]}>
                <DropShine radius={20} />
                <Text style={[styles.pillText, { color: "#fff" }]}>{t.label}</Text>
              </LinearGradient>
            ) : (
              <View style={styles.pillTab}>
                <Text style={styles.pillText}>{t.label}</Text>
              </View>
            )}
          </Pressable>
        );
      })}
    </View>
  );
}

export function Chip({ text, tone = "neutral" }: { text: string; tone?: "neutral" | "amber" | "emerald" | "pink" }) {
  const map = {
    neutral: { bg: "rgba(127,127,127,0.16)", fg: c.statusBar === "light" ? "#D4D4D8" : "#475569" },
    amber: { bg: "rgba(245,158,11,0.15)", fg: c.statusBar === "light" ? "#FCD34D" : "#B45309" },
    emerald: { bg: "rgba(16,185,129,0.15)", fg: c.statusBar === "light" ? "#6EE7B7" : "#047857" },
    pink: { bg: "rgba(236,72,153,0.18)", fg: c.pinkLight },
  }[tone];
  return (
    <View style={{ backgroundColor: map.bg, borderRadius: 999, paddingHorizontal: 8, paddingVertical: 2 }}>
      <Text style={{ color: map.fg, fontSize: 10, fontWeight: "600", textTransform: "capitalize" }}>{text}</Text>
    </View>
  );
}

const build = () =>
  StyleSheet.create({
  orb: { position: "absolute", width: 384, height: 384, borderRadius: 192 },
  banner: { backgroundColor: c.amber, paddingVertical: 3, paddingHorizontal: 8 },
  bannerText: { color: "#1A1200", fontSize: 9.5, fontWeight: "800", textAlign: "center", letterSpacing: 0.5 },
  glass: { backgroundColor: c.glass, borderColor: c.glassBorder, borderWidth: 1, borderRadius: 18, padding: 16 },
  panel: { backgroundColor: c.bg, borderColor: c.border, borderWidth: 1, borderRadius: 24, padding: 20 },
  dropShadow: { shadowColor: "#000", shadowOpacity: 0.35, shadowRadius: 18, shadowOffset: { width: 0, height: 10 }, elevation: 6 },
  gbtn: { overflow: "hidden", borderRadius: 16, paddingVertical: 15, paddingHorizontal: 18, alignItems: "center", justifyContent: "center" },
  gbtnText: { color: "#fff", fontWeight: "700", fontSize: 15 },
  obtn: {
    flexDirection: "row",
    gap: 8,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: c.border700,
    borderRadius: 12,
    paddingVertical: 11,
    paddingHorizontal: 14,
  },
  label: { color: "rgba(255,255,255,0.8)", fontSize: 13, marginBottom: 6, fontWeight: "500" },
  input: {
    backgroundColor: "rgba(255,255,255,0.10)",
    borderColor: "rgba(255,255,255,0.20)",
    borderWidth: 1,
    borderRadius: 12,
    color: "#fff",
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 15,
  },
  pillTabs: { flexDirection: "row", padding: 4, backgroundColor: c.bg, borderColor: c.border, borderWidth: 1, borderRadius: 24, gap: 4 },
  pillTab: { paddingVertical: 12, borderRadius: 20, alignItems: "center" },
  pillText: { color: c.muted, fontWeight: "700", fontSize: 15 },
  h1: { color: c.text, fontSize: 30, fontWeight: "800", letterSpacing: -0.5 },
  sub: { color: c.muted, fontSize: 15 },
});

export let styles = build();
export function rebuildStyles() {
  styles = build();
}
