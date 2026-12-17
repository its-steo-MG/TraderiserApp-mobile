import { Text, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { TradingViewChart } from "@/components/TradingViewChart";
import { c } from "@/theme";

/** Same card as the web app's dashboard TradingViewWidget section. */
export function MarketChartCard({ symbol }: { symbol: string }) {
  const dark = c.statusBar === "light";
  return (
    <View style={{ borderRadius: 16, borderWidth: 1, borderColor: dark ? "#27272A" : "#E0E7FF", overflow: "hidden" }}>
      <LinearGradient colors={dark ? ["#09090B", "#09090B", "#09090B"] : ["#FFFFFF", "rgba(238,242,255,0.6)", "#F0F9FF"]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ padding: 16 }}>
        <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 12 }}>
          <View>
            <Text style={{ color: c.text, fontSize: 17, fontWeight: "700" }}>Portfolio performance</Text>
            <Text style={{ color: c.muted, fontSize: 12 }}>{symbol} · live market data</Text>
          </View>
          <View style={{ borderRadius: 999, borderWidth: 1, borderColor: dark ? "#065F46" : "#A7F3D0", backgroundColor: dark ? "#022C22" : "#ECFDF5", paddingHorizontal: 12, paddingVertical: 4 }}>
            <Text style={{ color: dark ? "#34D399" : "#047857", fontSize: 12, fontWeight: "700" }}>● Live</Text>
          </View>
        </View>
        <View style={{ borderRadius: 12, borderWidth: 1, borderColor: dark ? "#27272A" : "#E0E7FF", overflow: "hidden", backgroundColor: dark ? "transparent" : "#fff" }}>
          <TradingViewChart symbol={symbol} height={420} />
        </View>
      </LinearGradient>
    </View>
  );
}
