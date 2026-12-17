import { useEffect, useState } from "react";
import { RefreshControl, ScrollView, Text, View, Pressable } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { Bot, ShoppingCart, Play, Pause, RefreshCw } from "lucide-react-native";
import { Backdrop, GradientButton, styles as ui } from "@/components/ui";
import { c } from "@/theme";
import { forexApi, type ForexRobot, type UserRobot } from "@/lib/forex-api";
import { useActiveAccount } from "@/store/accounts";

export default function FxProRobots() {
  const [robots, setRobots] = useState<ForexRobot[]>([]);
  const [mine, setMine] = useState<UserRobot[]>([]);
  const [tab, setTab] = useState<"available" | "purchased">("available");
  const [refreshing, setRefreshing] = useState(false);
  const [purchasing, setPurchasing] = useState<number | null>(null);
  const account = useActiveAccount();

  const load = async () => {
    try {
      const [avail, my] = await Promise.all([forexApi.getRobots(), forexApi.getMyRobots()]);
      setRobots((avail.robots || []).filter((r) => !r.is_ea));
      setMine((my.user_robots || []).filter((ur) => !ur.is_ea && !ur.robot?.is_ea));
    } catch {}
  };
  useEffect(() => { load(); }, []);

  const onRefresh = async () => { setRefreshing(true); await load(); setRefreshing(false); };

  const purchase = async (id: number) => {
    setPurchasing(id);
    try {
      await forexApi.purchaseRobot(id, account?.account_type);
      await load();
      setTab("purchased");
    } catch {}
    setPurchasing(null);
  };
  const toggle = async (id: number) => { try { await forexApi.toggleRobot(id); await load(); } catch {} };

  const owned = new Set(mine.map((ur) => ur.robot.id));

  return (
    <Backdrop>
      <ScrollView refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={c.muted} />} contentContainerStyle={{ padding: 16, gap: 16, paddingBottom: 40 }}>
        <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
          <View>
            <Text style={ui.h1}>FX Pro Robots</Text>
            <Text style={ui.sub}>Buy and manage Pro-FX bots</Text>
          </View>
          <Pressable onPress={onRefresh}><RefreshCw size={22} color={c.muted} /></Pressable>
        </View>
        <View style={{ flexDirection: "row", backgroundColor: c.card, borderRadius: 16, padding: 4 }}>
          {(["available", "purchased"] as const).map((t) => (
            <Pressable key={t} onPress={() => setTab(t)} style={{ flex: 1, paddingVertical: 10, borderRadius: 12, backgroundColor: tab === t ? c.pink600 : "transparent", alignItems: "center" }}>
              <Text style={{ color: "#fff", fontWeight: "600" }}>{t === "available" ? "Available" : `My Robots (${mine.length})`}</Text>
            </Pressable>
          ))}
        </View>
        {tab === "available" && robots.map((r) => {
          const isOwned = owned.has(r.id);
          const hasDiscount = r.discounted_price != null && r.discounted_price < r.price;
          return (
            <View key={r.id} style={{ backgroundColor: c.card, borderRadius: 20, overflow: "hidden", borderWidth: 1, borderColor: c.border }}>
              <LinearGradient colors={["#1E293B", "#0F172A"]} style={{ height: 120, alignItems: "center", justifyContent: "center" }}>
                <Bot size={48} color="#fff" />
              </LinearGradient>
              <View style={{ padding: 16, gap: 8 }}>
                <Text style={{ color: c.text, fontSize: 18, fontWeight: "700" }}>{r.name}</Text>
                <Text style={{ color: c.muted }} numberOfLines={2}>{r.description}</Text>
                <Text style={{ color: c.text }}>
                  Price: {hasDiscount ? <Text style={{ color: "#22C55E" }}>${r.discounted_price!.toFixed(2)}</Text> : <Text style={{ color: c.pink }}>${r.effective_price.toFixed(2)}</Text>}
                </Text>
                <GradientButton title={isOwned ? "Already Owned" : purchasing === r.id ? "Purchasing..." : "Purchase Robot"} onPress={() => !isOwned && purchase(r.id)} />
              </View>
            </View>
          );
        })}
        {tab === "purchased" && mine.map((ur) => (
          <View key={ur.id} style={{ backgroundColor: c.card, borderRadius: 20, padding: 16, borderWidth: 1, borderColor: c.border, gap: 8 }}>
            <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
              <Text style={{ color: c.text, fontSize: 18, fontWeight: "700" }}>{ur.robot.name}</Text>
              <Text style={{ color: ur.is_running ? "#22C55E" : "#EF4444", fontWeight: "700" }}>{ur.is_running ? "Running" : "Stopped"}</Text>
            </View>
            <Text style={{ color: c.muted, fontSize: 12 }}>Purchased {new Date(ur.purchased_at).toLocaleDateString()}</Text>
            <GradientButton title={ur.is_running ? "Stop Robot" : "Start Robot"} onPress={() => toggle(ur.id)} />
          </View>
        ))}
        {tab === "available" && robots.length === 0 && <Text style={{ color: c.muted, textAlign: "center" }}>No robots available</Text>}
        {tab === "purchased" && mine.length === 0 && <Text style={{ color: c.muted, textAlign: "center" }}>No robots purchased yet</Text>}
      </ScrollView>
    </Backdrop>
  );
}
