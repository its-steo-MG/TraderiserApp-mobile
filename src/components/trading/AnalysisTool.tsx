import { tok } from "@/components/trading/tokens";
import { useEffect, useMemo, useState } from "react";
import { Pressable, ScrollView, Text, View } from "react-native";
import { BarChart3 } from "lucide-react-native";
import { backendTickFeed } from "@/engine/backendTicks";
import { digitPct } from "./DigitStrip";
import { c } from "@/theme";

type Family = "evenodd" | "overunder" | "risefall" | "matchdiff";
const FAMILIES: { id: Family; label: string }[] = [
  { id: "evenodd", label: "Even / Odd" },
  { id: "overunder", label: "Over / Under" },
  { id: "risefall", label: "Rise / Fall" },
  { id: "matchdiff", label: "Matches / Differs" },
];
const WINDOWS = [50, 100, 200, 500];

type MarketRow = {
  name: string;
  digits: number[];
  pct: number[];
  maxIdx: number;
  minIdx: number;
  even: number;
  over4: number;
  bestBarrier: number;
  bestKind: string;
  score: number;
};

function analyze(digits: number[], family: Family): Omit<MarketRow, "name" | "digits" | "pct" | "maxIdx" | "minIdx" | "even" | "over4"> {
  const { pct } = digitPct(digits);
  if (family === "evenodd") {
    const evenScore = pct[0] + pct[2] + pct[4] + pct[6] + pct[8];
    const oddScore = 100 - evenScore;
    return {
      bestBarrier: 0,
      bestKind: evenScore >= oddScore ? "even" : "odd",
      score: Math.max(evenScore, oddScore),
    };
  }
  if (family === "matchdiff") {
    let minIdx = 0;
    pct.forEach((v, i) => {
      if (v < pct[minIdx]) minIdx = i;
    });
    return { bestBarrier: minIdx, bestKind: "differs", score: 100 - pct[minIdx] };
  }
  if (family === "risefall") {
    const rise = pct.slice(5).reduce((a, v) => a + v, 0);
    const fall = 100 - rise;
    return {
      bestBarrier: 0,
      bestKind: rise >= fall ? "rise" : "fall",
      score: Math.max(rise, fall),
    };
  }
  // over/under
  let best = { bestKind: "over", bestBarrier: 5, score: 0 };
  for (let b = 0; b <= 9; b++) {
    const overSum = pct.slice(b + 1).reduce((a, v) => a + v, 0);
    const underSum = pct.slice(0, b).reduce((a, v) => a + v, 0);
    if (b < 9 && overSum > best.score) best = { bestKind: "over", bestBarrier: b, score: overSum };
    if (b > 0 && underSum > best.score) best = { bestKind: "under", bestBarrier: b, score: underSum };
  }
  return best;
}

/** MULTI-MARKET DIGIT SCANNER — PWA-style families + windows, powered by backend ticks. */
export function AnalysisTool({
  onUse,
  markets,
}: {
  onUse: (marketId: string, digit: number, marketName?: string) => void;
  markets?: { id: number | string; name: string; display_name?: string }[];
}) {
  const [family, setFamily] = useState<Family>("matchdiff");
  const [windowSize, setWindowSize] = useState(100);
  const [, force] = useState(0);

  useEffect(() => {
    backendTickFeed.start();
    const names = (markets || []).map((m) => m.name).filter(Boolean);
    if (names.length) backendTickFeed.collectAll(names);
    const unsub = backendTickFeed.subscribe(() => force((n) => n + 1));
    const t = setInterval(() => force((n) => n + 1), 1500);
    return () => {
      clearInterval(t);
      unsub();
    };
  }, [markets?.map((m) => m.name).join("|")]);

  const rows: MarketRow[] = useMemo(() => {
    const list = markets?.length
      ? markets
      : Array.from(
          new Set(
            // fallback: whatever the feed has seen
            [] as string[],
          ),
        ).map((name) => ({ id: name, name }));

    return list
      .map((m) => {
        const hist = backendTickFeed.getMarketHistory(m.name);
        const digits = hist.slice(-windowSize).map((t) => t.lastDigit);
        const { pct, maxIdx, minIdx } = digitPct(digits);
        const even = digits.filter((d) => d % 2 === 0).length / (digits.length || 1);
        const over4 = digits.filter((d) => d > 4).length / (digits.length || 1);
        const a = analyze(digits, family);
        return {
          name: m.display_name || m.name,
          marketId: String(m.id),
          digits,
          pct,
          maxIdx,
          minIdx,
          even,
          over4,
          ...a,
        } as MarketRow & { marketId: string };
      })
      .filter((r) => r.digits.length > 0)
      .sort((a, b) => b.score - a.score);
  }, [markets, family, windowSize, force]);

  return (
    <View style={{ gap: 12, paddingTop: 8 }}>
      <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 8 }}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
          <BarChart3 size={18} color={c.blueLight} />
          <Text style={{ color: c.text, fontWeight: "800", letterSpacing: 1, fontSize: 13 }}>MULTI-MARKET DIGIT SCANNER</Text>
          <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: c.emerald }} />
        </View>
        <View style={{ flexDirection: "row", gap: 4 }}>
          {WINDOWS.map((w) => (
            <Pressable
              key={w}
              onPress={() => setWindowSize(w)}
              style={{
                paddingHorizontal: 8,
                paddingVertical: 4,
                borderRadius: 6,
                backgroundColor: windowSize === w ? c.blue500 : tok().card,
                borderWidth: 1,
                borderColor: windowSize === w ? c.blue500 : tok().border,
              }}
            >
              <Text style={{ color: windowSize === w ? "#fff" : tok().mutedFg, fontSize: 11, fontWeight: "600" }}>{w}t</Text>
            </Pressable>
          ))}
        </View>
      </View>

      <View style={{ flexDirection: "row", backgroundColor: tok().muted, borderRadius: 12, padding: 3, gap: 2 }}>
        {FAMILIES.map((f) => (
          <Pressable
            key={f.id}
            onPress={() => setFamily(f.id)}
            style={{
              flex: 1,
              paddingVertical: 8,
              borderRadius: 9,
              alignItems: "center",
              backgroundColor: family === f.id ? c.blue500 : "transparent",
            }}
          >
            <Text style={{ color: family === f.id ? "#fff" : tok().mutedFg, fontSize: 10, fontWeight: "700", textAlign: "center" }}>
              {f.label}
            </Text>
          </Pressable>
        ))}
      </View>

      <Text style={{ color: c.faint, fontSize: 11 }}>
        Counts from the last {windowSize} backend ticks per market. Describes the past only — next digit is still ~1-in-10.
      </Text>

      {rows.length === 0 ? (
        <Text style={{ color: tok().mutedFg, textAlign: "center", paddingVertical: 32 }}>
          Waiting for backend ticks… open Trader first so markets subscribe.
        </Text>
      ) : (
        rows.map((r: any) => (
          <View
            key={r.marketId || r.name}
            style={{ backgroundColor: tok().card, borderWidth: 1, borderColor: c.border, borderRadius: 16, padding: 14, gap: 8 }}
          >
            <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
              <Text style={{ color: c.text, fontWeight: "700" }}>{r.name}</Text>
              <Text style={{ color: c.faint, fontSize: 12 }}>{r.digits.length} ticks</Text>
            </View>
            <View style={{ flexDirection: "row", gap: 3, alignItems: "flex-end", height: 44 }}>
              {r.pct.map((p: number, d: number) => (
                <View key={d} style={{ flex: 1, alignItems: "center" }}>
                  <View
                    style={{
                      width: "80%",
                      height: Math.max(2, p * 1.6),
                      borderRadius: 3,
                      backgroundColor: d === r.maxIdx ? c.emerald : d === r.minIdx ? c.rose : c.blue500,
                    }}
                  />
                  <Text style={{ color: tok().mutedFg, fontSize: 9 }}>{d}</Text>
                </View>
              ))}
            </View>
            <Text style={{ color: tok().mutedFg, fontSize: 12 }}>
              Most: {r.maxIdx} ({r.pct[r.maxIdx]?.toFixed(0)}%) · Least: {r.minIdx} ({r.pct[r.minIdx]?.toFixed(0)}%) · Even{" "}
              {(r.even * 100).toFixed(0)}% · Over 4 {(r.over4 * 100).toFixed(0)}%
            </Text>
            <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
              <Text style={{ color: c.blueLight, fontSize: 12, fontWeight: "600" }}>
                Signal: {String(r.bestKind).toUpperCase()}
                {r.bestKind === "over" || r.bestKind === "under" || r.bestKind === "differs" || r.bestKind === "matches"
                  ? ` ${r.bestBarrier}`
                  : ""}{" "}
                · score {r.score.toFixed(0)}%
              </Text>
              <Pressable
                onPress={() => onUse(r.marketId, r.bestBarrier ?? r.maxIdx, r.name)}
                style={{ borderWidth: 1, borderColor: c.blue500, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 6 }}
              >
                <Text style={{ color: c.blueLight, fontSize: 12, fontWeight: "600" }}>Open in Trader</Text>
              </Pressable>
            </View>
          </View>
        ))
      )}
    </View>
  );
}
