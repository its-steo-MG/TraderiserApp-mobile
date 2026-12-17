import { tok } from "@/components/trading/tokens";
import { useEffect, useState } from "react";
import { Pressable, Text, View } from "react-native";
import { c } from "@/theme";
import type { ContractType } from "@/engine/contracts";

function isTargeted(kind: ContractType | undefined, selected: number | null | undefined, d: number) {
  if (selected == null || !kind) return false;
  switch (kind) {
    case "over":
    case "rise":
      return d > selected;
    case "under":
    case "fall":
      return d < selected;
    case "matches":
      return d === selected;
    case "differs":
      return d !== selected;
    case "even":
      return d % 2 === 0;
    case "odd":
      return d % 2 === 1;
    default:
      return false;
  }
}

/** Manual Trader view: large digit circles replace the chart. Win/loss flash matches PWA. */
export function ManualTrader({
  pct,
  maxIdx,
  minIdx,
  currentDigit,
  price,
  selected,
  onSelect,
  marketName,
  lastResult,
  kind,
  windowSize = 100,
}: {
  pct: number[];
  maxIdx: number;
  minIdx: number;
  currentDigit: number | null;
  price: string;
  selected: number | null;
  onSelect: (d: number) => void;
  marketName: string;
  lastResult: { won: boolean; digit: number; id?: string | number } | null;
  kind?: ContractType;
  windowSize?: number;
}) {
  const [flash, setFlash] = useState<{ digit: number; isWin: boolean } | null>(null);

  useEffect(() => {
    if (!lastResult || lastResult.digit === undefined || lastResult.digit === null) return;
    setFlash({ digit: lastResult.digit, isWin: lastResult.won });
    const t = setTimeout(() => setFlash(null), 1400);
    return () => clearTimeout(t);
  }, [lastResult?.digit, lastResult?.won, (lastResult as any)?.id]);

  return (
    <View style={{ flex: 1, paddingTop: 48, paddingHorizontal: 12, paddingBottom: 12 }}>
      <View style={{ alignItems: "center", marginBottom: 10 }}>
        <Text style={{ color: tok().mutedFg, fontSize: 10, letterSpacing: 2, textTransform: "uppercase" }}>
          {marketName || "Live market"}
        </Text>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 8, marginTop: 2 }}>
          <Text style={{ color: c.text, fontSize: 24, fontWeight: "800", fontVariant: ["tabular-nums"] }}>{price}</Text>
          {currentDigit != null && (
            <View
              style={{
                minWidth: 28,
                height: 28,
                borderRadius: 8,
                alignItems: "center",
                justifyContent: "center",
                paddingHorizontal: 6,
                backgroundColor: flash
                  ? flash.isWin
                    ? c.emerald
                    : c.rose
                  : "rgba(59,130,246,0.2)",
                borderWidth: flash ? 0 : 1,
                borderColor: "rgba(59,130,246,0.4)",
              }}
            >
              <Text style={{ color: flash ? "#fff" : c.blueLight, fontWeight: "800", fontSize: 14 }}>{currentDigit}</Text>
            </View>
          )}
        </View>
        <Text style={{ color: tok().mutedFg, fontSize: 10, marginTop: 2 }}>
          Last-digit distribution · last {windowSize} ticks
        </Text>
        {lastResult && (
          <Text style={{ color: lastResult.won ? c.emeraldLight : c.roseLight, fontSize: 12, fontWeight: "700", marginTop: 4 }}>
            Last contract {lastResult.won ? "won" : "lost"} on digit {lastResult.digit}
          </Text>
        )}
      </View>
      <View style={{ flexDirection: "row", flexWrap: "wrap", justifyContent: "center", gap: 10 }}>
        {pct.map((p, i) => {
          const isCur = i === currentDigit;
          const isSel = i === selected;
          const inTrade = isTargeted(kind, selected, i);
          const isFlash = flash?.digit === i;
          const ringColor = i === maxIdx ? c.emerald : i === minIdx ? c.rose : c.blue500;
          return (
            <Pressable key={i} onPress={() => onSelect(i)} style={{ alignItems: "center", gap: 2 }}>
              <View
                style={{
                  width: 54,
                  height: 54,
                  borderRadius: 27,
                  alignItems: "center",
                  justifyContent: "center",
                  // outer ring intensity ≈ frequency
                  backgroundColor: ringColor,
                  opacity: 1,
                  transform: [{ scale: isCur || isFlash ? 1.12 : 1 }],
                }}
              >
                <View
                  style={{
                    width: 42,
                    height: 42,
                    borderRadius: 21,
                    alignItems: "center",
                    justifyContent: "center",
                    backgroundColor: isFlash
                      ? flash?.isWin
                        ? c.emerald
                        : c.rose
                      : isCur
                        ? c.blue500
                        : inTrade
                          ? tok().card
                          : tok().card,
                    borderWidth: isFlash ? 0 : isSel ? 2.5 : inTrade ? 1.5 : 1,
                    borderColor: isFlash
                      ? "transparent"
                      : isSel
                        ? c.orange
                        : inTrade
                          ? "rgba(16,185,129,0.55)"
                          : i === maxIdx
                            ? c.emerald
                            : i === minIdx
                              ? c.rose
                              : tok().border,
                  }}
                >
                  <Text style={{ color: isFlash || isCur ? "#fff" : inTrade ? c.emeraldLight : c.text, fontSize: 18, fontWeight: "800" }}>
                    {i}
                  </Text>
                  <Text style={{ color: isFlash || isCur ? "rgba(255,255,255,0.9)" : tok().mutedFg, fontSize: 9 }}>
                    {p.toFixed(1)}%
                  </Text>
                </View>
              </View>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}
