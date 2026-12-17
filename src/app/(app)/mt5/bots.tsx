import { useEffect, useState } from "react";
import { FlatList, Pressable, Text, View, RefreshControl } from "react-native";
import { Mt5Header } from "@/components/mt5/Mt5Header";
import { forexApi, type UserRobot } from "@/lib/forex-api";

/** EA robots for MT5 — fetched from backend, only EA robots shown. */
export default function Bots() {
  const [robots, setRobots] = useState<UserRobot[]>([]);
  const [refreshing, setRefreshing] = useState(false);

  const load = async () => {
    try {
      const res = await forexApi.getMyRobots();
      setRobots((res.user_robots || []).filter((ur) => ur.is_ea || ur.robot?.is_ea));
    } catch {}
  };
  useEffect(() => { load(); }, []);
  const onRefresh = async () => { setRefreshing(true); await load(); setRefreshing(false); };

  const toggle = async (id: number) => {
    try { await forexApi.toggleRobot(id); await load(); } catch {}
  };

  return (
    <View style={{ flex: 1, backgroundColor: "#000" }}>
      <Mt5Header title="Trading Robots" subtitle="EA Robots • Backend" />
      <FlatList
        data={robots}
        keyExtractor={(r) => String(r.id)}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#fff" />}
        contentContainerStyle={{ padding: 12, gap: 10, paddingBottom: 110 }}
        ListEmptyComponent={<Text style={{ color: "rgba(255,255,255,0.4)", textAlign: "center", marginTop: 40 }}>No EA robots purchased yet.</Text>}
        renderItem={({ item: ur }) => (
          <View style={{ backgroundColor: "#0F0F10", borderRadius: 14, padding: 14, borderWidth: 1, borderColor: ur.is_running ? "#38BDF8" : "rgba(255,255,255,0.06)" }}>
            <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
              <View style={{ flex: 1 }}>
                <Text style={{ color: "#fff", fontSize: 16, fontWeight: "700" }}>{ur.robot.name}</Text>
                <Text style={{ color: "rgba(255,255,255,0.5)", fontSize: 12, marginTop: 2 }}>Max positions: {ur.robot.max_open_positions || ur.max_open_positions}</Text>
              </View>
              <Pressable onPress={() => toggle(ur.id)} style={{ backgroundColor: ur.is_running ? "rgba(239,68,68,0.2)" : "rgba(34,197,94,0.2)", borderRadius: 20, paddingHorizontal: 14, paddingVertical: 8 }}>
                <Text style={{ color: ur.is_running ? "#EF4444" : "#22C55E", fontWeight: "700" }}>{ur.is_running ? "Stop" : "Start"}</Text>
              </Pressable>
            </View>
            <Text style={{ color: ur.is_running ? "#22C55E" : "rgba(255,255,255,0.4)", fontSize: 12, marginTop: 8 }}>{ur.is_running ? "RUNNING" : "STOPPED"}</Text>
          </View>
        )}
      />
    </View>
  );
}
