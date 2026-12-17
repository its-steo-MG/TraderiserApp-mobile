import { useEffect, useState } from "react";
import { Modal, Pressable, RefreshControl, ScrollView, Text, TextInput, View, KeyboardAvoidingView, Platform } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { History, Home, Plus, TrendingUp, Zap, type LucideIcon } from "lucide-react-native";
import { Backdrop, GradientButton, styles as ui } from "@/components/ui";
import { TradingViewChart } from "@/components/TradingViewChart";
import { c, signed } from "@/theme";
import { forexApi, type ForexPair, type Position, type ClosedTrade, type UserRobot } from "@/lib/forex-api";
import { useActiveAccount } from "@/store/accounts";

type Page = "main" | "robots" | "trades" | "history";

const TF_MAP: Record<string, string> = { M1: "1", M5: "5", M15: "15", H1: "60", H4: "240", D1: "D" };

export default function FxProTrading() {
  const [page, setPage] = useState<Page>("main");
  const insets = useSafeAreaInsets();
  const nav: { id: Page; label: string; Icon: LucideIcon }[] = [
    { id: "main", label: "Home", Icon: Home },
    { id: "robots", label: "Bots", Icon: Zap },
    { id: "trades", label: "Trades", Icon: TrendingUp },
    { id: "history", label: "History", Icon: History },
  ];
  return (
    <Backdrop>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : "height"}>
        <ScrollView contentContainerStyle={{ padding: 16, gap: 18, paddingBottom: 30 }} keyboardShouldPersistTaps="handled">
          {page === "main" && <Main />}
          {page === "robots" && <Robots />}
          {page === "trades" && <Trades />}
          {page === "history" && <HistoryPage />}
        </ScrollView>
      </KeyboardAvoidingView>
      <View style={{ flexDirection: "row", justifyContent: "space-around", backgroundColor: c.card, borderTopWidth: 1, borderTopColor: c.border, paddingBottom: insets.bottom, height: 80 + insets.bottom }}>
        {nav.map(({ id, label, Icon }) => {
          const active = page === id;
          return (
            <Pressable key={id} onPress={() => setPage(id)} style={{ width: 64, height: 64, marginTop: 8, borderRadius: 10, alignItems: "center", justifyContent: "center", backgroundColor: active ? "rgba(250,250,250,0.12)" : "transparent" }}>
              <Icon size={24} color={active ? c.text : c.muted} />
              <Text style={{ color: active ? c.text : c.muted, fontSize: 12, marginTop: 4, fontWeight: "500" }}>{label}</Text>
            </Pressable>
          );
        })}
      </View>
    </Backdrop>
  );
}

function Main() {
  const [pairs, setPairs] = useState<ForexPair[]>([]);
  const [pairId, setPairId] = useState<number | null>(null);
  const [tf, setTf] = useState("M1");
  const [modal, setModal] = useState<"buy" | "sell" | null>(null);
  const [volume, setVolume] = useState("0.1");
  const [sl, setSl] = useState("");
  const [tp, setTp] = useState("");
  const [busy, setBusy] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const account = useActiveAccount();

  const load = async () => {
    try {
      const res = await forexApi.getPairs();
      const list = res.pairs || [];
      setPairs(list);
      if (!pairId && list.length) setPairId(list[0].id);
    } catch {}
  };
  useEffect(() => { load(); }, []);
  const onRefresh = async () => { setRefreshing(true); await load(); setRefreshing(false); };

  const place = async () => {
    if (!pairId || !modal) return;
    setBusy(true);
    try {
      await forexApi.placeOrder({
        pair_id: pairId,
        direction: modal,
        volume_lots: parseFloat(volume) || 0.1,
        sl: sl ? parseFloat(sl) : undefined,
        tp: tp ? parseFloat(tp) : undefined,
        time_frame: tf,
      });
      setModal(null);
      setSl("");
      setTp("");
    } catch {}
    setBusy(false);
  };

  const selected = pairs.find((p) => p.id === pairId);
  const tvSymbol = selected ? `FX:${selected.name}` : "FX:EURUSD";

  return (
    <View style={{ gap: 14 }}>
      <Text style={ui.h1}>Pro FX Trading</Text>
      <Text style={{ color: c.muted }}>Account: {account?.account_type ?? "—"} · ${Number(account?.balance ?? 0).toFixed(2)}</Text>
      <Text style={{ color: c.muted, fontSize: 13 }}>Select Market</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
        {pairs.map((p) => (
          <Pressable key={p.id} onPress={() => setPairId(p.id)} style={{ paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20, backgroundColor: pairId === p.id ? "#EC4899" : c.card, borderWidth: 1, borderColor: c.border }}>
            <Text style={{ color: "#fff", fontWeight: "600" }}>{p.name}</Text>
          </Pressable>
        ))}
      </ScrollView>
      <View style={{ borderRadius: 16, overflow: "hidden", borderWidth: 1, borderColor: c.border }}>
        <TradingViewChart symbol={tvSymbol} height={320} />
      </View>
      <View style={{ flexDirection: "row", gap: 8, flexWrap: "wrap" }}>
        {Object.keys(TF_MAP).map((t) => (
          <Pressable key={t} onPress={() => setTf(t)} style={{ paddingHorizontal: 12, paddingVertical: 7, borderRadius: 8, backgroundColor: tf === t ? "#EC4899" : c.card }}>
            <Text style={{ color: "#fff", fontSize: 12, fontWeight: "600" }}>{t}</Text>
          </Pressable>
        ))}
      </View>
      <View style={{ flexDirection: "row", gap: 10 }}>
        <Pressable onPress={() => setModal("buy")} style={{ flex: 1, backgroundColor: "#16A34A", borderRadius: 12, paddingVertical: 14, alignItems: "center" }}>
          <Text style={{ color: "#fff", fontWeight: "700", fontSize: 16 }}>Buy</Text>
        </Pressable>
        <Pressable onPress={() => setModal("sell")} style={{ flex: 1, backgroundColor: "#DC2626", borderRadius: 12, paddingVertical: 14, alignItems: "center" }}>
          <Text style={{ color: "#fff", fontWeight: "700", fontSize: 16 }}>Sell</Text>
        </Pressable>
      </View>
      <Modal visible={!!modal} transparent animationType="slide">
        <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : "height"}>
          <View style={{ flex: 1, backgroundColor: "rgba(0,0,0,0.6)", justifyContent: "flex-end" }}>
            <View style={{ backgroundColor: c.card, borderTopLeftRadius: 20, borderTopRightRadius: 20, padding: 20, gap: 12 }}>
              <Text style={{ color: c.text, fontSize: 18, fontWeight: "700" }}>Place {modal?.toUpperCase()} Order</Text>
              <Text style={{ color: c.muted }}>{selected?.name} · {tf}</Text>
              <TextInput value={volume} onChangeText={setVolume} keyboardType="decimal-pad" placeholder="Volume (lots)" placeholderTextColor={c.muted} style={{ color: c.text, borderWidth: 1, borderColor: c.border, borderRadius: 10, padding: 12 }} />
              <TextInput value={sl} onChangeText={setSl} keyboardType="decimal-pad" placeholder="Stop Loss (optional)" placeholderTextColor={c.muted} style={{ color: c.text, borderWidth: 1, borderColor: c.border, borderRadius: 10, padding: 12 }} />
              <TextInput value={tp} onChangeText={setTp} keyboardType="decimal-pad" placeholder="Take Profit (optional)" placeholderTextColor={c.muted} style={{ color: c.text, borderWidth: 1, borderColor: c.border, borderRadius: 10, padding: 12 }} />
              <Pressable onPress={place} disabled={busy} style={{ backgroundColor: modal === "buy" ? "#16A34A" : "#DC2626", borderRadius: 12, paddingVertical: 14, alignItems: "center" }}>
                <Text style={{ color: "#fff", fontWeight: "700" }}>{busy ? "Placing..." : "Place Order"}</Text>
              </Pressable>
              <Pressable onPress={() => setModal(null)}><Text style={{ color: c.muted, textAlign: "center" }}>Cancel</Text></Pressable>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </View>
  );
}

function Robots() {
  const [mine, setMine] = useState<UserRobot[]>([]);
  const load = async () => {
    try {
      const res = await forexApi.getMyRobots();
      setMine((res.user_robots || []).filter((ur) => !ur.is_ea && !ur.robot?.is_ea));
    } catch {}
  };
  useEffect(() => { load(); }, []);
  const toggle = async (id: number) => { try { await forexApi.toggleRobot(id); await load(); } catch {} };
  return (
    <View style={{ gap: 12 }}>
      <Text style={ui.h1}>My Pro-FX Robots</Text>
      {mine.length === 0 && <Text style={{ color: c.muted }}>No robots purchased yet.</Text>}
      {mine.map((ur) => (
        <View key={ur.id} style={{ backgroundColor: c.card, borderRadius: 16, padding: 16, borderWidth: 1, borderColor: c.border, gap: 8 }}>
          <Text style={{ color: c.text, fontWeight: "700", fontSize: 16 }}>{ur.robot.name}</Text>
          <Text style={{ color: ur.is_running ? "#22C55E" : c.muted }}>{ur.is_running ? "RUNNING" : "STOPPED"}</Text>
          <Pressable onPress={() => toggle(ur.id)} style={{ backgroundColor: ur.is_running ? "#DC2626" : "#16A34A", borderRadius: 10, paddingVertical: 10, alignItems: "center" }}>
            <Text style={{ color: "#fff", fontWeight: "700" }}>{ur.is_running ? "Stop" : "Start"}</Text>
          </Pressable>
        </View>
      ))}
    </View>
  );
}

function Trades() {
  const [positions, setPositions] = useState<Position[]>([]);
  const load = async () => { try { const res = await forexApi.getPositions(); setPositions(res.positions || []); } catch {} };
  useEffect(() => { load(); }, []);
  const close = async (id: number) => { try { await forexApi.closePosition(id); await load(); } catch {} };
  const closeAll = async () => { try { await forexApi.closeAll(); await load(); } catch {} };
  const total = positions.reduce((s, p) => s + Number(p.floating_p_l || 0), 0);
  return (
    <View style={{ gap: 12 }}>
      <Text style={ui.h1}>Open Trades</Text>
      <Text style={{ color: total >= 0 ? "#22C55E" : "#EF4444", fontWeight: "700" }}>Floating P&L: {signed(total)}</Text>
      {positions.length > 0 && (
        <Pressable onPress={closeAll} style={{ backgroundColor: "#DC2626", borderRadius: 10, paddingVertical: 10, alignItems: "center" }}>
          <Text style={{ color: "#fff", fontWeight: "700" }}>Close All ({positions.length})</Text>
        </Pressable>
      )}
      {positions.length === 0 && <Text style={{ color: c.muted }}>No open positions.</Text>}
      {positions.map((p) => (
        <View key={p.id} style={{ backgroundColor: c.card, borderRadius: 12, padding: 14, borderWidth: 1, borderColor: c.border, gap: 6 }}>
          <Text style={{ color: c.text, fontWeight: "700" }}>{p.pair.name} · {p.direction.toUpperCase()} · {p.volume_lots} lots</Text>
          <Text style={{ color: c.muted }}>Entry: {Number(p.entry_price).toFixed(5)} · P&L: {signed(Number(p.floating_p_l || 0))}</Text>
          <Pressable onPress={() => close(p.id)} style={{ backgroundColor: "#DC2626", borderRadius: 8, paddingVertical: 8, alignItems: "center" }}>
            <Text style={{ color: "#fff", fontWeight: "600" }}>Close</Text>
          </Pressable>
        </View>
      ))}
    </View>
  );
}

function HistoryPage() {
  const [trades, setTrades] = useState<ClosedTrade[]>([]);
  useEffect(() => {
    forexApi.getHistory().then((r) => setTrades(r.results || r.trades || [])).catch(() => {});
  }, []);
  const total = trades.reduce((s, t) => s + Number(t.realized_p_l || 0), 0);
  const wins = trades.filter((t) => Number(t.realized_p_l) > 0).length;
  const winRate = trades.length ? (wins / trades.length) * 100 : 0;
  return (
    <View style={{ gap: 12 }}>
      <Text style={ui.h1}>Trade History</Text>
      <View style={{ flexDirection: "row", gap: 10 }}>
        <View style={{ flex: 1, backgroundColor: c.card, borderRadius: 12, padding: 12 }}>
          <Text style={{ color: c.muted, fontSize: 12 }}>Total P&L</Text>
          <Text style={{ color: total >= 0 ? "#22C55E" : "#EF4444", fontWeight: "700", fontSize: 18 }}>{signed(total)}</Text>
        </View>
        <View style={{ flex: 1, backgroundColor: c.card, borderRadius: 12, padding: 12 }}>
          <Text style={{ color: c.muted, fontSize: 12 }}>Win Rate</Text>
          <Text style={{ color: c.text, fontWeight: "700", fontSize: 18 }}>{winRate.toFixed(1)}%</Text>
        </View>
      </View>
      {trades.map((t) => (
        <View key={t.id} style={{ backgroundColor: c.card, borderRadius: 12, padding: 12, borderWidth: 1, borderColor: c.border }}>
          <Text style={{ color: c.text, fontWeight: "600" }}>{t.position.pair.name} · {t.position.direction.toUpperCase()} · {t.position.volume_lots} lots</Text>
          <Text style={{ color: Number(t.realized_p_l) >= 0 ? "#22C55E" : "#EF4444" }}>{signed(Number(t.realized_p_l))}</Text>
          <Text style={{ color: c.muted, fontSize: 12 }}>{new Date(t.close_time).toLocaleString()} · {t.close_reason}</Text>
        </View>
      ))}
    </View>
  );
}
