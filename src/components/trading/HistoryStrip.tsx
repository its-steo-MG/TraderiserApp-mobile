import { tok } from "@/components/trading/tokens";
import { Text, View } from "react-native";
import { c, signed } from "@/theme";

export function HistoryStrip({ history, netPnl }: { history: ("W" | "L")[]; netPnl: number }) {
  const w = history.filter((x) => x === "W").length;
  const l = history.length - w;
  const rate = history.length ? Math.round((w / history.length) * 100) : 0;
  return (
    <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", borderRadius: 8, backgroundColor: tok().card, borderWidth: 1, borderColor: c.border, paddingHorizontal: 16, paddingVertical: 12 }}>
      <View style={{ flexDirection: "row", gap: 10, alignItems: "center" }}>
        <Text style={{ color: c.text, fontWeight: "700", fontSize: 12, letterSpacing: 1 }}>LAST {history.length}</Text>
        <Text style={{ color: c.emeraldLight, fontWeight: "700", fontSize: 12 }}>{w}W</Text>
        <Text style={{ color: tok().mutedFg }}>·</Text>
        <Text style={{ color: c.roseLight, fontWeight: "700", fontSize: 12 }}>{l}L</Text>
        {history.length > 0 && <Text style={{ color: tok().mutedFg, fontSize: 12 }}>· {rate}%</Text>}
      </View>
      <Text style={{ color: netPnl >= 0 ? c.emeraldLight : c.roseLight, fontWeight: "700", fontSize: 15 }}>{signed(netPnl)}</Text>
    </View>
  );
}
