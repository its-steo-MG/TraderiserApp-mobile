import { useWallet } from "@/store/wallet";
import { useState } from "react";
import { FlatList, Pressable, Text, View } from "react-native";
import { MoreVertical, Plus } from "lucide-react-native";
import { Mt5Header } from "@/components/mt5/Mt5Header";
import { OrderSheet } from "@/components/mt5/OrderSheet";
import { fxSymbol, positionMargin, positionProfit, useFx } from "@/engine/fx";
import { useUI } from "@/store/ui";
import { confirm } from "@/lib/confirm";

const fmt = (n: number) => (n || 0).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 }).replace(/,/g, " ");

/** Trade tab: account block (balance, equity, margin, free margin, level) and open positions. */
export default function Trade() {
  const { positions, prices, leverage, close, closeWhere, resetAccount } = useFx();
  const balance = useWallet((w) => w.balance);
  const symbol = useUI((u) => u.mt5Symbol);
  const [order, setOrder] = useState(false);
  const [menu, setMenu] = useState(false);
  const pnl = positions.reduce((a, p) => a + positionProfit(p, prices[p.symbol]), 0);
  const margin = positions.reduce((a, p) => a + positionMargin(p, prices[p.symbol], leverage), 0);
  const equity = balance + pnl;
  const rows: [string, string][] = [
    ["Balance:", fmt(balance)],
    ["Equity:", fmt(equity)],
    ["Margin:", fmt(margin)],
    ["Free margin:", fmt(equity - margin)],
    ["Margin Level (%):", margin > 0 ? fmt((equity / margin) * 100) : "—"],
  ];
  return (
    <View style={{ flex: 1, backgroundColor: "#000" }}>
      <Mt5Header
        title="Trade"
        subtitle={`${pnl >= 0 ? "" : "-"}${fmt(Math.abs(pnl))} V$`}
        subtitleColor={pnl >= 0 ? "#38BDF8" : "#FB7185"}
        right={
          <View style={{ flexDirection: "row", gap: 6 }}>
            <Pressable onPress={() => setOrder(true)} style={{ padding: 8 }} accessibilityLabel="New order">
              <Plus size={22} color="#fff" />
            </Pressable>
            <Pressable onPress={() => setMenu(!menu)} style={{ padding: 8 }}>
              <MoreVertical size={22} color="#fff" />
            </Pressable>
          </View>
        }
      />
      {menu && (
        <View style={{ position: "absolute", right: 12, top: 110, zIndex: 50, backgroundColor: "#1C1C1E", borderRadius: 12, paddingVertical: 4, minWidth: 200 }}>
          {[
            ["Close all", () => closeWhere(() => true)],
            ["Close profitable", () => closeWhere((p) => positionProfit(p, prices[p.symbol]) > 0)],
            ["Close losing", () => closeWhere((p) => positionProfit(p, prices[p.symbol]) < 0)],
            ["Reset demo account", () => confirm("Reset demo account", "Close everything and set balance back to V$100,000?", resetAccount, "Reset")],
          ].map(([l, fn]) => (
            <Pressable
              key={l as string}
              onPress={() => {
                setMenu(false);
                (fn as () => void)();
              }}
              style={{ paddingHorizontal: 16, paddingVertical: 12 }}
            >
              <Text style={{ color: "#fff" }}>{l as string}</Text>
            </Pressable>
          ))}
        </View>
      )}
      <View style={{ paddingHorizontal: 16, paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: "rgba(255,255,255,0.05)" }}>
        {rows.map(([k, v]) => (
          <View key={k} style={{ flexDirection: "row", justifyContent: "space-between", paddingVertical: 2 }}>
            <Text style={{ color: "rgba(255,255,255,0.85)", fontWeight: "600" }}>{k}</Text>
            <View style={{ flex: 1, borderBottomWidth: 1, borderStyle: "dotted", borderBottomColor: "rgba(255,255,255,0.2)", marginHorizontal: 6, marginBottom: 4 }} />
            <Text style={{ color: "#fff", fontWeight: "600", fontVariant: ["tabular-nums"] }}>{v}</Text>
          </View>
        ))}
      </View>
      <Text style={{ color: "rgba(255,255,255,0.5)", paddingHorizontal: 16, paddingTop: 10, paddingBottom: 4, fontSize: 13 }}>Positions</Text>
      <FlatList
        data={positions}
        keyExtractor={(p) => p.id}
        contentContainerStyle={{ paddingBottom: 110 }}
        ListEmptyComponent={<Text style={{ color: "rgba(255,255,255,0.4)", textAlign: "center", paddingVertical: 40 }}>No open positions</Text>}
        renderItem={({ item: p }) => {
          const s = fxSymbol(p.symbol);
          const pr = positionProfit(p, prices[p.symbol]);
          return (
            <Pressable onLongPress={() => close(p.id)} style={{ flexDirection: "row", paddingHorizontal: 16, paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: "rgba(255,255,255,0.05)" }}>
              <View style={{ flex: 1 }}>
                <Text style={{ color: "#fff", fontWeight: "700" }}>
                  {p.symbol}, <Text style={{ color: p.side === "buy" ? "#38BDF8" : "#FB7185" }}>{p.side} {p.volume.toFixed(2)}</Text>
                  {p.origin === "ea" ? <Text style={{ color: "rgba(255,255,255,0.4)" }}> · EA</Text> : null}
                </Text>
                <Text style={{ color: "rgba(255,255,255,0.5)", fontSize: 12, fontVariant: ["tabular-nums"] }}>
                  {p.openPrice.toFixed(s.digits)} → {(prices[p.symbol] ?? 0).toFixed(s.digits)}
                  {p.sl ? `  SL ${p.sl}` : ""}
                  {p.tp ? `  TP ${p.tp}` : ""}
                </Text>
              </View>
              <View style={{ alignItems: "flex-end", gap: 4 }}>
                <Text style={{ color: pr >= 0 ? "#38BDF8" : "#FB7185", fontWeight: "700", fontVariant: ["tabular-nums"] }}>{fmt(pr)}</Text>
                <Pressable onPress={() => close(p.id)} style={{ paddingHorizontal: 10, paddingVertical: 3, borderRadius: 6, backgroundColor: "rgba(255,255,255,0.08)" }}>
                  <Text style={{ color: "#fff", fontSize: 11 }}>Close</Text>
                </Pressable>
              </View>
            </Pressable>
          );
        }}
      />
      <OrderSheet symbol={symbol} visible={order} onClose={() => setOrder(false)} />
    </View>
  );
}
