import { useEffect, useRef, useState } from "react";
import { Animated, Easing, Pressable, Text, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { Globe2, Radar, Info } from "lucide-react-native";
import { DropShine } from "@/components/ui";
import { FX_SYMBOLS, fxSymbol, recentPrices } from "@/engine/fx";
import { c } from "@/theme";
import { green, isDark, mutedColor, red, solid } from "./DeskParts";

export type MarketStat = { symbol: string; name: string; rsi: number; atr: number; changePct: number; ups: number; downs: number; samples: number; last: number };

function rsi(p: number[], n = 14) {
  if (p.length <= n) return 50;
  let g = 0, l = 0;
  for (let i = p.length - n; i < p.length; i++) {
    const d = p[i] - p[i - 1];
    if (d > 0) g += d; else l -= d;
  }
  if (g + l === 0) return 50;
  return (100 * g) / (g + l);
}

/** Describes each demo market's last ~2 minutes. Pure description: it predicts nothing. */
export function scanMarkets(): MarketStat[] {
  return FX_SYMBOLS.map((s) => {
    const p = recentPrices(s.symbol);
    let ups = 0, downs = 0, abs = 0;
    for (let i = 1; i < p.length; i++) {
      const d = p[i] - p[i - 1];
      if (d > 0) ups++; else if (d < 0) downs++;
      abs += Math.abs(d);
    }
    const last = p[p.length - 1] ?? s.price;
    return { symbol: s.symbol, name: s.name, rsi: rsi(p), atr: p.length > 1 ? abs / (p.length - 1) : 0, changePct: p.length > 1 ? ((last - p[0]) / p[0]) * 100 : 0, ups, downs, samples: p.length, last };
  }).sort((a, b) => Math.abs(b.changePct) - Math.abs(a.changePct));
}

const PHRASES = ["Reading recent demo prices…", "Computing RSI (14)…", "Measuring average move (ATR)…", "Ranking markets by recent move…"];

/** "AI Signal Bot" tab. Same layout as the web app, but honest: it reports recent statistics, not a forecast. */
export function SignalBot({ onUse }: { onUse: (symbol: string, direction: "rise" | "fall") => void }) {
  const [scanning, setScanning] = useState(false);
  const [phrase, setPhrase] = useState(0);
  const [result, setResult] = useState<MarketStat[] | null>(null);
  const spin = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (!scanning) return;
    const loop = Animated.loop(Animated.timing(spin, { toValue: 1, duration: 1600, easing: Easing.linear, useNativeDriver: true }));
    loop.start();
    let i = 0;
    const iv = setInterval(() => setPhrase(++i % PHRASES.length), 700);
    const done = setTimeout(() => {
      setResult(scanMarkets());
      setScanning(false);
    }, 2800);
    return () => {
      loop.stop();
      clearInterval(iv);
      clearTimeout(done);
    };
  }, [scanning, spin]);

  const scan = () => {
    setResult(null);
    setPhrase(0);
    setScanning(true);
  };

  if (scanning) {
    const rot = spin.interpolate({ inputRange: [0, 1], outputRange: ["0deg", "360deg"] });
    return (
      <View style={{ alignItems: "center", justifyContent: "center", paddingVertical: 80, gap: 24 }}>
        <View style={{ width: 200, height: 200, borderRadius: 100, borderWidth: 2, borderColor: "rgba(34,197,94,0.5)", alignItems: "center", justifyContent: "center" }}>
          <View style={{ position: "absolute", width: 130, height: 130, borderRadius: 65, borderWidth: 1, borderColor: "rgba(34,197,94,0.35)" }} />
          <View style={{ position: "absolute", width: 60, height: 60, borderRadius: 30, borderWidth: 1, borderColor: "rgba(34,197,94,0.35)" }} />
          <Animated.View style={{ position: "absolute", width: 200, height: 200, transform: [{ rotate: rot }] }}>
            <LinearGradient colors={["rgba(34,197,94,0.55)", "rgba(34,197,94,0)"]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={{ position: "absolute", left: 100, top: 99, width: 100, height: 3, borderRadius: 2 }} />
          </Animated.View>
          <Radar size={28} color={green()} />
        </View>
        <Text style={{ color: green(), fontSize: 26, fontWeight: "800", textAlign: "center" }}>{PHRASES[phrase]}</Text>
        <Text style={{ color: isDark() ? "#86EFAC" : "#15803D", fontSize: 15, textAlign: "center" }}>Scanning every demo market's recent prices</Text>
      </View>
    );
  }

  if (result) {
    const top = result[0];
    const dir: "rise" | "fall" = top.changePct >= 0 ? "rise" : "fall";
    const s = fxSymbol(top.symbol);
    return (
      <View style={{ padding: 16, gap: 16 }}>
        <View style={[solid(), { borderRadius: 16, padding: 20, borderColor: isDark() ? "rgba(34,197,94,0.3)" : "#BBF7D0" }]}>
          <Text style={{ color: mutedColor(), fontSize: 12, letterSpacing: 1.2 }}>STRONGEST RECENT MOVE</Text>
          <Text style={{ color: c.text, fontSize: 28, fontWeight: "800", marginTop: 4 }}>{top.symbol}</Text>
          <Text style={{ color: mutedColor(), fontSize: 13 }}>{top.name}</Text>
          <View style={{ flexDirection: "row", gap: 10, marginTop: 16 }}>
            {[
              [`Last ${top.samples}s`, `${top.changePct >= 0 ? "+" : ""}${top.changePct.toFixed(3)}%`, top.changePct >= 0 ? green() : red()],
              ["RSI (14)", top.rsi.toFixed(1), c.text],
              ["Avg move", top.atr.toFixed(s.digits), c.text],
            ].map(([l, v, col]) => (
              <View key={l} style={{ flex: 1, borderRadius: 12, padding: 10, backgroundColor: isDark() ? "#27272A" : "#F8FAFC" }}>
                <Text style={{ color: mutedColor(), fontSize: 11 }}>{l}</Text>
                <Text style={{ color: col, fontSize: 15, fontWeight: "800" }}>{v}</Text>
              </View>
            ))}
          </View>
          <View style={{ marginTop: 16, borderRadius: 12, padding: 12, backgroundColor: isDark() ? "rgba(245,158,11,0.12)" : "#FFFBEB", flexDirection: "row", gap: 8 }}>
            <Info size={16} color={c.amber} />
            <Text style={{ color: isDark() ? "#FCD34D" : "#92400E", fontSize: 12, flex: 1, lineHeight: 18 }}>
              Probability: 50%. Demo prices are a fair random walk, so a past move doesn't change the odds of the next one. This is a description of the last {top.samples} seconds, not a signal.
            </Text>
          </View>
          <Pressable accessibilityRole="button" onPress={() => onUse(top.symbol, dir)} style={{ marginTop: 16, borderRadius: 12, overflow: "hidden" }}>
            <LinearGradient colors={["#22C55E", "#16A34A"]} style={{ paddingVertical: 14, alignItems: "center" }}>
              <DropShine radius={12} />
              <Text style={{ color: "#fff", fontWeight: "800" }}>Open {top.symbol} in Trading Interface</Text>
            </LinearGradient>
          </Pressable>
        </View>
        <View style={[solid(), { borderRadius: 16, padding: 16 }]}>
          <Text style={{ color: c.text, fontWeight: "700", marginBottom: 8 }}>All markets</Text>
          {result.map((m) => (
            <View key={m.symbol} style={{ flexDirection: "row", paddingVertical: 8, borderTopWidth: 1, borderColor: isDark() ? "#27272A" : "#F1F5F9" }}>
              <Text style={{ color: c.text, flex: 1, fontWeight: "600" }}>{m.symbol}</Text>
              <Text style={{ color: mutedColor(), width: 70, fontSize: 12 }}>RSI {m.rsi.toFixed(0)}</Text>
              <Text style={{ color: m.changePct >= 0 ? green() : red(), width: 80, textAlign: "right", fontSize: 12 }}>
                {m.changePct >= 0 ? "+" : ""}
                {m.changePct.toFixed(3)}%
              </Text>
            </View>
          ))}
        </View>
        <ScanButton title="Scan Again" onPress={scan} />
      </View>
    );
  }

  return (
    <View style={{ padding: 24, gap: 28 }}>
      <View style={{ alignItems: "center", gap: 12, marginTop: 24 }}>
        <Text style={{ color: c.text, fontSize: 40, fontWeight: "800", textAlign: "center" }}>AI Signal Bot</Text>
        <Text style={{ color: mutedColor(), fontSize: 18, textAlign: "center" }}>Scans every demo market's recent prices and shows RSI, average move and trend</Text>
      </View>
      <ScanButton title="Scan Overall Markets" onPress={scan} />
      <View style={{ gap: 16, marginTop: 12 }}>
        <View style={[solid(), { borderRadius: 10, padding: 22 }]}>
          <Globe2 size={20} color={green()} />
          <Text style={{ color: c.text, fontWeight: "800", marginTop: 8, marginBottom: 6 }}>Global Coverage</Text>
          <Text style={{ color: mutedColor(), fontSize: 13 }}>Analyzes all demo forex, crypto and metal markets at once.</Text>
        </View>
        <View style={[solid(), { borderRadius: 10, padding: 22 }]}>
          <Radar size={20} color={green()} />
          <Text style={{ color: c.text, fontWeight: "800", marginTop: 8, marginBottom: 6 }}>Honest Scan</Text>
          <Text style={{ color: mutedColor(), fontSize: 13 }}>RSI and ATR describe the past. On a fair market they don't predict the next price, and the bot says so.</Text>
        </View>
      </View>
    </View>
  );
}

function ScanButton({ title, onPress }: { title: string; onPress: () => void }) {
  return (
    <View style={{ alignItems: "center" }}>
      <View style={{ position: "absolute", top: -4, bottom: -4, left: 30, right: 30, borderRadius: 12, backgroundColor: "rgba(34,197,94,0.35)" }} />
      <Pressable accessibilityRole="button" onPress={onPress} style={{ borderRadius: 10, overflow: "hidden" }}>
        <LinearGradient colors={["#22C55E", "#16A34A"]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={{ paddingHorizontal: 44, paddingVertical: 16 }}>
          <DropShine radius={10} />
          <Text style={{ color: "#fff", fontWeight: "800", fontSize: 17 }}>{title}</Text>
        </LinearGradient>
      </Pressable>
    </View>
  );
}
