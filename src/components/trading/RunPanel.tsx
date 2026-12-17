import { tok } from "@/components/trading/tokens";
import { useMemo, useState } from "react";
import { Modal, Platform, Pressable, ScrollView, Text, View } from "react-native";
import { AlertCircle, Minimize2, RotateCcw, Square, Trophy } from "lucide-react-native";
import { useRobot } from "@/store/robot";
import { useUI } from "@/store/ui";
import { stopRobot } from "@/engine/robotRunner";
import { contractLabel } from "@/engine/contracts";
import { useRobotSession } from "./useRobotSession";
import { c, money, signed } from "@/theme";

type Tab = "transactions" | "summary" | "journal";

/** Full run view: Transactions / Summary / Journal, with totals footer. */
export function RunPanel() {
  const open = useUI((u) => u.runPanelOpen);
  const setUI = useUI((u) => u.set);
  const {
    running,
    logs,
    config,
    setSessionStart,
    clearLogs,
    finishedReason,
    finishedProfit,
    finishedMarketName,
    finishedRobotName,
    stats,
  } = useRobot();
  const session = useRobotSession();
  const [tab, setTab] = useState<Tab>("transactions");
  const close = () => setUI({ runPanelOpen: false });

  const totals = useMemo(() => {
    const settled = session.filter((t) => t.status === "won" || t.status === "lost");
    const totalStake = settled.reduce((a, t) => a + t.stake, 0);
    const totalPayout = settled.reduce((a, t) => a + (t.payout ?? 0), 0);
    const won = settled.filter((t) => t.status === "won").length;
    const net = Number.isFinite(stats?.pnl) ? stats.pnl : totalPayout - totalStake;
    return { totalStake, totalPayout, runs: settled.length, won, lost: settled.length - won, net };
  }, [session, stats?.pnl]);

  const ended = !running && (totals.runs > 0 || !!finishedReason);
  const mono = Platform.select({ ios: "Menlo", default: "monospace" });

  // Never show bare numeric market id ("6") — prefer real volatility name
  const resolveLabel = (v?: string | null) => {
    if (!v) return null;
    const s = String(v).trim();
    if (!s || /^\d+$/.test(s)) return null;
    return s;
  };
  const marketName =
    resolveLabel(finishedMarketName) ||
    resolveLabel(config.marketName) ||
    resolveLabel(config.marketId) ||
    "Volatility Market";
  const robotName =
    resolveLabel(finishedRobotName) ||
    resolveLabel(config.robotName) ||
    null;

  const finalPnl = finishedProfit != null ? finishedProfit : totals.net;
  // Profit ends: target hit, or bulk batch with non-negative PnL, or any end with positive PnL when reason missing
  const isProfitEnd =
    finishedReason === "target" ||
    (finishedReason === "batch" && finalPnl >= 0) ||
    ((!finishedReason || finishedReason === "maxruns" || finishedReason === "manual") && finalPnl > 0);
  const isInsufficient = finishedReason === "insufficient";
  const bannerTitle =
    finishedReason === "target"
      ? `${marketName} reached Target Profit!`
      : finishedReason === "stoploss"
        ? "Maximum Stop Loss Reached"
        : finishedReason === "insufficient"
          ? "Insufficient Balance"
          : finishedReason === "maxruns"
            ? `Maximum runs (${config.maxRuns}) reached`
            : finishedReason === "manual"
              ? robotName
                ? `${robotName} stopped`
                : "Robot stopped"
              : finishedReason === "batch"
                ? isProfitEnd
                  ? `${robotName ? robotName + " · " : ""}${marketName} completed successfully!`
                  : `${robotName ? robotName + " · " : ""}${marketName} batch finished`
                : `${marketName} · ${signed(finalPnl)}`;
  const bannerSub =
    finishedReason === "target"
      ? `Final Profit: +$${Math.abs(finalPnl).toFixed(2)}${robotName ? ` · ${robotName}` : ""}`
      : finishedReason === "stoploss"
        ? `Loss: -$${Math.abs(finalPnl).toFixed(2)}${robotName ? ` · ${robotName}` : ""}`
        : finishedReason === "insufficient"
          ? "Please recharge your account to continue auto-trading."
          : finishedReason === "batch"
            ? isProfitEnd
              ? `Final Profit: +$${Math.abs(finalPnl).toFixed(2)}`
              : `Result: -$${Math.abs(finalPnl).toFixed(2)}`
            : finalPnl !== 0
              ? `${finalPnl >= 0 ? "Final Profit" : "Result"}: ${finalPnl >= 0 ? "+" : "-"}$${Math.abs(finalPnl).toFixed(2)}`
              : logs.find((l) => l.level !== "win" && l.level !== "loss")?.text || "";

  return (
    <Modal visible={open} transparent animationType="slide" onRequestClose={close}>
      <View style={{ flex: 1, backgroundColor: "rgba(0,0,0,0.6)", justifyContent: "flex-end" }}>
        <View style={{ maxHeight: "90%", backgroundColor: c.bg, borderTopLeftRadius: 24, borderTopRightRadius: 24, borderWidth: 1, borderColor: c.border }}>
          <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingHorizontal: 20, paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: c.border }}>
            <Pressable onPress={close} style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
              <Minimize2 size={20} color={tok().mutedFg} />
              <Text style={{ color: tok().mutedFg }}>Minimize</Text>
            </Pressable>
            <View style={{ flexDirection: "row", gap: 8 }}>
              <Pressable onPress={() => stopRobot()} disabled={!running} style={{ flexDirection: "row", gap: 4, alignItems: "center", backgroundColor: c.red600, paddingHorizontal: 12, paddingVertical: 7, borderRadius: 8, opacity: running ? 1 : 0.5 }}>
                <Square size={14} color="#fff" />
                <Text style={{ color: "#fff", fontWeight: "600" }}>Stop</Text>
              </Pressable>
              <Pressable
                onPress={() => {
                  if (running) return;
                  setSessionStart(null);
                  clearLogs();
                  useRobot.getState().setFinished(null, null, null, null);
                }}
                style={{ flexDirection: "row", gap: 4, alignItems: "center", borderWidth: 1, borderColor: tok().border, backgroundColor: tok().card, paddingHorizontal: 12, paddingVertical: 7, borderRadius: 8, opacity: running ? 0.5 : 1 }}
              >
                <RotateCcw size={14} color={c.text} />
                <Text style={{ color: c.text, fontWeight: "600" }}>Reset</Text>
              </Pressable>
            </View>
          </View>

          {ended && (
            <View
              style={{
                marginHorizontal: 20,
                marginTop: 14,
                padding: 16,
                borderRadius: 16,
                flexDirection: "row",
                gap: 12,
                borderWidth: 1,
                borderColor: isProfitEnd
                  ? "rgba(16,185,129,0.4)"
                  : isInsufficient
                    ? "rgba(245,158,11,0.45)"
                    : "rgba(244,63,94,0.4)",
                backgroundColor: isProfitEnd
                  ? "rgba(16,185,129,0.1)"
                  : isInsufficient
                    ? "rgba(245,158,11,0.1)"
                    : "rgba(244,63,94,0.1)",
              }}
            >
              {isProfitEnd ? (
                <Trophy size={22} color={c.emeraldLight} />
              ) : (
                <AlertCircle size={22} color={isInsufficient ? c.amber : c.roseLight} />
              )}
              <View style={{ flex: 1 }}>
                <Text
                  style={{
                    color: isProfitEnd ? c.emeraldLight : isInsufficient ? c.amber : c.roseLight,
                    fontWeight: "700",
                    fontSize: 17,
                  }}
                >
                  {bannerTitle}
                </Text>
                {!!bannerSub && (
                  <Text style={{ color: tok().mutedFg, fontSize: 13, marginTop: 2 }}>{bannerSub}</Text>
                )}
              </View>
            </View>
          )}

          <View style={{ flexDirection: "row", marginHorizontal: 20, marginTop: 8, borderBottomWidth: 1, borderBottomColor: c.border }}>
            {(["transactions", "summary", "journal"] as Tab[]).map((k) => (
              <Pressable key={k} onPress={() => setTab(k)} style={{ flex: 1, alignItems: "center", paddingVertical: 12, borderBottomWidth: 2, borderBottomColor: tab === k ? c.blue500 : "transparent" }}>
                <Text style={{ color: tab === k ? c.text : tok().mutedFg, fontWeight: "600", textTransform: "capitalize" }}>{k}</Text>
              </Pressable>
            ))}
          </View>

          <ScrollView style={{ paddingHorizontal: 20 }} contentContainerStyle={{ paddingVertical: 12 }}>
            {tab === "transactions" &&
              (session.length === 0 ? (
                <Text style={{ color: c.faint, textAlign: "center", paddingVertical: 40 }}>No trades yet. Start the robot.</Text>
              ) : (
                session.map((t) => (
                  <View key={t.id} style={{ flexDirection: "row", alignItems: "center", paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: c.border, gap: 10 }}>
                    <View style={{ width: 70 }}>
                      <Text style={{ color: c.text, fontSize: 12, fontWeight: "600" }}>
                        {contractLabel(t.type)}
                        {t.barrier !== undefined ? ` ${t.barrier}` : ""}
                      </Text>
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={{ color: c.text, fontFamily: mono, fontSize: 12 }}>
                        <Text style={{ color: c.emeraldLight }}>↑ </Text>
                        {t.entryQuote ?? "—"}
                      </Text>
                      {t.status === "open" ? (
                        <Text style={{ color: c.amber, fontSize: 11 }}>Waiting for exit tick…</Text>
                      ) : (
                        <Text style={{ color: tok().mutedFg, fontFamily: mono, fontSize: 12 }}>
                          <Text style={{ color: c.roseLight }}>↓ </Text>
                          {t.exitQuote ?? "—"} {t.exitDigit !== undefined ? `[${t.exitDigit}]` : ""}
                        </Text>
                      )}
                    </View>
                    <View style={{ alignItems: "flex-end" }}>
                      <Text style={{ color: c.text, fontSize: 13 }}>{money(t.stake)}</Text>
                      {t.status !== "open" && <Text style={{ color: t.profit >= 0 ? c.emeraldLight : c.roseLight, fontWeight: "700", fontSize: 13 }}>{signed(t.profit)}</Text>}
                    </View>
                  </View>
                ))
              ))}

            {tab === "summary" && (
              <View style={{ gap: 2 }}>
                {[
                  ["Contract", `${contractLabel(config.contract)}${config.contract === "even" || config.contract === "odd" || config.contract === "rise" || config.contract === "fall" ? "" : ` ${config.barrier}`}`],
                  ["Initial stake", money(config.baseStake)],
                  ["Martingale", config.martingale ? `×${config.multiplier}` : "Off"],
                  ["Take profit", money(config.targetProfit)],
                  ["Stop loss", money(config.stopLoss)],
                  ["Max runs", String(config.maxRuns)],
                  ["Win rate", totals.runs ? `${Math.round((totals.won / totals.runs) * 100)}%` : "—"],
                ].map(([k, v]) => (
                  <View key={k} style={{ flexDirection: "row", justifyContent: "space-between", paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: c.border }}>
                    <Text style={{ color: c.faint }}>{k}</Text>
                    <Text style={{ color: c.text, fontWeight: "500" }}>{v}</Text>
                  </View>
                ))}
              </View>
            )}

            {tab === "journal" &&
              (logs.length === 0 ? (
                <Text style={{ color: c.faint, textAlign: "center", paddingVertical: 40 }}>Journal is empty.</Text>
              ) : (
                logs.map((l) => (
                  <View key={l.id} style={{ backgroundColor: tok().card, borderRadius: 16, padding: 12, marginBottom: 8 }}>
                    <Text style={{ color: c.faint, fontSize: 11 }}>{new Date(l.at).toLocaleTimeString()}</Text>
                    <Text style={{ color: l.level === "win" ? c.emeraldLight : l.level === "loss" ? c.roseLight : l.level === "warn" ? c.amber : c.text, marginTop: 2, fontSize: 13 }}>{l.text}</Text>
                  </View>
                ))
              ))}
          </ScrollView>

          <View style={{ flexDirection: "row", flexWrap: "wrap", borderTopWidth: 1, borderTopColor: c.border, paddingHorizontal: 20, paddingVertical: 12, paddingBottom: 28 }}>
            {[
              ["Total Stake", money(totals.totalStake), c.text],
              ["Total Payout", money(totals.totalPayout), c.text],
              ["Runs", String(totals.runs), c.text],
              ["Won", String(totals.won), c.emeraldLight],
              ["Lost", String(totals.lost), c.roseLight],
              ["Net P/L", signed(totals.net), totals.net >= 0 ? c.emeraldLight : c.roseLight],
            ].map(([k, v, col]) => (
              <View key={k} style={{ width: "33.3%", paddingVertical: 6 }}>
                <Text style={{ color: c.faint, fontSize: 11 }}>{k}</Text>
                <Text style={{ color: col, fontWeight: "600", fontSize: 15 }}>{v}</Text>
              </View>
            ))}
          </View>
        </View>
      </View>
    </Modal>
  );
}
