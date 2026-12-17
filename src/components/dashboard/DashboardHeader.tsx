import { DropShine, GlassView } from "@/components/ui";
import { Image, Text, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { Chip } from "@/components/ui";
import { c } from "@/theme";

export function DashboardHeader({ username, accountType = "demo" }: { username: string; accountType?: string }) {
  // Only demo / mt5-demo / deriv-demo are practice. Real accounts are Live.
  const practice = accountType === "demo" || accountType === "mt5-demo" || accountType === "deriv-demo";
  const hour = new Date().getHours();
  const greeting = hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening";
  const typeLabel =
    accountType === "pro-fx" ? "Pro-FX" :
    accountType === "mt5" ? "MT5" :
    accountType === "mt5-demo" ? "MT5 Demo" :
    accountType === "demo" ? "Demo" :
    accountType === "standard" ? "Standard" :
    accountType;
  return (
    <GlassView radius={16}>
      <LinearGradient colors={["rgba(255,255,255,0.10)", "transparent"]} style={{ position: "absolute", left: 0, right: 0, top: 0, height: "50%" }} />
      <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 16, paddingVertical: 12, gap: 12 }}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 12, flex: 1 }}>
          <Image source={require("../../../assets/images/logo.png")} style={{ width: 40, height: 40, borderRadius: 12, borderWidth: 1, borderColor: "rgba(255,255,255,0.2)" }} />
          <View style={{ flex: 1 }}>
            <Text style={{ color: c.muted, fontSize: 10, fontWeight: "500", letterSpacing: 1.4, textTransform: "uppercase" }}>{greeting}</Text>
            <Text numberOfLines={1} style={{ color: c.text, fontSize: 18, fontWeight: "700" }}>
              {username}
            </Text>
            <View style={{ flexDirection: "row", gap: 6, marginTop: 6 }}>
              <Chip text={typeLabel} />
              <Chip text={practice ? "Practice" : "Live"} tone={practice ? "amber" : "emerald"} />
            </View>
          </View>
        </View>
        <View style={{ borderRadius: 16, borderWidth: 1, borderColor: c.glassBorder, backgroundColor: c.glassStrong, paddingHorizontal: 12, paddingVertical: 8, alignItems: "center", overflow: "hidden" }}>
          <DropShine radius={16} />
          <Image source={require("../../../assets/images/logo.png")} style={{ width: 36, height: 36 }} />
          <Text style={{ color: c.muted, fontSize: 9, fontWeight: "500", marginTop: 2 }}>Traderiser</Text>
        </View>
      </View>
    </GlassView>
  );
}
