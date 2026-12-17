import { Image, Pressable, Text, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { Eye, EyeOff, TrendingUp, Zap } from "lucide-react-native";
import type { AccountType } from "@/store/accounts";
import { accountIcon } from "@/components/AccountSwitcher";
import { money } from "@/theme";

/** Balance card with the web app's per-account colours: blue demo, orange standard, purple Pro-FX, teal MT5, amber MT5 demo. */
export function BalanceCard({ balance, username, show, onToggle, accountType = "demo" }: { balance: number; username: string; show: boolean; onToggle: () => void; accountType?: AccountType }) {
  const isProFx = accountType === "pro-fx";
  const isMt5 = accountType === "mt5";
  const isMt5Demo = accountType === "mt5-demo";
  const isDemo = accountType === "demo" || isMt5Demo;
  const colors: [string, string] = isProFx ? ["#9333EA", "#6B21A8"] : isMt5 ? ["#0D9488", "#115E59"] : isMt5Demo ? ["#F59E0B", "#B45309"] : isDemo ? ["#2563EB", "#1E40AF"] : ["#F97316", "#C2410C"];
  const label = isMt5Demo ? "MT5 Demo" : isDemo ? "Demo" : isMt5 ? "MT5-style" : isProFx ? "Pro-FX" : "Standard";
  return (
    <LinearGradient colors={colors} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ borderRadius: 28, borderWidth: 1, borderColor: "rgba(255,255,255,0.3)", padding: 24, overflow: "hidden" }}>
      <View style={{ position: "absolute", right: -32, bottom: -40, width: 144, height: 144, borderRadius: 72, backgroundColor: "rgba(255,255,255,0.15)" }} />
      <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start" }}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 12, flexShrink: 1 }}>
          <View style={{ width: 44, height: 44, borderRadius: 16, borderWidth: 1, borderColor: "rgba(255,255,255,0.3)", backgroundColor: "rgba(255,255,255,0.15)", overflow: "hidden", alignItems: "center", justifyContent: "center" }}>
            <Image source={accountIcon(accountType)} style={{ width: 36, height: 36, borderRadius: 18 }} />
          </View>
          <View style={{ flexShrink: 1 }}>
            <Text numberOfLines={1} style={{ color: "rgba(255,255,255,0.8)", fontSize: 11, letterSpacing: 1.6, textTransform: "uppercase" }}>{label} account</Text>
            <Text style={{ color: "#fff", fontSize: 18, fontWeight: "700" }}>{label}</Text>
          </View>
        </View>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 6, borderRadius: 999, borderWidth: 1, borderColor: "rgba(255,255,255,0.3)", backgroundColor: "rgba(255,255,255,0.2)", paddingHorizontal: 12, paddingVertical: 4 }}>
          {isDemo ? <Zap size={13} color="#fff" /> : <TrendingUp size={13} color="#fff" />}
          <Text style={{ color: "#fff", fontSize: 12, fontWeight: "600" }}>{isDemo ? "Demo" : "Live"}</Text>
        </View>
      </View>
      <View style={{ marginTop: 24 }}>
        <Text style={{ color: "rgba(255,255,255,0.7)", fontSize: 11, letterSpacing: 1.6, textTransform: "uppercase" }}>Total balance</Text>
        <View style={{ marginTop: 8, flexDirection: "row", alignItems: "center", justifyContent: "space-between", borderRadius: 16, borderWidth: 1, borderColor: "rgba(255,255,255,0.25)", backgroundColor: "rgba(0,0,0,0.2)", paddingHorizontal: 20, paddingVertical: 16 }}>
          <Text numberOfLines={1} adjustsFontSizeToFit style={{ color: "#fff", fontSize: 28, fontWeight: "900", letterSpacing: -0.5, flexShrink: 1 }}>{show ? money(balance) : "••••••••"}</Text>
          <Pressable onPress={onToggle} hitSlop={10} accessibilityLabel="Toggle balance">
            {show ? <Eye size={22} color="#fff" /> : <EyeOff size={22} color="#fff" />}
          </Pressable>
        </View>
      </View>
      <View style={{ marginTop: 16, flexDirection: "row", justifyContent: "space-between" }}>
        <Text style={{ color: "rgba(255,255,255,0.9)", textTransform: "uppercase", letterSpacing: 0.6 }}>{username}</Text>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
          <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: isDemo ? "#FCD34D" : "#6EE7B7" }} />
          <Text style={{ color: "#fff" }}>{isDemo ? "Sandbox" : "Active"}</Text>
        </View>
      </View>
    </LinearGradient>
  );
}
