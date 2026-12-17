import { useWallet } from "@/store/wallet";
import { useMemo, useState } from "react";
import { FlatList, Pressable, Text, View } from "react-native";
import { Mt5Header } from "@/components/mt5/Mt5Header";
import { fxSymbol, useFx } from "@/engine/fx";

const fmt = (n: number) => n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 }).replace(/,/g, " ");

export default function History() {
  const closed = useFx((f) => f.closed);
  const balance = useWallet((w) => w.balance);
  const [tab, setTab] = useState<"positions" | "deals">("positions");
  const totals = useMemo(() => {
    const profit = closed.reduce((a, t) => a + Math.max(0, t.profit), 0);
    const loss = closed.reduce((a, t) => a + Math.min(0, t.profit), 0);
    return { profit, loss, net: profit + loss };
  }, [closed]);
  return (
    <View style={{ flex: 1, backgroundColor: "#000" }}>
      <Mt5Header title="History" subtitle="All symbols" />
      <View style={{ flexDirection: "row", margin: 12, backgroundColor: "#1C1C1E", borderRadius: 10, padding: 3 }}>
        {(["positions", "deals"] as const).map((k) => (
          <Pressable key={k} onPress={() => setTab(k)} style={{ flex: 1, paddingVertical: 8, borderRadius: 8, alignItems: "center", backgroundColor: tab === k ? "#2C2C2E" : "transparent" }}>
            <Text style={{ color: "#fff", textTransform: "capitalize", fontWeight: "600" }}>{k}</Text>
          </Pressable>
        ))}
      </View>
      <FlatList
        data={closed}
        keyExtractor={(t) => t.id}
        contentContainerStyle={{ paddingBottom: 110 }}
        ListEmptyComponent={<Text style={{ color: "rgba(255,255,255,0.4)", textAlign: "center", paddingVertical: 40 }}>{tab === "deals" ? "No deals" : "No closed positions"}</Text>}
        ListFooterComponent={
          closed.length ? (
            <View style={{ padding: 16, gap: 4 }}>
              {[
                ["Profit:", fmt(totals.profit)],
                ["Loss:", fmt(totals.loss)],
                ["Net:", fmt(totals.net)],
                ["Balance", fmt(balance)],
              ].map(([k, v]) => (
                <View key={k} style={{ flexDirection: "row", justifyContent: "space-between" }}>
                  <Text style={{ color: "rgba(255,255,255,0.7)" }}>{k}</Text>
                  <Text style={{ color: "#fff", fontWeight: "700" }}>{v}</Text>
                </View>
              ))}
            </View>
          ) : undefined
        }
        renderItem={({ item: t }) => {
          const s = fxSymbol(t.symbol);
          return (
            <View style={{ flexDirection: "row", paddingHorizontal: 16, paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: "rgba(255,255,255,0.05)" }}>
              <View style={{ flex: 1 }}>
                <Text style={{ color: "#fff", fontWeight: "700" }}>
                  {t.symbol}, <Text style={{ color: t.side === "buy" ? "#38BDF8" : "#FB7185" }}>{t.side} {t.volume.toFixed(2)}</Text>
                </Text>
                <Text style={{ color: "rgba(255,255,255,0.5)", fontSize: 12 }}>
                  {tab === "deals" ? `${new Date(t.openedAt).toLocaleString()} in · ${new Date(t.closedAt).toLocaleTimeString()} out` : `${t.openPrice.toFixed(s.digits)} → ${t.closePrice.toFixed(s.digits)} · ${t.reason.toUpperCase()}`}
                </Text>
              </View>
              <Text style={{ color: t.profit >= 0 ? "#38BDF8" : "#FB7185", fontWeight: "700" }}>{fmt(t.profit)}</Text>
            </View>
          );
        }}
      />
    </View>
  );
}
