import { useEffect, useState } from "react";
import { Modal, Pressable, Text, TextInput, View } from "react-native";
import { bidAsk, fxSymbol, useFx } from "@/engine/fx";
import { tap } from "@/lib/haptics";

/** New order: symbol, volume, optional SL/TP, Sell (red) / Buy (blue). */
export function OrderSheet({ symbol, visible, onClose }: { symbol: string; visible: boolean; onClose: () => void }) {
  const price = useFx((f) => f.prices[symbol]);
  const open = useFx((f) => f.open);
  const s = fxSymbol(symbol);
  const { bid, ask } = bidAsk(s, price ?? s.price);
  const [vol, setVol] = useState(0.01);
  const [sl, setSl] = useState("");
  const [tp, setTp] = useState("");
  const [err, setErr] = useState<string | null>(null);
  useEffect(() => {
    if (visible) {
      setErr(null);
      setSl("");
      setTp("");
    }
  }, [visible]);

  const place = (side: "buy" | "sell") => {
    const slN = parseFloat(sl);
    const tpN = parseFloat(tp);
    const id = open({ symbol, side, volume: vol, sl: isNaN(slN) ? undefined : slN, tp: isNaN(tpN) ? undefined : tpN, origin: "manual" });
    if (!id) return setErr("Not enough free margin");
    tap("success");
    onClose();
  };
  const input = { backgroundColor: "#111", borderWidth: 1, borderColor: "rgba(255,255,255,0.1)", borderRadius: 10, color: "#fff", padding: 10, flex: 1 } as const;
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable onPress={onClose} style={{ flex: 1, backgroundColor: "rgba(0,0,0,0.6)", justifyContent: "flex-end" }}>
        <Pressable onPress={() => {}} style={{ backgroundColor: "#0F0F10", borderTopLeftRadius: 20, borderTopRightRadius: 20, padding: 20, paddingBottom: 34, gap: 14, borderTopWidth: 1, borderColor: "rgba(255,255,255,0.08)" }}>
          <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
            <Text style={{ color: "rgba(255,255,255,0.5)" }}>Symbol</Text>
            <Text style={{ color: "#fff", fontWeight: "700" }}>{symbol} · {s.name}</Text>
          </View>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
            <Text style={{ color: "rgba(255,255,255,0.5)", width: 60 }}>Volume</Text>
            {[-0.1, -0.01].map((d) => (
              <Pressable key={d} onPress={() => setVol((v) => Math.max(0.01, +(v + d).toFixed(2)))} style={{ paddingHorizontal: 10, paddingVertical: 8, borderRadius: 8, backgroundColor: "#1C1C1E" }}>
                <Text style={{ color: "#38BDF8" }}>{d}</Text>
              </Pressable>
            ))}
            <Text style={{ color: "#fff", fontSize: 18, fontWeight: "700", flex: 1, textAlign: "center" }}>{vol.toFixed(2)}</Text>
            {[0.01, 0.1].map((d) => (
              <Pressable key={d} onPress={() => setVol((v) => Math.min(50, +(v + d).toFixed(2)))} style={{ paddingHorizontal: 10, paddingVertical: 8, borderRadius: 8, backgroundColor: "#1C1C1E" }}>
                <Text style={{ color: "#38BDF8" }}>+{d}</Text>
              </Pressable>
            ))}
          </View>
          <View style={{ flexDirection: "row", gap: 10 }}>
            <TextInput placeholder="Stop Loss" placeholderTextColor="rgba(255,255,255,0.35)" value={sl} onChangeText={setSl} keyboardType="decimal-pad" style={input} />
            <TextInput placeholder="Take Profit" placeholderTextColor="rgba(255,255,255,0.35)" value={tp} onChangeText={setTp} keyboardType="decimal-pad" style={input} />
          </View>
          {err && <Text style={{ color: "#FB7185" }}>{err}</Text>}
          <View style={{ flexDirection: "row", gap: 10 }}>
            <Pressable onPress={() => place("sell")} style={{ flex: 1, backgroundColor: "#E63946", borderRadius: 12, paddingVertical: 14, alignItems: "center" }}>
              <Text style={{ color: "#fff", fontWeight: "800" }}>Sell</Text>
              <Text style={{ color: "#fff", fontVariant: ["tabular-nums"] }}>{bid.toFixed(s.digits)}</Text>
            </Pressable>
            <Pressable onPress={() => place("buy")} style={{ flex: 1, backgroundColor: "#2F8FEF", borderRadius: 12, paddingVertical: 14, alignItems: "center" }}>
              <Text style={{ color: "#fff", fontWeight: "800" }}>Buy</Text>
              <Text style={{ color: "#fff", fontVariant: ["tabular-nums"] }}>{ask.toFixed(s.digits)}</Text>
            </Pressable>
          </View>
          <Pressable onPress={onClose} style={{ alignItems: "center" }}>
            <Text style={{ color: "rgba(255,255,255,0.5)" }}>Cancel</Text>
          </Pressable>
        </Pressable>
      </Pressable>
    </Modal>
  );
}
