import { tok } from "@/components/trading/tokens";
import { Pressable, Text, View } from "react-native";
import { c } from "@/theme";

export const WINDOW_OPTIONS = [50, 100, 500, 1000];

export function digitPct(digits: number[]) {
  const counts = Array(10).fill(0) as number[];
  digits.forEach((d) => counts[d]++);
  const total = digits.length || 1;
  const pct = counts.map((n) => (n / total) * 100);
  const maxIdx = pct.indexOf(Math.max(...pct));
  const minIdx = pct.indexOf(Math.min(...pct));
  return { pct, maxIdx, minIdx };
}

type Props = {
  pct: number[];
  maxIdx: number;
  minIdx: number;
  currentDigit: number | null;
  selected?: number | null;
  onSelect?: (d: number) => void;
  highlight?: { digit: number; color: "green" | "red" } | null;
  windowSize: number;
  available: number;
  onWindowChange: (n: number) => void;
  size?: number;
};

/** Ten last-digit circles with frequency %, LIVE marker, max (green) / min (red) borders. */
export function DigitStrip({ pct, maxIdx, minIdx, currentDigit, selected, onSelect, highlight, windowSize, available, onWindowChange, size }: Props) {
  return (
    <View style={{ gap: 8 }}>
      <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingHorizontal: 4 }}>
        <Text style={{ color: tok().mutedFg, fontSize: 11 }}>Last digit stats ({Math.min(windowSize || 100, available || 0)} ticks)</Text>
        <View style={{ flexDirection: "row", gap: 4 }}>
          {WINDOW_OPTIONS.map((n) => (
            <Pressable
              key={n}
              onPress={() => onWindowChange(n)}
              style={{ paddingHorizontal: 8, paddingVertical: 2, borderRadius: 6, borderWidth: 1, backgroundColor: windowSize === n ? c.text : tok().card, borderColor: windowSize === n ? c.text : tok().border }}
            >
              <Text style={{ fontSize: 11, color: windowSize === n ? c.bg : tok().mutedFg }}>{n}</Text>
            </Pressable>
          ))}
        </View>
      </View>
      <View style={{ flexDirection: "row", justifyContent: "space-between", paddingTop: 12, paddingBottom: 10 }}>
        {pct.map((p, i) => {
          const isCur = i === currentDigit;
          const isSel = i === selected;
          const hl = highlight?.digit === i ? highlight.color : null;
          const bg = hl === "green" ? c.emerald : hl === "red" ? c.rose : isCur ? c.blue500 : tok().card;
          const border = isCur ? c.blueLight : i === maxIdx ? c.emerald : i === minIdx ? c.rose : tok().border;
          const pctColor = isCur || hl ? "rgba(255,255,255,0.9)" : i === maxIdx ? c.emeraldLight : i === minIdx ? c.roseLight : tok().mutedFg;
          const d = size ?? 32;
          return (
            <Pressable key={i} onPress={() => onSelect?.(i)} style={{ alignItems: "center", width: `${100 / 10}%` }}>
              {isCur && <Text style={{ position: "absolute", top: -12, color: "#93C5FD", fontSize: 8, fontWeight: "800" }}>LIVE</Text>}
              <View
                style={{
                  width: d,
                  height: d,
                  borderRadius: d / 2,
                  backgroundColor: bg,
                  borderWidth: isSel && !isCur ? 2 : 1,
                  borderColor: isSel && !isCur ? c.orange : border,
                  alignItems: "center",
                  justifyContent: "center",
                  transform: [{ scale: isCur || hl ? 1.1 : 1 }],
                  shadowColor: isCur ? c.blueLight : "transparent",
                  shadowOpacity: isCur ? 0.6 : 0,
                  shadowRadius: 6,
                }}
              >
                <Text style={{ color: isCur || hl ? "#fff" : c.text, fontWeight: "700", fontSize: d > 40 ? 16 : 11 }}>{i}</Text>
                <Text style={{ color: pctColor, fontSize: d > 40 ? 10 : 7 }}>{p.toFixed(1)}%</Text>
              </View>
              {isSel && !isCur && <Text style={{ position: "absolute", bottom: -12, color: c.orange, fontSize: 9 }}>▼</Text>}
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}
