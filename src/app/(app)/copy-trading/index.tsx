import { useEffect, useState } from "react";
import { Alert, Modal, Pressable, ScrollView, Text, TextInput, View, RefreshControl } from "react-native";
import { router } from "expo-router";
import { TrendingUp, Users, Search, Filter, Pause, Play, Trash2 } from "lucide-react-native";
import { Backdrop, GradientButton, OutlineButton } from "@/components/ui";
import { api } from "@/lib/api";
import { useActiveAccount, isDemoType } from "@/store/accounts";
import { c } from "@/theme";

type Trader = {
  id: number;
  username?: string;
  bio: string;
  risk_level: string;
  win_rate: number;
  average_return: number;
  subscriber_count: number;
  min_allocation: number;
  max_allocation?: number;
  performance_fee_percent: number;
  is_verified?: boolean;
};

type Subscription = {
  id: number;
  trader: { id: number; username?: string };
  account: { id: number };
  allocated_amount: number;
  current_pnl: number;
  copied_trades_count: number;
  is_active: boolean;
};

const riskColor = (r: string) =>
  r === "low" ? { bg: "rgba(16,185,129,0.12)", fg: "#10B981" }
  : r === "high" ? { bg: "rgba(244,63,94,0.12)", fg: "#F43F5E" }
  : { bg: "rgba(245,158,11,0.12)", fg: "#F59E0B" };

export default function CopyTrading() {
  const [tab, setTab] = useState<"traders" | "subscriptions">("traders");
  const [traders, setTraders] = useState<Trader[]>([]);
  const [subs, setSubs] = useState<Subscription[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [selected, setSelected] = useState<Trader | null>(null);
  const account = useActiveAccount();
  const isDemo = isDemoType(account?.account_type);

  const load = async () => {
    try {
      const [tRes, sRes] = await Promise.all([
        api.get<Trader[]>("/api/copy-trading/traders/").catch(() => []),
        api.get<Subscription[]>("/api/copy-trading/subscriptions/").catch(() => []),
      ]);
      setTraders(Array.isArray(tRes) ? tRes : []);
      setSubs(Array.isArray(sRes) ? sRes : []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const onRefresh = async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  };

  const activeSubs = subs.filter((s) => s.is_active);
  const pausedSubs = subs.filter((s) => !s.is_active);
  const totalAllocated = subs.reduce((a, s) => a + Number(s.allocated_amount || 0), 0);
  const totalPnl = subs.reduce((a, s) => a + Number(s.current_pnl || 0), 0);

  return (
    <Backdrop>
      <ScrollView
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={c.muted} />}
        contentContainerStyle={{ padding: 16, gap: 16, paddingBottom: 40 }}
      >
        {/* Hero */}
        <View style={{ borderRadius: 20, padding: 20, backgroundColor: c.card, borderWidth: 1, borderColor: c.border, gap: 10 }}>
          <View style={{ alignSelf: "flex-start", flexDirection: "row", alignItems: "center", gap: 6, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999, backgroundColor: "rgba(236,72,153,0.12)", borderWidth: 1, borderColor: "rgba(236,72,153,0.4)" }}>
            <TrendingUp size={14} color="#EC4899" />
            <Text style={{ color: "#EC4899", fontWeight: "600", fontSize: 13 }}>Copy the Best</Text>
          </View>
          <Text style={{ color: c.text, fontSize: 28, fontWeight: "800" }}>
            Copy Top <Text style={{ color: "#EC4899" }}>Traders</Text>
          </Text>
          <Text style={{ color: c.muted, fontSize: 15, lineHeight: 22 }}>
            Automatically mirror the trades of proven professionals. Set your allocation, manage risk, and watch your portfolio grow.
          </Text>
          {isDemo && (
            <Text style={{ color: c.amber, fontSize: 12 }}>You are on a demo account. Copy trading uses virtual balance here.</Text>
          )}
        </View>

        {/* Tabs */}
        <View style={{ flexDirection: "row", backgroundColor: c.cardAlt, borderRadius: 12, padding: 4 }}>
          {(["traders", "subscriptions"] as const).map((k) => (
            <Pressable key={k} onPress={() => setTab(k)} style={{ flex: 1, paddingVertical: 10, borderRadius: 8, alignItems: "center", backgroundColor: tab === k ? c.card : "transparent" }}>
              <Text style={{ color: tab === k ? c.text : c.muted, fontWeight: "600" }}>{k === "traders" ? "Top Traders" : "My Subscriptions"}</Text>
            </Pressable>
          ))}
        </View>

        {tab === "traders" && (
          <View style={{ gap: 12 }}>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 8, backgroundColor: c.card, borderRadius: 12, paddingHorizontal: 12, height: 44, borderWidth: 1, borderColor: c.border }}>
              <Search size={16} color={c.muted} />
              <Text style={{ color: c.muted }}>Search traders...</Text>
            </View>
            {loading ? (
              <Text style={{ color: c.muted, textAlign: "center", padding: 30 }}>Loading traders…</Text>
            ) : traders.length === 0 ? (
              <Text style={{ color: c.muted, textAlign: "center", padding: 30 }}>No traders available yet.</Text>
            ) : (
              traders.map((t) => (
                <TraderCard key={t.id} trader={t} onCopy={() => setSelected(t)} />
              ))
            )}
            <GradientButton title="Become a Trader" onPress={() => router.push("/copy-trading/become-trader")} />
          </View>
        )}

        {tab === "subscriptions" && (
          <View style={{ gap: 16 }}>
            <View style={{ flexDirection: "row", gap: 8 }}>
              <StatBox label="Active" value={String(activeSubs.length)} />
              <StatBox label="Allocated" value={`$${totalAllocated.toFixed(0)}`} />
              <StatBox label="P&L" value={`${totalPnl >= 0 ? "+" : ""}$${Math.abs(totalPnl).toFixed(2)}`} color={totalPnl >= 0 ? "#10B981" : "#F43F5E"} />
            </View>
            {activeSubs.length > 0 && (
              <>
                <Text style={{ color: c.text, fontSize: 18, fontWeight: "700" }}>Active</Text>
                {activeSubs.map((s) => <SubCard key={s.id} sub={s} onUpdate={load} />)}
              </>
            )}
            {pausedSubs.length > 0 && (
              <>
                <Text style={{ color: c.muted, fontSize: 18, fontWeight: "700" }}>Paused</Text>
                {pausedSubs.map((s) => <SubCard key={s.id} sub={s} onUpdate={load} />)}
              </>
            )}
            {subs.length === 0 && !loading && (
              <Text style={{ color: c.muted, textAlign: "center", padding: 30 }}>No subscriptions yet. Browse traders to start copying.</Text>
            )}
          </View>
        )}
      </ScrollView>

      {selected && (
        <CopyModal trader={selected} onClose={() => setSelected(null)} onDone={() => { setSelected(null); load(); setTab("subscriptions"); }} />
      )}
    </Backdrop>
  );
}

function TraderCard({ trader, onCopy }: { trader: Trader; onCopy: () => void }) {
  const r = riskColor(trader.risk_level);
  return (
    <View style={{ borderRadius: 16, padding: 16, backgroundColor: c.card, borderWidth: 1, borderColor: c.border, gap: 10 }}>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
        <View style={{ width: 48, height: 48, borderRadius: 24, backgroundColor: c.cardAlt, borderWidth: 2, borderColor: "#EC4899", alignItems: "center", justifyContent: "center" }}>
          <Text style={{ color: c.text, fontWeight: "800" }}>{(trader.username || "T").slice(0, 2).toUpperCase()}</Text>
        </View>
        <View style={{ flex: 1 }}>
          <Text style={{ color: c.text, fontWeight: "700", fontSize: 16 }}>{trader.username || `Trader #${trader.id}`}</Text>
          <View style={{ backgroundColor: r.bg, alignSelf: "flex-start", paddingHorizontal: 8, paddingVertical: 2, borderRadius: 999, marginTop: 4 }}>
            <Text style={{ color: r.fg, fontSize: 11, textTransform: "capitalize" }}>{trader.risk_level} Risk</Text>
          </View>
        </View>
      </View>
      <Text numberOfLines={2} style={{ color: c.muted, fontSize: 13 }}>{trader.bio}</Text>
      <View style={{ flexDirection: "row", gap: 8 }}>
        <Mini label="Win Rate" value={`${Number(trader.win_rate).toFixed(1)}%`} />
        <Mini label="Avg Return" value={`+${Number(trader.average_return).toFixed(1)}%`} />
      </View>
      <Text style={{ color: c.muted, fontSize: 12 }}>{trader.subscriber_count} subscribers · Fee {trader.performance_fee_percent}%</Text>
      <GradientButton title="View Profile & Copy" onPress={onCopy} />
    </View>
  );
}

function Mini({ label, value }: { label: string; value: string }) {
  return (
    <View style={{ flex: 1, padding: 10, borderRadius: 12, backgroundColor: c.cardAlt, borderWidth: 1, borderColor: c.border }}>
      <Text style={{ color: c.muted, fontSize: 11 }}>{label}</Text>
      <Text style={{ color: c.text, fontWeight: "800", marginTop: 2 }}>{value}</Text>
    </View>
  );
}

function StatBox({ label, value, color }: { label: string; value: string; color?: string }) {
  return (
    <View style={{ flex: 1, padding: 12, borderRadius: 12, backgroundColor: c.card, borderWidth: 1, borderColor: c.border, alignItems: "center" }}>
      <Text style={{ color: c.muted, fontSize: 11 }}>{label}</Text>
      <Text style={{ color: color || c.text, fontWeight: "800", fontSize: 18, marginTop: 4 }}>{value}</Text>
    </View>
  );
}

function SubCard({ sub, onUpdate }: { sub: Subscription; onUpdate: () => void }) {
  const name = sub.trader.username || `Trader #${sub.trader.id}`;
  const pause = async () => {
    try {
      await api.delete?.(`/api/copy-trading/subscriptions/${sub.id}/pause/`) ?? await api.post(`/api/copy-trading/subscriptions/${sub.id}/pause/`);
      onUpdate();
    } catch (e: any) {
      Alert.alert("Error", e.message || "Failed");
    }
  };
  return (
    <View style={{ borderRadius: 16, padding: 16, backgroundColor: c.card, borderWidth: 1, borderColor: sub.is_active ? "#10B981" : c.border, gap: 10, opacity: sub.is_active ? 1 : 0.7 }}>
      <Text style={{ color: c.text, fontWeight: "700", fontSize: 16 }}>{name}</Text>
      <Text style={{ color: sub.is_active ? "#10B981" : c.muted, fontSize: 12 }}>{sub.is_active ? "Active" : "Paused"}</Text>
      <View style={{ flexDirection: "row", gap: 8 }}>
        <Mini label="Allocated" value={`$${Number(sub.allocated_amount).toFixed(2)}`} />
        <Mini label="P&L" value={`${Number(sub.current_pnl) >= 0 ? "+" : ""}$${Number(sub.current_pnl).toFixed(2)}`} />
        <Mini label="Trades" value={String(sub.copied_trades_count)} />
      </View>
      {sub.is_active && <OutlineButton title="Pause" onPress={pause} />}
    </View>
  );
}

function CopyModal({ trader, onClose, onDone }: { trader: Trader; onClose: () => void; onDone: () => void }) {
  const account = useActiveAccount();
  const min = Number(trader.min_allocation) || 10;
  const max = Number(trader.max_allocation) || 1000;
  const [alloc, setAlloc] = useState(String(min));
  const [dd, setDd] = useState("20");
  const [busy, setBusy] = useState(false);

  const start = async () => {
    const a = parseFloat(alloc);
    if (!account) return Alert.alert("Error", "No active account");
    if (isDemoType(account.account_type)) return Alert.alert("Demo account", "Switch to a real account to copy traders.");
    if (a < min || a > max) return Alert.alert("Invalid", `Allocation must be between $${min} and $${max}`);
    setBusy(true);
    try {
      await api.post("/api/copy-trading/subscriptions/create/", {
        trader: trader.id,
        account: account.id,
        allocated_amount: a,
        max_drawdown_percent: parseFloat(dd) || 20,
      });
      Alert.alert("Success", `You are now copying ${trader.username || "this trader"}`);
      onDone();
    } catch (e: any) {
      Alert.alert("Error", e.message || "Failed to start copying");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal visible transparent animationType="slide">
      <View style={{ flex: 1, backgroundColor: "rgba(0,0,0,0.6)", justifyContent: "flex-end" }}>
        <View style={{ backgroundColor: c.card, borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 20, gap: 12, maxHeight: "90%" }}>
          <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
            <Text style={{ color: c.text, fontSize: 20, fontWeight: "800" }}>Start Copying</Text>
            <Pressable onPress={onClose}><Text style={{ color: c.muted, fontSize: 22 }}>✕</Text></Pressable>
          </View>
          <Text style={{ color: c.muted }}>{trader.username} · {trader.risk_level} risk · Fee {trader.performance_fee_percent}%</Text>
          <Text style={{ color: c.muted, fontSize: 13 }}>Allocation (USD) · ${min}–${max}</Text>
          <TextInput value={alloc} onChangeText={setAlloc} keyboardType="decimal-pad" style={{ backgroundColor: c.bg, color: c.text, borderRadius: 12, padding: 14, borderWidth: 1, borderColor: c.border, fontSize: 18 }} />
          <Text style={{ color: c.muted, fontSize: 13 }}>Max Drawdown %</Text>
          <TextInput value={dd} onChangeText={setDd} keyboardType="number-pad" style={{ backgroundColor: c.bg, color: c.text, borderRadius: 12, padding: 14, borderWidth: 1, borderColor: c.border }} />
          <Text style={{ color: c.muted, fontSize: 12 }}>This trader charges {trader.performance_fee_percent}% performance fee on profits.</Text>
          <GradientButton title={busy ? "Submitting…" : "Start Copying Now"} onPress={start} disabled={busy} />
        </View>
      </View>
    </Modal>
  );
}
