import { useUI } from "@/store/ui";
import { tok } from "@/components/trading/tokens";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ActivityIndicator, Animated, Easing, Modal, Pressable, ScrollView, Text, TextInput, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import Svg, { Path } from "react-native-svg";
import { AlertTriangle, DollarSign, Radar, RefreshCw, Rocket, ShieldAlert, Sparkles, Target, TrendingUp, X, Zap } from "lucide-react-native";
import { DropShine } from "@/components/ui";
import { MARKETS } from "@/engine/markets";
import { placeContract } from "@/engine/tradeEngine";
import { startRobot } from "@/engine/robotRunner";
import { useRobot } from "@/store/robot";
import type { ContractType } from "@/engine/contracts";
import { contractName, MIN_ADVANTAGE, MIN_CONFIDENCE, pickWinner, scanAllMarkets, SCAN_PHRASES, type MarketScanReport, type MarketScanResult, type ScanRestriction } from "@/lib/marketScan";
import { c, money } from "@/theme";
import { sfx } from "@/lib/sound";

const INDIGO = "#6366F1";
const GRAD: [string, string, string] = ["#6366F1", "#A855F7", "#D946EF"];
const dark = () => c.statusBar === "light";
const surface = () => (dark() ? "#09090B" : "#FFFFFF");
const surface2 = () => (dark() ? "#18181B" : "#F8FAFC");
const border = () => (dark() ? "#27272A" : "#E2E8F0");
const idle = () => ({ borderWidth: 1, borderColor: dark() ? "#3F3F46" : "#E2E8F0", backgroundColor: dark() ? "#18181B" : "#F1F5F9" });
const active = { borderWidth: 1, borderColor: INDIGO, backgroundColor: "rgba(99,102,241,0.20)" };

function Spin({ children, on }: { children: React.ReactNode; on: boolean }) {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (!on) return;
    const a = Animated.loop(Animated.timing(v, { toValue: 1, duration: 1200, easing: Easing.linear, useNativeDriver: true }));
    a.start();
    return () => a.stop();
  }, [on, v]);
  const rotate = v.interpolate({ inputRange: [0, 1], outputRange: ["0deg", "360deg"] });
  return <Animated.View style={{ position: "absolute", left: 0, right: 0, top: 0, bottom: 0, transform: [{ rotate }] }}>{children}</Animated.View>;
}

/** Port of MarketScannerPanel: radar header, progress, strongest market card and ranked list. */
export function MarketScannerPanel({ autoStart, executing, executeLabel = "Execute signal", restrict, targetLabel, onExecute }: { autoStart?: boolean; executing?: boolean; executeLabel?: string; restrict?: ScanRestriction; targetLabel?: string; onExecute?: (w: MarketScanResult) => void }) {
  const [phase, setPhase] = useState<"idle" | "scanning" | "done">("idle");
  const [phrase, setPhrase] = useState(SCAN_PHRASES[0]);
  const [progress, setProgress] = useState(0);
  const [reports, setReports] = useState<MarketScanReport[]>([]);
  const [winner, setWinner] = useState<MarketScanResult | null>(null);
  const [current, setCurrent] = useState("");
  const cancel = useRef({ cancelled: false });
  const key = `${restrict?.kinds?.join(",") ?? "all"}|${restrict?.barrier ?? "-"}`;

  const run = useCallback(async () => {
    cancel.current.cancelled = true;
    cancel.current = { cancelled: false };
    const sig = cancel.current;
    setPhase("scanning");
    setReports([]);
    setWinner(null);
    setProgress(0);
    const res = await scanAllMarkets({
      restrict,
      signal: sig,
      onProgress: (r, i, total) => {
        if (sig.cancelled) return;
        setCurrent(r.marketName);
        setProgress(Math.round(((i + 1) / total) * 100));
        setPhrase(SCAN_PHRASES[(i + 1) % SCAN_PHRASES.length]);
        setReports((p) => [...p, r].sort((a, b) => b.best.score - a.best.score));
      },
    });
    if (sig.cancelled) return;
    setReports(res);
    setWinner(pickWinner(res));
    setPhase("done");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  useEffect(() => {
    if (autoStart) void run();
    return () => {
      cancel.current.cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoStart, key]);

  const scanning = phase === "scanning";
  const gateText = restrict?.kinds?.length ? "needs a clear deviation from fair" : `${MIN_CONFIDENCE}% recent hit-rate gate`;
  return (
    <View style={{ borderRadius: 24, borderWidth: 1, borderColor: border(), backgroundColor: surface(), overflow: "hidden" }}>
      <View style={{ paddingHorizontal: 16, paddingVertical: 20, backgroundColor: surface2(), flexDirection: "row", alignItems: "center", gap: 12 }}>
        <View style={{ width: 56, height: 56, borderRadius: 28, borderWidth: 1, borderColor: "rgba(99,102,241,0.4)", backgroundColor: surface(), overflow: "hidden", alignItems: "center", justifyContent: "center" }}>
          <View style={{ position: "absolute", left: 8, right: 8, top: 8, bottom: 8, borderRadius: 99, borderWidth: 1, borderColor: "rgba(99,102,241,0.2)" }} />
          <View style={{ position: "absolute", left: 20, right: 20, top: 20, bottom: 20, borderRadius: 99, borderWidth: 1, borderColor: "rgba(99,102,241,0.2)" }} />
          <Spin on={scanning}>
            {scanning && (
              <Svg width="100%" height="100%" viewBox="0 0 56 56">
                <Path d="M28 28 L28 0 A28 28 0 0 1 52 14 Z" fill="rgba(99,102,241,0.45)" />
              </Svg>
            )}
          </Spin>
          <Radar size={24} color={INDIGO} />
        </View>
        <View style={{ flex: 1, minWidth: 0 }}>
          <Text style={{ color: c.text, fontWeight: "700", fontSize: 15 }}>Market Signal Scanner</Text>
          <Text numberOfLines={1} style={{ color: tok().mutedFg, fontSize: 11, marginTop: 3 }}>
            {scanning ? phrase : phase === "done" ? `Scanned ${reports.length} markets · ${gateText}` : targetLabel ? `Hunting ${targetLabel} across every market` : "Sweeps every market for the biggest recent digit deviation"}
          </Text>
          {targetLabel && (
            <View style={{ marginTop: 6, alignSelf: "flex-start", flexDirection: "row", alignItems: "center", gap: 4, borderRadius: 999, borderWidth: 1, borderColor: "rgba(99,102,241,0.5)", backgroundColor: "rgba(99,102,241,0.12)", paddingHorizontal: 8, paddingVertical: 2 }}>
              <Target size={11} color={INDIGO} />
              <Text style={{ color: dark() ? "#C7D2FE" : "#4338CA", fontSize: 10, fontWeight: "700" }}>Target: {targetLabel}</Text>
            </View>
          )}
          {scanning && (
            <View style={{ marginTop: 8 }}>
              <View style={{ height: 6, borderRadius: 99, backgroundColor: dark() ? "#27272A" : "#E2E8F0", overflow: "hidden" }}>
                <LinearGradient colors={[INDIGO, "#A855F7"]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={{ height: "100%", width: `${progress}%` }} />
              </View>
              <Text numberOfLines={1} style={{ color: tok().mutedFg, fontSize: 10, marginTop: 4 }}>{current ? `Analysing ${current}...` : "Preparing feeds..."}</Text>
            </View>
          )}
        </View>
        {!scanning && (
          <Pressable onPress={() => void run()} style={{ flexDirection: "row", alignItems: "center", gap: 6, height: 36, paddingHorizontal: 12, borderRadius: 12, ...idle() }}>
            <RefreshCw size={14} color={c.text} />
            <Text style={{ color: c.text, fontSize: 12, fontWeight: "700" }}>{phase === "done" ? "Rescan" : "Scan"}</Text>
          </Pressable>
        )}
      </View>

      {phase === "done" && (
        <View style={{ paddingHorizontal: 16, paddingTop: 18 }}>
          {winner ? (
            <View style={{ borderRadius: 16, borderWidth: 1, borderColor: dark() ? "#065F46" : "#6EE7B7", backgroundColor: dark() ? "#022C22" : "#ECFDF5", padding: 16 }}>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
                <Target size={14} color={dark() ? "#34D399" : "#047857"} />
                <Text style={{ color: dark() ? "#34D399" : "#047857", fontSize: 11, fontWeight: "800", letterSpacing: 0.5 }}>STRONGEST RECENT DEVIATION</Text>
              </View>
              <View style={{ marginTop: 8, flexDirection: "row", alignItems: "flex-end", justifyContent: "space-between", gap: 12 }}>
                <View style={{ flex: 1 }}>
                  <Text numberOfLines={1} style={{ color: c.text, fontWeight: "700" }}>{winner.marketName}</Text>
                  <Text style={{ color: dark() ? "#6EE7B7" : "#047857", fontWeight: "600" }}>{contractName(winner)}</Text>
                </View>
                <View style={{ alignItems: "flex-end" }}>
                  <Text style={{ color: c.text, fontSize: 24, fontWeight: "800" }}>{winner.confidence.toFixed(1)}%</Text>
                  <Text style={{ color: tok().mutedFg, fontSize: 10, marginTop: 2 }}>recent · fair {(winner.fair * 100).toFixed(0)}% · x{winner.payout.toFixed(2)}</Text>
                </View>
              </View>
              <Pressable disabled={executing} onPress={() => onExecute?.(winner)} style={{ marginTop: 14, opacity: executing ? 0.6 : 1 }}>
                <LinearGradient colors={["#10B981", "#14B8A6"]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={{ height: 44, borderRadius: 12, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8 }}>
                  {executing ? <ActivityIndicator color="#fff" /> : <Rocket size={16} color="#fff" />}
                  <Text style={{ color: "#fff", fontWeight: "800" }}>{executeLabel}</Text>
                </LinearGradient>
              </Pressable>
            </View>
          ) : (
            <View style={{ borderRadius: 16, borderWidth: 1, borderColor: dark() ? "#92400E" : "#FCD34D", backgroundColor: dark() ? "#451A03" : "#FFFBEB", padding: 16, alignItems: "center" }}>
              <AlertTriangle size={24} color="#F59E0B" />
              <Text style={{ marginTop: 8, color: dark() ? "#FCD34D" : "#B45309", fontWeight: "700" }}>No strong market signal found</Text>
              <Text style={{ marginTop: 4, color: tok().mutedFg, fontSize: 12, textAlign: "center" }}>
                {targetLabel ? `No market's recent ticks are favouring ${targetLabel}. Change your prediction or rescan.` : "Nothing cleared the gate. Rescan in a moment."}
              </Text>
            </View>
          )}
          <Text style={{ color: c.faint, fontSize: 10, marginTop: 8, textAlign: "center" }}>Percentages describe the last {winner?.sampleSize ?? 240} ticks. Each new tick is independent, so the real chance is the fair rate.</Text>
        </View>
      )}

      <View style={{ padding: 16, gap: 8 }}>
        {reports.length === 0 && !scanning && <Text style={{ color: tok().mutedFg, fontSize: 12, textAlign: "center", paddingVertical: 28 }}>Press Scan to sweep {MARKETS.length} markets.</Text>}
        {reports.map((r, i) => {
          const strong = r.best.advantage >= MIN_ADVANTAGE;
          return (
            <View key={`${r.marketId}-${i}`} style={{ flexDirection: "row", alignItems: "center", gap: 10, borderRadius: 12, borderWidth: 1, paddingHorizontal: 10, paddingVertical: 10, borderColor: strong ? (dark() ? "#065F46" : "#6EE7B7") : border(), backgroundColor: strong ? (dark() ? "#022C22" : "#ECFDF5") : surface2() }}>
              <Text style={{ width: 18, color: tok().mutedFg, fontSize: 11 }}>{i + 1}</Text>
              <View style={{ flex: 1 }}>
                <Text numberOfLines={1} style={{ color: c.text, fontSize: 13, fontWeight: "600" }}>{r.marketName}</Text>
                <Text style={{ color: tok().mutedFg, fontSize: 11 }}>{contractName(r.best)}</Text>
              </View>
              <View style={{ alignItems: "flex-end", width: 64 }}>
                <Text style={{ color: strong ? (dark() ? "#34D399" : "#047857") : c.text, fontSize: 14, fontWeight: "800" }}>{r.best.confidence.toFixed(1)}%</Text>
                <View style={{ flexDirection: "row", alignItems: "center", gap: 2 }}>
                  <TrendingUp size={11} color={tok().mutedFg} />
                  <Text style={{ color: tok().mutedFg, fontSize: 10 }}>{(r.best.advantage * 100).toFixed(1)}%</Text>
                </View>
              </View>
            </View>
          );
        })}
        {scanning && (
          <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, paddingVertical: 10 }}>
            <ActivityIndicator size="small" color={tok().mutedFg} />
            <Text style={{ color: tok().mutedFg, fontSize: 12 }}>{phrase}</Text>
          </View>
        )}
      </View>
    </View>
  );
}

type Category = "overunder" | "matches" | "evenodd" | "risefall";
const CATS: { id: Category; label: string }[] = [
  { id: "overunder", label: "Over / Under" },
  { id: "matches", label: "Matches / Differs" },
  { id: "evenodd", label: "Even / Odd" },
  { id: "risefall", label: "Rise / Fall" },
];
const NUM_PRESETS = [3, 5, 7, 10, 15, 20];
// All purchased bulk robots from the backend (user can pick which one to fire).
function useBulkRobots() {
  const myRobots = useRobot((s) => s.myRobots) ?? [];
  const list = myRobots
    .filter((ur: any) => ur.robot && (ur.robot.is_bulk_robot === true || String(ur.robot.name || "").toLowerCase().includes("bulk")))
    .map((ur: any) => ({
      id: ur.robot.id as number,
      name: String(ur.robot.name || "Bulk robot"),
      max: Number(ur.robot.max_bulk_trades ?? 50) || 50,
    }));
  return list;
}

function Label({ children, icon }: { children: React.ReactNode; icon?: React.ReactNode }) {
  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: 6, marginBottom: 8 }}>
      {icon}
      <Text style={{ color: tok().mutedFg, fontSize: 11, fontWeight: "700", textTransform: "uppercase", letterSpacing: 0.6 }}>{children}</Text>
    </View>
  );
}
function Field(props: React.ComponentProps<typeof TextInput>) {
  return <TextInput placeholderTextColor={c.faint} keyboardType="decimal-pad" {...props} style={{ height: 48, borderRadius: 12, borderWidth: 1, borderColor: border(), backgroundColor: surface(), color: c.text, paddingHorizontal: 16, fontSize: 14 }} />;
}
function PairPicker({ left, right, value, onPick }: { left: { label: string; value: ContractType }; right: { label: string; value: ContractType }; value: ContractType; onPick: (v: ContractType) => void }) {
  // Green (left) / Red (right) direction chips — matches PWA drop-on-top style
  const chip = (o: { label: string; value: ContractType }, tone: "green" | "red") => {
    const on = value === o.value;
    const bg = tone === "green"
      ? (on ? "#10B981" : "rgba(16,185,129,0.55)")
      : (on ? "#F43F5E" : "rgba(244,63,94,0.55)");
    return (
      <Pressable
        key={o.value}
        onPress={() => onPick(o.value)}
        style={{
          flex: 1,
          minHeight: 48,
          borderRadius: 18,
          alignItems: "center",
          justifyContent: "center",
          backgroundColor: bg,
          borderWidth: on ? 2 : 1,
          borderColor: on ? "rgba(255,255,255,0.55)" : "rgba(255,255,255,0.2)",
          overflow: "hidden",
        }}
      >
        <DropShine radius={18} />
        <Text style={{ color: "#fff", fontWeight: "800", fontSize: 14 }}>{o.label}</Text>
      </Pressable>
    );
  };
  return (
    <View style={{ flexDirection: "row", gap: 10 }}>
      {chip(left, "green")}
      {chip(right, "red")}
    </View>
  );
}

/** Port of BulkScannerModal: settings → scanner → fires N contracts on the chosen market at once. */
export function BulkScannerModal({ open, onClose, onBatch }: { open: boolean; onClose: () => void; onBatch?: (msg: string) => void }) {
  useEffect(() => { if (open) useRobot.getState().fetchMyRobots(); }, [open]);
  const bulkRobots = useBulkRobots();
  const [selectedRobotId, setSelectedRobotId] = useState<number | null>(null);
  useEffect(() => {
    if (!bulkRobots.length) {
      setSelectedRobotId(null);
      return;
    }
    if (selectedRobotId == null || !bulkRobots.some((r) => r.id === selectedRobotId)) {
      setSelectedRobotId(bulkRobots[0].id);
    }
  }, [bulkRobots, selectedRobotId]);
  const BULK_ROBOT = bulkRobots.find((r) => r.id === selectedRobotId) ?? bulkRobots[0] ?? {
    id: null as number | null,
    name: "No bulk robot purchased",
    max: 50,
  };
  const [category, setCategory] = useState<Category>("overunder");
  const [contract, setContract] = useState<ContractType>("over");
  const [barrier, setBarrier] = useState(5);
  const [stake, setStake] = useState("1");
  const [numTrades, setNumTrades] = useState(5);
  const [autoPick, setAutoPick] = useState(false);
  const [phase, setPhase] = useState<"idle" | "scanning">("idle");
  const [executing, setExecuting] = useState(false);

  useEffect(() => {
    setContract(category === "overunder" ? "over" : category === "matches" ? "matches" : category === "risefall" ? "rise" : "even");
  }, [category]);
  useEffect(() => {
    if (open) setPhase("idle");
  }, [open]);

  const label = useMemo(() => {
    if (category === "overunder") return `${contract === "over" ? "Over" : "Under"} ${barrier}`;
    if (category === "risefall") return contract === "rise" ? "Rise" : "Fall";
    if (category === "matches") return `${contract === "matches" ? "Matches" : "Differs"} ${barrier}`;
    return contract === "even" ? "Even" : "Odd";
  }, [category, contract, barrier]);
  const stakeNum = Math.max(0.5, Number(stake) || 0.5);

  const execute = async (w: MarketScanResult) => {
    setExecuting(true);
    const b = ["over", "under", "matches", "differs"].includes(w.kind) ? w.barrier ?? barrier : barrier;
    onClose();
    onBatch?.(`${BULK_ROBOT.name} locked onto ${w.marketName}: firing ${numTrades} contracts`);

    const robotId = BULK_ROBOT.id;
    if (!robotId) {
      useRobot.getState().log("warn", "No bulk robot selected — purchase a Bulk AI robot first");
      setExecuting(false);
      setPhase("idle");
      return;
    }

    // Mirror PWA startBulkBatch: open session → show open trades → buy sound → API → settle + win/lose sounds
    const rs = useRobot.getState();
    rs.clearLogs();
    rs.setSessionStart(Date.now() - 1);
    rs.setRunning(true);
    rs.setFinished(null, null, null, null);
    rs.setStats({ runs: 0, wins: 0, losses: 0, pnl: 0, currentStake: stakeNum });
    const name = contractName({ kind: w.kind, barrier: b });
    const marketLabel = w.marketName || "Volatility Market";
    const robotLabel = BULK_ROBOT.name || "Bulk AI";
    rs.log("info", `${robotLabel}: ${numTrades} x ${name} on ${marketLabel} at $${stakeNum.toFixed(2)} each`);
    useUI.getState().set({ runPanelOpen: true, robotConfigOpen: false });

    const { useTrades } = await import("@/store/trades");
    const batchTs = Date.now();
    const openIds: (string | number)[] = [];
    for (let i = 0; i < numTrades; i++) {
      const id = `bulk-${batchTs}-${i}`;
      openIds.push(id);
      useTrades.getState().add({
        id,
        market: w.marketName,
        symbol: String(w.marketId),
        type: w.kind,
        barrier: b,
        stake: stakeNum,
        status: "open",
        profit: 0,
        payout: 0,
        origin: "robot",
        openedAt: batchTs + i,
        entryQuote: undefined,
        exitQuote: undefined,
      });
    }
    try { sfx.buy(); } catch {}

    try {
      const { api } = await import("@/lib/api");
      let accountType = "standard";
      try {
        const { useAccounts, isDemoType } = require("@/store/accounts");
        const active = useAccounts.getState().accounts.find((a: any) => a.id === useAccounts.getState().activeId);
        if (active?.account_type) {
          accountType = isDemoType(active.account_type)
            ? "demo"
            : active.account_type === "standard" || active.account_type === "demo"
              ? active.account_type
              : "standard";
        } else if (useAccounts.getState().loginType === "demo") {
          accountType = "demo";
        }
      } catch {}

      const res = await api.post<any>("/api/trading/trades/place-bulk/", {
        robot_id: robotId,
        market_id: Number(w.marketId),
        digit_contract_type: w.kind,
        digit_barrier: b,
        amount: stakeNum,
        number_of_trades: numTrades,
        account_type: accountType,
      });

      const trades = Array.isArray(res?.trades) ? res.trades : [];
      const batchEntry = Number(res?.entry_spot ?? 0) || undefined;
      const batchExit = Number(res?.exit_spot ?? 0) || undefined;
      const batchDigit = res?.last_digit;
      let wins = 0;
      let losses = 0;
      let pnl = 0;

      // Settle one-by-one so the run panel shows progression like the PWA
      for (let i = 0; i < openIds.length; i++) {
        const bt = trades[i] ?? {};
        const profit = Number(bt.profit ?? 0);
        const won = bt.is_win === true || (bt.is_win == null && profit > 0);
        const stake = Number(bt.amount ?? bt.stake ?? stakeNum) || stakeNum;
        const entry = Number(bt.entry_spot ?? bt.entrySpot ?? batchEntry ?? 0) || undefined;
        const exit = Number(bt.exit_spot ?? bt.exitSpot ?? batchExit ?? 0) || undefined;
        const digit = bt.last_digit_outcome ?? bt.last_digit ?? batchDigit;
        useTrades.getState().update(openIds[i], {
          status: won ? "won" : "lost",
          profit: won ? Math.abs(profit) || profit : profit < 0 ? profit : -stake,
          payout: won ? stake + Math.abs(profit) : 0,
          entryQuote: entry,
          exitQuote: exit,
          exitDigit: digit,
          last_digit: digit,
          closedAt: Date.now(),
          is_win: won,
        });
        if (won) {
          wins++;
          try { sfx.win(); } catch {}
        } else {
          losses++;
          try { sfx.lose(); } catch {}
        }
        const p = won ? Math.abs(Number(bt.profit ?? 0)) : -stake;
        pnl = Math.round((pnl + p) * 100) / 100;
        useRobot.getState().log(
          won ? "win" : "loss",
          `Bulk #${i + 1} ${name}: ${won ? "WON" : "LOST"}  ${entry ?? "—"} → ${exit ?? "—"}  digit ${digit ?? "—"}  ${p >= 0 ? "+" : ""}${p.toFixed(2)}`,
        );
        useRobot.getState().setStats({ runs: i + 1, wins, losses, pnl, currentStake: stakeNum });
        // Small pause so the Transactions list visibly fills
        await new Promise((r) => setTimeout(r, 180));
      }

      if (!trades.length) {
        openIds.forEach((id) => useTrades.getState().update(id, { status: "void", closedAt: Date.now() }));
        useRobot.getState().log("warn", "Bulk returned no trades");
      }

      try {
        const { useWallet } = require("@/store/wallet");
        const { useAccounts } = require("@/store/accounts");
        await Promise.all([
          useWallet.getState().fetchWallets?.() ?? Promise.resolve(),
          useAccounts.getState().fetchAccounts?.() ?? Promise.resolve(),
        ]);
      } catch {}
    } catch (e) {
      openIds.forEach((id) => {
        try { useTrades.getState().update(id, { status: "void", closedAt: Date.now() }); } catch {}
      });
      useRobot.getState().log("warn", e instanceof Error ? e.message : "Bulk request failed");
    }

    const finalPnl = useRobot.getState().stats?.pnl ?? 0;
    useRobot.getState().setRunning(false);
    // Mark session finished so RunPanel shows green (profit) / red (loss) with market + profit
    useRobot.getState().setFinished("batch", finalPnl, marketLabel, robotLabel);
    const profitLine =
      finalPnl >= 0
        ? `${robotLabel} on ${marketLabel} completed successfully! Final Profit: +$${Math.abs(finalPnl).toFixed(2)}`
        : `${robotLabel} on ${marketLabel} batch finished. Result: -$${Math.abs(finalPnl).toFixed(2)}`;
    useRobot.getState().log(finalPnl >= 0 ? "info" : "warn", profitLine);
    setExecuting(false);
    setPhase("idle");
  };

  return (
    <Modal visible={open} transparent animationType="fade" onRequestClose={onClose}>
      <View style={{ flex: 1, backgroundColor: "rgba(0,0,0,0.5)", justifyContent: "flex-end", padding: 8 }}>
        <View style={{ maxHeight: "92%", borderRadius: 24, overflow: "hidden", borderWidth: 1, borderColor: dark() ? "rgba(255,255,255,0.1)" : "rgba(255,255,255,0.4)", backgroundColor: dark() ? "rgba(9,9,11,0.96)" : "rgba(255,255,255,0.96)" }}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 12, paddingHorizontal: 16, paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: dark() ? "rgba(255,255,255,0.1)" : "rgba(255,255,255,0.3)", backgroundColor: dark() ? "rgba(255,255,255,0.05)" : "rgba(255,255,255,0.4)" }}>
            <LinearGradient colors={[INDIGO, "#9333EA"]} style={{ width: 40, height: 40, borderRadius: 16, alignItems: "center", justifyContent: "center" }}>
              <Sparkles size={20} color="#fff" />
            </LinearGradient>
            <View style={{ flex: 1 }}>
              <Text style={{ color: c.text, fontWeight: "700", fontSize: 17 }}>Bulk Scanner AI</Text>
              <Text style={{ color: tok().mutedFg, fontSize: 12 }}>Scans markets, robot fires the batch</Text>
            </View>
            <Pressable onPress={onClose} accessibilityLabel="Close" style={{ width: 36, height: 36, borderRadius: 12, alignItems: "center", justifyContent: "center", backgroundColor: dark() ? "#27272A" : "#F1F5F9" }}>
              <X size={16} color={c.text} />
            </Pressable>
          </View>
          <ScrollView contentContainerStyle={{ padding: 16, gap: 18 }}>
            {phase === "scanning" ? (
              <>
                <MarketScannerPanel autoStart executing={executing} executeLabel={`Fire ${numTrades} contracts`} restrict={autoPick ? undefined : { kinds: [contract], barrier: category === "evenodd" || category === "risefall" ? undefined : barrier }} targetLabel={autoPick ? undefined : label} onExecute={execute} />
                <Pressable onPress={() => setPhase("idle")} style={{ height: 44, borderRadius: 12, alignItems: "center", justifyContent: "center", ...idle() }}>
                  <Text style={{ color: c.text, fontSize: 13 }}>Back to settings</Text>
                </Pressable>
              </>
            ) : (
              <>
                <View>
                  <Label icon={<Rocket size={13} color={tok().mutedFg} />}>Bulk Robot</Label>
                  {bulkRobots.length === 0 ? (
                      <View style={{ padding: 12, borderRadius: 16, borderWidth: 1, borderColor: "rgba(244,63,94,0.35)", backgroundColor: "rgba(244,63,94,0.08)" }}>
                        <Text style={{ color: c.roseLight || "#F87171" }}>No bulk robot purchased</Text>
                        <Text style={{ color: tok().mutedFg, fontSize: 12, marginTop: 4 }}>Buy a Bulk AI robot on the Robots page first.</Text>
                      </View>
                    ) : (
                      <View style={{ gap: 8 }}>
                        {/* Dropdown-style robot selector */}
                        <View style={{ borderRadius: 16, borderWidth: 1, borderColor: border(), backgroundColor: surface(), overflow: "hidden" }}>
                          {bulkRobots.map((r) => {
                            const on = r.id === BULK_ROBOT.id;
                            return (
                              <Pressable
                                key={r.id}
                                onPress={() => setSelectedRobotId(r.id)}
                                style={{
                                  paddingHorizontal: 14,
                                  paddingVertical: 14,
                                  flexDirection: "row",
                                  alignItems: "center",
                                  justifyContent: "space-between",
                                  backgroundColor: on ? "rgba(99,102,241,0.18)" : "transparent",
                                  borderBottomWidth: 1,
                                  borderBottomColor: border(),
                                }}
                              >
                                <View style={{ flex: 1 }}>
                                  <Text style={{ color: on ? (dark() ? "#C7D2FE" : "#4338CA") : c.text, fontWeight: "700", fontSize: 14 }}>{r.name}</Text>
                                  <Text style={{ color: tok().mutedFg, fontSize: 11, marginTop: 2 }}>Max {r.max} trades per batch</Text>
                                </View>
                                {on ? (
                                  <View style={{ width: 22, height: 22, borderRadius: 11, backgroundColor: INDIGO, alignItems: "center", justifyContent: "center" }}>
                                    <Text style={{ color: "#fff", fontSize: 12, fontWeight: "800" }}>✓</Text>
                                  </View>
                                ) : (
                                  <View style={{ width: 22, height: 22, borderRadius: 11, borderWidth: 1.5, borderColor: border() }} />
                                )}
                              </Pressable>
                            );
                          })}
                        </View>
                        <Text style={{ color: tok().mutedFg, fontSize: 11 }}>
                          Selected: {BULK_ROBOT.name} · up to {BULK_ROBOT.max} trades per batch
                        </Text>
                      </View>
                    )}
                </View>
                <View>
                  <Label icon={<Target size={13} color={tok().mutedFg} />}>Market Type</Label>
                  <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
                    {CATS.map((x) => (
                      <Pressable key={x.id} onPress={() => setCategory(x.id)} style={{ flexBasis: "48%", flexGrow: 1, minHeight: 44, borderRadius: 12, alignItems: "center", justifyContent: "center", ...(category === x.id ? active : idle()) }}>
                        <Text style={{ color: category === x.id ? (dark() ? "#C7D2FE" : "#4338CA") : tok().mutedFg, fontSize: 12, fontWeight: "600" }}>{x.label}</Text>
                      </Pressable>
                    ))}
                  </View>
                </View>
                {category === "overunder" && <PairPicker left={{ label: `Over ${barrier}`, value: "over" }} right={{ label: `Under ${barrier}`, value: "under" }} value={contract} onPick={setContract} />}
                {category === "risefall" && <PairPicker left={{ label: "Rise", value: "rise" }} right={{ label: "Fall", value: "fall" }} value={contract} onPick={setContract} />}
                {category === "matches" && <PairPicker left={{ label: `Matches ${barrier}`, value: "matches" }} right={{ label: `Differs ${barrier}`, value: "differs" }} value={contract} onPick={setContract} />}
                {category === "evenodd" && <PairPicker left={{ label: "Even", value: "even" }} right={{ label: "Odd", value: "odd" }} value={contract} onPick={setContract} />}
                {(category === "overunder" || category === "matches") && (
                  <View>
                    <Label>Barrier Digit</Label>
                    <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
                      {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((d) => (
                        <Pressable key={d} onPress={() => setBarrier(d)} style={{ width: "18.4%", height: 40, borderRadius: 8, alignItems: "center", justifyContent: "center", ...(barrier === d ? active : idle()) }}>
                          <Text style={{ color: barrier === d ? (dark() ? "#C7D2FE" : "#4338CA") : tok().mutedFg, fontWeight: "700" }}>{d}</Text>
                        </Pressable>
                      ))}
                    </View>
                  </View>
                )}
                <View>
                  <Label>Stake per Trade</Label>
                  <Field value={stake} onChangeText={setStake} />
                </View>
                <View>
                  <Label>Number of Trades (max {BULK_ROBOT.max})</Label>
                  <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6, marginBottom: 8 }}>
                    {NUM_PRESETS.map((n) => (
                      <Pressable key={n} onPress={() => setNumTrades(n)} style={{ width: "31.5%", height: 40, borderRadius: 8, alignItems: "center", justifyContent: "center", ...(numTrades === n ? active : idle()) }}>
                        <Text style={{ color: numTrades === n ? (dark() ? "#C7D2FE" : "#4338CA") : tok().mutedFg, fontWeight: "600" }}>{n}</Text>
                      </Pressable>
                    ))}
                  </View>
                  <Field value={String(numTrades)} keyboardType="number-pad" onChangeText={(v) => setNumTrades(Math.min(BULK_ROBOT.max, Math.max(1, Number(v) || 1)))} />
                </View>
                <View style={{ borderRadius: 16, paddingHorizontal: 16, paddingVertical: 12, gap: 4, ...idle() }}>
                  {[
                    ["Robot", BULK_ROBOT.name],
                    ["Contract", label],
                    ["Stake × Trades", `${money(stakeNum)} × ${numTrades}`],
                    ["Total Deployed", money(stakeNum * numTrades)],
                  ].map(([k, v], i) => (
                    <View key={k} style={{ flexDirection: "row", justifyContent: "space-between" }}>
                      <Text style={{ color: tok().mutedFg, fontSize: 12 }}>{k}</Text>
                      <Text style={{ color: c.text, fontSize: 12, fontWeight: i === 3 ? "800" : "500" }}>{v}</Text>
                    </View>
                  ))}
                </View>
                <View>
                  <Label icon={<Target size={13} color={tok().mutedFg} />}>Scan Mode</Label>
                  <View style={{ flexDirection: "row", gap: 8 }}>
                    {[
                      { on: !autoPick, t: `My prediction (${label})`, f: () => setAutoPick(false) },
                      { on: autoPick, t: "Auto · best contract", f: () => setAutoPick(true) },
                    ].map((o) => (
                      <Pressable key={o.t} onPress={o.f} style={{ flex: 1, minHeight: 44, borderRadius: 16, alignItems: "center", justifyContent: "center", overflow: "hidden", paddingHorizontal: 6, ...(o.on ? { borderWidth: 1, borderColor: "rgba(129,140,248,0.5)", backgroundColor: "rgba(99,102,241,0.25)" } : idle()) }}>
                        <DropShine radius={16} />
                        <Text style={{ color: o.on ? (dark() ? "#C7D2FE" : "#4338CA") : tok().mutedFg, fontSize: 11, fontWeight: "600", textAlign: "center" }}>{o.t}</Text>
                      </Pressable>
                    ))}
                  </View>
                </View>
                <Pressable onPress={() => setPhase("scanning")}>
                  <LinearGradient colors={["#4F46E5", "#9333EA", "#DB2777"]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={{ height: 56, borderRadius: 16, overflow: "hidden", flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, borderWidth: 1, borderColor: "rgba(255,255,255,0.3)" }}>
                    <DropShine radius={16} />
                    <Zap size={20} color="#fff" />
                    <Text style={{ color: "#fff", fontWeight: "700", fontSize: 16 }}>Scan & Trade</Text>
                  </LinearGradient>
                </Pressable>
              </>
            )}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

/** Port of AIScannerFAB: floating "AI" button → scanner modal → starts the S-Digit robot on the picked market. */
export function AIScannerFAB({ hidden, onStarted }: { hidden?: boolean; onStarted?: (msg: string) => void }) {
  const running = useRobot((r) => r.running);
  const myRobots = useRobot((r) => r.myRobots) ?? [];
  const hasRobot = myRobots.some((ur) => ur.robot && (ur.robot.is_s_digit_robot === true || String(ur.robot.name || "").toLowerCase().includes("digit")));

  const [open, setOpen] = useState(false);
  useEffect(() => { if (open) useRobot.getState().fetchMyRobots(); }, [open]);
  const [stake, setStake] = useState("1");
  const [target, setTarget] = useState("10");
  const [stop, setStop] = useState("20");
  const [cat, setCat] = useState<Category>("overunder");
  const [scanning, setScanning] = useState(false);
  const [idx, setIdx] = useState(0);
  const [name, setName] = useState("");

  const run = async () => {
    setScanning(true);
    setIdx(0);
    const kinds: ContractType[] = cat === "overunder" ? ["over", "under"] : cat === "matches" ? ["differs"] : cat === "evenodd" ? ["even", "odd"] : ["rise", "fall"];
    const reports = await scanAllMarkets({ delayMs: 380, restrict: { kinds }, onProgress: (r, i) => { setIdx(i); setName(r.marketName); } });
    const best = reports.map((r) => r.best).sort((a, b) => b.score - a.score)[0];
    setScanning(false);
    setOpen(false);
    if (!best) return;
    useRobot.getState().setConfig({
      robotId: "s-digit",
      robotName: "S-Digit Robot",
      marketId: best.marketId,
      marketName: best.marketName,
      contract: best.kind,
      barrier: best.barrier ?? 5,
      baseStake: Math.max(0.5, Number(stake) || 0.5),
      multiplier: 2,
      martingale: true,
      targetProfit: Math.max(0, Number(target) || 0),
      stopLoss: Math.max(0, Number(stop) || 0),
      maxRuns: 100,
      durationTicks: 1,
    });
    void startRobot();
    onStarted?.(`AI picked ${best.marketName} · ${contractName(best).toUpperCase()}`);
  };

  if (hidden) return null;
  return (
    <>
      {!open && (
        <Pressable
          accessibilityLabel="AI Scanner"
          disabled={running}
          onPress={() => setOpen(true)}
          style={{
            position: "absolute",
            bottom: 8,
            alignSelf: "center",
            left: "50%",
            marginLeft: -34,
            width: 68,
            height: 68,
            borderRadius: 34,
            opacity: running ? 0.6 : 1,
            // Soft multi-layer edge glow (purple → fuchsia)
            shadowColor: "#C026D3",
            shadowOpacity: 0.95,
            shadowRadius: 18,
            shadowOffset: { width: 0, height: 0 },
            elevation: 16,
            zIndex: 50,
            borderWidth: 2,
            borderColor: "rgba(216,180,254,0.85)",
            backgroundColor: "transparent",
          }}
        >
          <View
            pointerEvents="none"
            style={{
              position: "absolute",
              top: -4,
              left: -4,
              right: -4,
              bottom: -4,
              borderRadius: 38,
              borderWidth: 1.5,
              borderColor: "rgba(168,85,247,0.55)",
            }}
          />
          <LinearGradient
            colors={GRAD}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={{ flex: 1, borderRadius: 32, alignItems: "center", justifyContent: "center" }}
          >
            <Sparkles size={14} color="rgba(255,255,255,0.85)" style={{ position: "absolute", top: 8, right: 8 }} />
            <Text style={{ color: "#fff", fontWeight: "800", fontSize: 18 }}>AI</Text>
          </LinearGradient>
        </Pressable>
      )}
      <Modal visible={open} transparent animationType="fade" onRequestClose={() => { if (!scanning) setOpen(false); }}>
        <Pressable onPress={() => !scanning && setOpen(false)} style={{ flex: 1, backgroundColor: "rgba(0,0,0,0.6)", justifyContent: "flex-end" }}>
          <Pressable onPress={() => {}} style={{ backgroundColor: surface(), borderTopLeftRadius: 24, borderTopRightRadius: 24, borderWidth: 1, borderColor: border(), overflow: "hidden" }}>
            <View style={{ paddingHorizontal: 24, paddingVertical: 18, borderBottomWidth: 1, borderBottomColor: border(), backgroundColor: surface2(), flexDirection: "row", alignItems: "center", gap: 12 }}>
              <LinearGradient colors={[INDIGO, "#D946EF"]} style={{ width: 40, height: 40, borderRadius: 20, alignItems: "center", justifyContent: "center" }}>
                <Sparkles size={18} color="#fff" />
              </LinearGradient>
              <View style={{ flex: 1 }}>
                <Text style={{ color: c.text, fontWeight: "800", fontSize: 17 }}>AI Market Scanner</Text>
                <Text style={{ color: tok().mutedFg, fontSize: 12 }}>Picks the market with the biggest recent deviation & trades it</Text>
              </View>
              {!scanning && (
                <Pressable onPress={() => setOpen(false)} hitSlop={10}>
                  <X size={20} color={tok().mutedFg} />
                </Pressable>
              )}
            </View>
            {scanning ? (
              <View style={{ padding: 32, alignItems: "center", gap: 18 }}>
                <ActivityIndicator size="large" color="#A855F7" />
                <View style={{ alignItems: "center" }}>
                  <Text style={{ color: c.text, fontWeight: "700" }}>Scanning markets…</Text>
                  <Text style={{ color: tok().mutedFg, fontSize: 12, marginTop: 4 }}>{name}</Text>
                  <Text style={{ color: tok().mutedFg, fontSize: 11, marginTop: 10 }}>{idx + 1} / {MARKETS.length}</Text>
                </View>
                <View style={{ width: "100%", height: 6, borderRadius: 99, backgroundColor: border(), overflow: "hidden" }}>
                  <LinearGradient colors={[INDIGO, "#D946EF"]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={{ height: "100%", width: `${((idx + 1) / MARKETS.length) * 100}%` }} />
                </View>
              </View>
            ) : (
              <View style={{ padding: 20, gap: 14 }}>
                <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
                  {(["overunder", "matches", "evenodd", "risefall"] as Category[]).map((k) => (
                    <Pressable key={k} onPress={() => setCat(k)} style={{ flexBasis: "48%", flexGrow: 1, borderRadius: 12, overflow: "hidden" }}>
                      {cat === k ? (
                        <LinearGradient colors={[INDIGO, "#D946EF"]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ paddingVertical: 11, alignItems: "center" }}>
                          <Text style={{ color: "#fff", fontSize: 12, fontWeight: "600" }}>{k === "overunder" ? "Over/Under" : k === "matches" ? "Match/Diff" : k === "risefall" ? "Rise/Fall" : "Even/Odd"}</Text>
                        </LinearGradient>
                      ) : (
                        <View style={{ paddingVertical: 11, alignItems: "center", backgroundColor: dark() ? "#27272A" : "#F1F5F9" }}>
                          <Text style={{ color: tok().mutedFg, fontSize: 12, fontWeight: "600" }}>{k === "overunder" ? "Over/Under" : k === "matches" ? "Match/Diff" : k === "risefall" ? "Rise/Fall" : "Even/Odd"}</Text>
                        </View>
                      )}
                    </Pressable>
                  ))}
                </View>
                <NumberField icon={<DollarSign size={14} color={tok().mutedFg} />} label="Stake Amount" value={stake} onChange={setStake} />
                <View style={{ flexDirection: "row", gap: 12 }}>
                  <View style={{ flex: 1 }}>
                    <NumberField icon={<Target size={14} color="#10B981" />} label="Target Profit" value={target} onChange={setTarget} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <NumberField icon={<ShieldAlert size={14} color="#F43F5E" />} label="Stop Loss" value={stop} onChange={setStop} />
                  </View>
                </View>
                {!hasRobot && <Text style={{ color: "#F59E0B", fontSize: 12, textAlign: "center" }}>No S-Digit Robot on your account. Add it free from Robots.</Text>}
                <Pressable disabled={!hasRobot} onPress={run} style={{ opacity: hasRobot ? 1 : 0.5 }}>
                  <LinearGradient colors={GRAD} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={{ paddingVertical: 15, borderRadius: 16, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8 }}>
                    <Zap size={18} color="#fff" />
                    <Text style={{ color: "#fff", fontWeight: "800" }}>Scan & Trade</Text>
                  </LinearGradient>
                </Pressable>
                <Text style={{ color: c.faint, fontSize: 10, textAlign: "center" }}>The scan reads recent ticks. It can't predict the next digit; results stay fair and random.</Text>
              </View>
            )}
          </Pressable>
        </Pressable>
      </Modal>
    </>
  );
}

function NumberField({ icon, label, value, onChange }: { icon: React.ReactNode; label: string; value: string; onChange: (v: string) => void }) {
  return (
    <View>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 6, marginBottom: 6 }}>
        {icon}
        <Text style={{ color: tok().mutedFg, fontSize: 12, fontWeight: "600" }}>{label}</Text>
      </View>
      <View style={{ flexDirection: "row", alignItems: "center", height: 46, borderRadius: 12, borderWidth: 1, borderColor: border(), backgroundColor: surface2(), paddingHorizontal: 12 }}>
        <Text style={{ color: tok().mutedFg, marginRight: 4 }}>$</Text>
        <TextInput value={value} onChangeText={onChange} keyboardType="decimal-pad" style={{ flex: 1, color: c.text, fontSize: 15 }} />
      </View>
    </View>
  );
}
