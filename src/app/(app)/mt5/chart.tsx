import { useMemo, useState } from "react";
import { Modal, Pressable, ScrollView, Text, View } from "react-native";
import { Mt5Header } from "@/components/mt5/Mt5Header";
import { CandleChart } from "@/components/mt5/CandleChart";
import { OrderSheet } from "@/components/mt5/OrderSheet";
import { FX_SYMBOLS, TIMEFRAMES, bidAsk, fxSymbol, useFx, type Timeframe } from "@/engine/fx";
import { useUI } from "@/store/ui";

export default function Chart() {
  const symbol = useUI((u) => u.mt5Symbol);
  const setUI = useUI((u) => u.set);
  const price = useFx((f) => f.prices[symbol]);
  const all = useFx((f) => f.positions);
  const positions = useMemo(() => all.filter((p) => p.symbol === symbol), [all, symbol]);
  const [tf, setTf] = useState<Timeframe>("M1");
  const [pick, setPick] = useState(false);
  const [order, setOrder] = useState(false);
  const s = fxSymbol(symbol);
  const { bid, ask } = bidAsk(s, price ?? s.price);

  return (
    <View style={{ flex: 1, backgroundColor: "#000" }}>
      <Mt5Header
        title={symbol}
        subtitle={`${s.name} · ${tf}`}
        right={
          <Pressable onPress={() => setPick(true)} style={{ paddingHorizontal: 12, paddingVertical: 6, borderRadius: 999, backgroundColor: "rgba(255,255,255,0.08)" }}>
            <Text style={{ color: "#38BDF8", fontWeight: "600" }}>Symbol</Text>
          </Pressable>
        }
      />
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ flexGrow: 0 }} contentContainerStyle={{ gap: 6, padding: 10 }}>
        {TIMEFRAMES.map((t) => (
          <Pressable key={t} onPress={() => setTf(t)} style={{ paddingHorizontal: 12, paddingVertical: 6, borderRadius: 8, backgroundColor: t === tf ? "#1E2937" : "transparent", borderWidth: 1, borderColor: t === tf ? "#38BDF8" : "rgba(255,255,255,0.08)" }}>
            <Text style={{ color: t === tf ? "#38BDF8" : "rgba(255,255,255,0.6)", fontWeight: "600", fontSize: 12 }}>{t}</Text>
          </Pressable>
        ))}
      </ScrollView>
      <View style={{ flexDirection: "row", gap: 8, paddingHorizontal: 10 }}>
        <Pressable onPress={() => setOrder(true)} style={{ flex: 1, backgroundColor: "#E63946", borderRadius: 8, padding: 8 }}>
          <Text style={{ color: "#fff", fontSize: 11, fontWeight: "700" }}>SELL</Text>
          <Text style={{ color: "#fff", fontSize: 16, fontWeight: "800", fontVariant: ["tabular-nums"] }}>{bid.toFixed(s.digits)}</Text>
        </Pressable>
        <Pressable onPress={() => setOrder(true)} style={{ flex: 1, backgroundColor: "#2F8FEF", borderRadius: 8, padding: 8, alignItems: "flex-end" }}>
          <Text style={{ color: "#fff", fontSize: 11, fontWeight: "700" }}>BUY</Text>
          <Text style={{ color: "#fff", fontSize: 16, fontWeight: "800", fontVariant: ["tabular-nums"] }}>{ask.toFixed(s.digits)}</Text>
        </Pressable>
      </View>
      <View style={{ padding: 6, flex: 1 }}>
        <CandleChart symbol={symbol} tf={tf} height={400} lines={positions.flatMap((p) => [{ price: p.openPrice, color: p.side === "buy" ? "#2F8FEF" : "#E63946" }, ...(p.sl ? [{ price: p.sl, color: "#FB7185" }] : []), ...(p.tp ? [{ price: p.tp, color: "#34D399" }] : [])])} />
      </View>
      <OrderSheet symbol={symbol} visible={order} onClose={() => setOrder(false)} />
      <Modal visible={pick} transparent animationType="fade" onRequestClose={() => setPick(false)}>
        <Pressable onPress={() => setPick(false)} style={{ flex: 1, backgroundColor: "rgba(0,0,0,0.7)", justifyContent: "center", padding: 24 }}>
          <View style={{ backgroundColor: "#111", borderRadius: 16, maxHeight: "80%" }}>
            <ScrollView>
              {FX_SYMBOLS.map((x) => (
                <Pressable
                  key={x.symbol}
                  onPress={() => {
                    setUI({ mt5Symbol: x.symbol });
                    setPick(false);
                  }}
                  style={{ padding: 14, borderBottomWidth: 1, borderBottomColor: "rgba(255,255,255,0.05)" }}
                >
                  <Text style={{ color: x.symbol === symbol ? "#38BDF8" : "#fff", fontWeight: "700" }}>{x.symbol}</Text>
                  <Text style={{ color: "rgba(255,255,255,0.4)", fontSize: 12 }}>{x.name}</Text>
                </Pressable>
              ))}
            </ScrollView>
          </View>
        </Pressable>
      </Modal>
    </View>
  );
}
