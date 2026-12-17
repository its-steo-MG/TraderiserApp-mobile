import { DropShine } from "@/components/ui";
import { Pressable, Text, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { money } from "@/theme";

export type Side = { label: string; payout: number; pct: number; tone: "green" | "red"; onPress: () => void; disabled?: boolean };

function Btn({ s }: { s: Side }) {
  const colors: [string, string] = s.tone === "green" ? ["#10B981", "#059669"] : ["#F43F5E", "#E11D48"];
  return (
    <Pressable onPress={s.onPress} disabled={s.disabled} style={({ pressed }) => ({ flex: 1, opacity: s.disabled ? 0.6 : pressed ? 0.85 : 1 })}>
      <LinearGradient colors={colors} style={{ overflow: "hidden", borderRadius: 28, paddingHorizontal: 18, paddingVertical: 16, flexDirection: "row", justifyContent: "space-between" }}>
        <DropShine radius={28} />
        <View>
          <Text style={{ color: "#fff", fontSize: 19, fontWeight: "800" }}>{s.label}</Text>
          <Text style={{ color: "rgba(255,255,255,0.9)", fontSize: 12, marginTop: 2 }}>{s.pct.toFixed(1)}%</Text>
        </View>
        <View style={{ alignItems: "flex-end" }}>
          <Text style={{ color: "#fff", fontSize: 14, fontWeight: "800" }}>{money(s.payout)}</Text>
          <Text style={{ color: "rgba(255,255,255,0.9)", fontSize: 10 }}>Payout</Text>
        </View>
      </LinearGradient>
    </Pressable>
  );
}

export function TradeButtons({ left, right }: { left: Side; right: Side }) {
  return (
    <View style={{ flexDirection: "row", gap: 8 }}>
      <Btn s={left} />
      <Btn s={right} />
    </View>
  );
}
