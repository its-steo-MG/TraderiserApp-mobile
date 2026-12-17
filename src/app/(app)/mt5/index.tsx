import { FlatList, Pressable, Text, View } from "react-native";
import { router } from "expo-router";
import { Mt5Header } from "@/components/mt5/Mt5Header";
import { FX_SYMBOLS, bidAsk, getCandles, useFx } from "@/engine/fx";
import { useUI } from "@/store/ui";

function split(v: number, digits: number) {
  const s = v.toFixed(digits);
  const cut = digits >= 3 ? s.length - 3 : s.length - 2;
  return { big: s.slice(0, cut), small: s.slice(cut) };
}

/** Quotes list (bid / ask with big pips), styled like the web MT5 page. */
export default function Quotes() {
  const prices = useFx((f) => f.prices);
  const setUI = useUI((u) => u.set);
  const now = new Date();
  const time = now.toTimeString().slice(0, 8);
  return (
    <View style={{ flex: 1, backgroundColor: "#000" }}>
      <Mt5Header title="Quotes" subtitle="MT5-style demo terminal · simulated prices" />
      <FlatList
        data={FX_SYMBOLS}
        keyExtractor={(s) => s.symbol}
        contentContainerStyle={{ paddingBottom: 110 }}
        ItemSeparatorComponent={() => <View style={{ height: 1, backgroundColor: "rgba(255,255,255,0.05)" }} />}
        renderItem={({ item: s }) => {
          const price = prices[s.symbol] ?? s.price;
          const d1 = getCandles(s.symbol, "D1");
          const open = d1[d1.length - 1]?.o ?? price;
          const change = price - open;
          const pct = (change / open) * 100;
          const col = change >= 0 ? "#38BDF8" : "#FB7185";
          const { bid, ask } = bidAsk(s, price);
          const b = split(bid, s.digits);
          const a = split(ask, s.digits);
          const day = d1[d1.length - 1];
          return (
            <Pressable
              onPress={() => {
                setUI({ mt5Symbol: s.symbol });
                router.replace("/mt5/chart");
              }}
              style={{ flexDirection: "row", alignItems: "center", paddingHorizontal: 16, paddingVertical: 12, gap: 14 }}
            >
              <View style={{ flex: 1 }}>
                <Text style={{ fontSize: 11 }}>
                  <Text style={{ color: "rgba(255,255,255,0.6)" }}>
                    {change >= 0 ? "+" : ""}
                    {change.toFixed(s.digits)}{" "}
                  </Text>
                  <Text style={{ color: col }}>{pct.toFixed(2)}%</Text>
                </Text>
                <Text style={{ color: "#fff", fontWeight: "800", fontSize: 15, letterSpacing: 0.5 }}>{s.symbol}</Text>
                <Text style={{ color: "rgba(255,255,255,0.4)", fontSize: 11 }}>{time}</Text>
              </View>
              {[
                { v: b, sub: `L: ${day ? day.l.toFixed(s.digits) : "—"}` },
                { v: a, sub: `H: ${day ? day.h.toFixed(s.digits) : "—"}` },
              ].map((x, i) => (
                <View key={i} style={{ alignItems: "flex-end", minWidth: 92 }}>
                  <Text style={{ color: col, fontVariant: ["tabular-nums"] }}>
                    <Text style={{ fontSize: 15 }}>{x.v.big}</Text>
                    <Text style={{ fontSize: 22, fontWeight: "700" }}>{x.v.small}</Text>
                  </Text>
                  <Text style={{ color: "rgba(255,255,255,0.4)", fontSize: 10 }}>{x.sub}</Text>
                </View>
              ))}
            </Pressable>
          );
        }}
      />
    </View>
  );
}
