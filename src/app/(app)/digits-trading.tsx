import { tok } from "@/components/trading/tokens";
import { useEffect, useMemo, useRef, useState } from "react";
import { ScrollView, RefreshControl, Text, View, useWindowDimensions } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { LinearGradient } from "expo-linear-gradient";
import { DemoBanner, PageBackground } from "@/components/ui";
import { PriceChart, OSC_PANE_H } from "@/components/trading/PriceChart";
import { IndicatorTab } from "@/components/Indicators";
import { OSCILLATOR_ORDER, type IndicatorId } from "@/lib/indicators";
import { TopBar } from "@/components/trading/TopBar";
import { TerminalTabs, type TerminalTab } from "@/components/trading/TerminalTabs";
import { ModeTabs, type TradeMode } from "@/components/trading/ModeTabs";
import { MarketSelect } from "@/components/trading/MarketSelect";
import { DigitStrip, digitPct } from "@/components/trading/DigitStrip";
import { ManualTrader } from "@/components/trading/ManualTrader";
import { StakePanel } from "@/components/trading/StakePanel";
import { HistoryStrip } from "@/components/trading/HistoryStrip";
import { DigitPicker } from "@/components/trading/DigitPicker";
import { TradeButtons, type Side } from "@/components/trading/TradeButtons";
import { BottomNav } from "@/components/trading/BottomNav";
import { PositionsPanel } from "@/components/trading/PositionsPanel";
import { RobotDock } from "@/components/trading/RobotDock";
import { RunPanel } from "@/components/trading/RunPanel";
import { RobotConfigModal } from "@/components/trading/RobotConfigModal";
import { AnalysisTool } from "@/components/trading/AnalysisTool";
import { AIScannerFAB, BulkScannerModal } from "@/components/trading/Scanners";
import { useUI } from "@/store/ui";
import { barrierRange, payoutMultiplier, winProbability, type ContractType } from "@/engine/contracts";
import { placeContract } from "@/engine/tradeEngine";
import { isSyntheticMarket } from "@/engine/markets";
import { useTrades, type Trade } from "@/store/trades";
import { useRobot } from "@/store/robot";
import { api } from "@/lib/api";
import { backendTickFeed, type BackendTick } from "@/engine/backendTicks";
import { tap } from "@/lib/haptics";
import { c, signed } from "@/theme";

type BackendMarket = { id: number; name: string; display_name?: string };

const PAIRS: Record<TradeMode, [ContractType, ContractType]> = {
  matches: ["matches", "differs"],
  evenodd: ["even", "odd"],
  overunder: ["over", "under"],
  risefall: ["rise", "fall"],
};
const LABEL: Record<ContractType, string> = { matches: "Matches", differs: "Differs", even: "Even", odd: "Odd", over: "Over", under: "Under", rise: "Rise", fall: "Fall" };

export default function DigitsTrading() {
  const { width: winW } = useWindowDimensions();
  const [markets, setMarkets] = useState<BackendMarket[]>([]);
  const [marketId, setMarketId] = useState<string>("");
  const [terminal, setTerminal] = useState<Exclude<TerminalTab, "bulk">>("trader");
  const [mode, setMode] = useState<TradeMode>("evenodd");
  const [tab, setTab] = useState<"trade" | "positions">("trade");
  const [stake, setStake] = useState(10);
  const [ticks, setTicks] = useState(1);
  const [barrier, setBarrier] = useState(5);
  const [statsWindow, setStatsWindow] = useState(100);
  const [error, setError] = useState<string | null>(null);
  const [bulkOpen, setBulkOpen] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  // Indicators for the Rise/Fall candle chart
  const [indicators, setIndicators] = useState<IndicatorId[]>([]);
  const [indicatorMenuOpen, setIndicatorMenuOpen] = useState(false);
  const toggleIndicator = (id: IndicatorId) =>
    setIndicators((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  const robotPanelOpen = useUI((u) => u.robotConfigOpen || u.runPanelOpen);
  const toast = (m: string) => {
    setNotice(m);
    setTimeout(() => setNotice(null), 5000);
  };
  const [burst, setBurst] = useState<{ won: boolean; profit: number; digit?: number } | null>(null);
  // Highlight robot settlements on the chart too
  const lastRobotTrade = useTrades((s) => s.trades.find((t) => t.origin === "robot" && t.status !== "open"));
  useEffect(() => {
    if (!lastRobotTrade || lastRobotTrade.status === "open") return;
    setBurst({
      won: lastRobotTrade.status === "won",
      profit: lastRobotTrade.profit,
      digit: lastRobotTrade.exitDigit,
    });
    if (burstTimer.current) clearTimeout(burstTimer.current);
    burstTimer.current = setTimeout(() => setBurst(null), 1800);
  }, [lastRobotTrade?.id, lastRobotTrade?.status]);
  const burstTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const sessionStart = useRef(Date.now()).current;

  const [liveTicks, setLiveTicks] = useState<BackendTick[]>([]);

  useEffect(() => { useTrades.getState().fetchTrades(); }, []);

  // Load backend markets
  useEffect(() => {
    (async () => {
      try {
        const data = await api.get<any>("/api/trading/markets/?page_size=100");
        let list = Array.isArray(data) ? data : data?.results ?? [];
        let next = !Array.isArray(data) ? data?.next : null;
        while (next) {
          try {
            const more = await api.get<any>(next);
            list = list.concat(Array.isArray(more) ? more : more?.results ?? []);
            next = more?.next;
          } catch { break; }
        }
        // Digits trading: only volatility / synthetic markets (Boom/Crash are synthetic)
        // Digits trading: only synthetic indices (Volatility, Crash, Boom, Jump, Range Break)
        const volOnly = list.filter(isSyntheticMarket);
        setMarkets(volOnly);
        if (volOnly.length && !marketId) setMarketId(String(volOnly[0].id));
      } catch {}
    })();
  }, []);

  const selectedMarket = markets.find((m) => String(m.id) === marketId);
  const marketName = selectedMarket?.name || selectedMarket?.display_name || "";

  // Backend tick feed
  useEffect(() => {
    if (!marketName) return;
    backendTickFeed.start();
    backendTickFeed.setMarket(marketName);
    const unsub = backendTickFeed.subscribe(() => {
      setLiveTicks(backendTickFeed.getHistory());
    });
    return () => unsub();
  }, [marketName]);

  const chartHistory = liveTicks;
  const history = useMemo(() => chartHistory.slice(-statsWindow), [chartHistory, statsWindow]);
  const last = history[history.length - 1];
  const stats = useMemo(() => digitPct(history.map((t) => t.lastDigit)), [history]);

  const trades = useTrades((s) => s.trades);
  const robotRunning = useRobot((r) => r.running);
  const openCount = useMemo(() => trades.filter((t) => t.status === "open").length, [trades]);
  const mine = useMemo(() => trades.filter((t) => t.origin === "manual" && t.openedAt >= sessionStart && (t.status === "won" || t.status === "lost")).slice(0, 20), [trades, sessionStart]);
  const netPnl = mine.reduce((a, t) => a + t.profit, 0);

  const [leftType, rightType] = PAIRS[mode];
  const b = mode === "overunder" ? Math.min(8, Math.max(1, barrier)) : barrier;
  useEffect(() => {
    if (b !== barrier) setBarrier(b);
  }, [b, barrier]);

  useEffect(() => () => {
    if (burstTimer.current) clearTimeout(burstTimer.current);
  }, []);

  const buy = async (type: ContractType) => {
    setError(null);
    if (!marketId || !/^\d+$/.test(String(marketId))) {
      setError("Select a volatility market first");
      return;
    }
    tap();
    // 1s markets settle on next tick; others skip one and exit on the second tick
    const is1s = (marketName || "").toLowerCase().includes("1s");
    const duration = is1s ? 1 : 2;
    try {
      const t: Trade = await placeContract({ marketId, type, barrier: b, stake, durationTicks: duration, origin: "manual", backendMarketId: Number(marketId) });
      if (t.status === "won" || t.status === "lost") {
        tap(t.status === "won" ? "success" : "error");
        setBurst({ won: t.status === "won", profit: t.profit, digit: t.exitDigit });
        if (burstTimer.current) clearTimeout(burstTimer.current);
        burstTimer.current = setTimeout(() => setBurst(null), 1800);
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not place trade");
    }
  };

  const side = (type: ContractType, tone: "green" | "red"): Side => {
    const mult = payoutMultiplier(type, b);
    const noMarket = !marketId || !/^\d+$/.test(String(marketId));
    return {
      label: LABEL[type],
      payout: stake * mult,
      pct: winProbability(type, b) * 100,
      tone,
      onPress: () => buy(type),
      disabled: noMarket || robotRunning,
    };
  };

  const isManual = terminal === "manual";
  const chartH = winW >= 1024 ? 480 : winW >= 768 ? 384 : winW >= 640 ? 320 : 304;
  const showBarrier = mode === "matches" || mode === "overunder";
  const [bLo, bHi] = mode === "overunder" ? [1, 8] : barrierRange("matches");
  const candleChart = mode === "risefall" && !isManual;
  const oscCount = candleChart ? OSCILLATOR_ORDER.filter((id) => indicators.includes(id)).length : 0;
  const cardH = (isManual ? 26 : 0) + chartH + oscCount * (OSC_PANE_H + 4);
  useEffect(() => {
    if (!candleChart) setIndicatorMenuOpen(false);
  }, [candleChart]);

  return (
    <SafeAreaView edges={["top"]} style={{ flex: 1, backgroundColor: c.bg, overflow: "hidden" }}>
      <PageBackground variant="digits" />
      <View style={{ flex: 1, width: "100%", maxWidth: 960, alignSelf: "center" }}>

      <TopBar />
      <DemoBanner />
      <TerminalTabs
        active={bulkOpen ? "bulk" : terminal}
        onChange={(t) => {
          if (t === "bulk") return setBulkOpen(true);
          setBulkOpen(false);
          setTerminal(t);
        }}
        liveBadge={robotRunning}
      />
      {notice && (
        <View style={{ marginHorizontal: 12, marginTop: 6, borderRadius: 12, backgroundColor: "rgba(16,185,129,0.15)", borderWidth: 1, borderColor: "rgba(16,185,129,0.4)", paddingHorizontal: 12, paddingVertical: 8 }}>
          <Text style={{ color: c.emeraldLight, fontSize: 12, fontWeight: "600" }}>{notice}</Text>
        </View>
      )}

      <ScrollView style={{ flex: 1 }} refreshControl={<RefreshControl refreshing={false} onRefresh={() => {}} tintColor="#888" />} contentContainerStyle={{ paddingHorizontal: 12, paddingBottom: 140, gap: 16 }}>
        {tab === "trade" && terminal === "analysis" ? (
          <AnalysisTool
            markets={markets}
            onUse={(id, d) => {
              setMarketId(id);
              setMode("matches");
              setBarrier(d);
              setTerminal("trader");
            }}
          />
        ) : tab === "trade" ? (
          <>
            <ModeTabs mode={mode} onChange={setMode} />
            <View style={{ height: cardH, borderRadius: 24, backgroundColor: tok().card, borderWidth: 1, borderColor: tok().border, overflow: "hidden" }}>
              <View style={{ position: "absolute", top: 10, left: 10, zIndex: 20 }}>
                <MarketSelect value={marketId} onChange={setMarketId} compact />
              </View>
              {isManual ? (
                <ManualTrader
                  pct={stats.pct}
                  maxIdx={stats.maxIdx}
                  minIdx={stats.minIdx}
                  currentDigit={last?.lastDigit ?? null}
                  price={last ? last.price.toFixed(2) : "—"}
                  selected={showBarrier ? b : null}
                  onSelect={(d) => showBarrier && d >= bLo && d <= bHi && setBarrier(d)}
                  marketName={marketName || "Market"}
                  lastResult={
                    burst?.digit !== undefined && burst.digit !== null
                      ? { won: burst.won, digit: burst.digit }
                      : null
                  }
                  kind={leftType}
                  windowSize={statsWindow}
                />
              ) : (
                <PriceChart
                  prices={chartHistory.map((t) => Number(t.price)).filter(Number.isFinite)}
                  decimals={2}
                  chartType={mode === "risefall" ? "candle" : "line"}
                  burst={mode === "risefall" && burst ? { won: burst.won } : null}
                  indicators={candleChart ? indicators : []}
                />
              )}
              {candleChart && (
                <IndicatorTab
                  enabled={indicators}
                  onToggle={toggleIndicator}
                  onClear={() => setIndicators([])}
                  open={indicatorMenuOpen}
                  onOpenChange={setIndicatorMenuOpen}
                  maxHeight={cardH - 58}
                />
              )}
              {burst && !(mode === "risefall" && !isManual) && (
                <View pointerEvents="none" style={{ position: "absolute", left: 0, right: 0, bottom: 16, alignItems: "center" }}>
                  <View style={{ backgroundColor: burst.won ? "rgba(16,185,129,0.9)" : "rgba(244,63,94,0.9)", borderRadius: 999, paddingHorizontal: 18, paddingVertical: 8 }}>
                    <Text style={{ color: "#fff", fontWeight: "800", fontSize: 16 }}>
                      {burst.won ? "WON" : "LOST"} {signed(burst.profit)}
                    </Text>
                  </View>
                </View>
              )}
            </View>

            {!isManual && mode !== "risefall" && (
              <View style={{ marginTop: 18 }}>
                <DigitStrip
                  pct={stats.pct}
                  maxIdx={stats.maxIdx}
                  minIdx={stats.minIdx}
                  currentDigit={last?.lastDigit ?? null}
                  selected={showBarrier ? b : null}
                  highlight={burst?.digit !== undefined ? { digit: burst.digit, color: burst.won ? "green" : "red" } : null}
                  onSelect={(d) => showBarrier && d >= bLo && d <= bHi && setBarrier(d)}
                  windowSize={statsWindow}
                  available={history.length}
                  onWindowChange={setStatsWindow}
                />
              </View>
            )}

            <StakePanel stake={stake} setStake={setStake} ticks={ticks} setTicks={setTicks} />
            {showBarrier && (
              <DigitPicker
                digits={Array.from({ length: bHi - bLo + 1 }, (_, i) => bLo + i)}
                selected={b}
                onSelect={setBarrier}
              />
            )}
            <HistoryStrip history={mine.map(t => t.status === "won" ? "W" : "L")} netPnl={netPnl} />
            <View style={{ marginTop: 12, marginBottom: 8 }}><TradeButtons left={side(leftType, "green")} right={side(rightType, "red")} /></View>
            {error && <Text style={{ color: c.roseLight, textAlign: "center", marginTop: 8 }}>{error}</Text>}
          </>
        ) : (
          <PositionsPanel />
        )}
      </ScrollView>

      <RobotDock />
      <RunPanel />
      <RobotConfigModal />
      <BulkScannerModal open={bulkOpen} onClose={() => setBulkOpen(false)} onBatch={toast} />
      <AIScannerFAB hidden={bulkOpen || robotPanelOpen || tab !== "trade"} onStarted={toast} />
      <BottomNav tab={tab} onChange={setTab} openCount={openCount} />
      </View>
    </SafeAreaView>
  );
}
