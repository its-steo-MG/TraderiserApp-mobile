import { useEffect, useMemo, useRef, useState } from "react";
import { isForexOrCryptoMarket } from "@/engine/markets";
import { Pressable, ScrollView, RefreshControl, Text, View } from "react-native";
import { PageBackground } from "@/components/ui";
import { TradingViewChart } from "@/components/TradingViewChart";
import {
  ExecutionBadge,
  ExecutionPanel,
  FieldLabel,
  NumberField,
  RecentTrades,
  ResultModal,
  SelectField,
  TopTabs,
  fmt,
  green,
  isDark,
  mutedColor,
  red,
  solid,
  type SessionTrade,
} from "@/components/trading/desk/DeskParts";
import { SignalBot } from "@/components/trading/desk/SignalBot";
import { EliteRobotInterface } from "@/components/trading/desk/EliteRobotInterface";
import { api } from "@/lib/api";
import { useWallet } from "@/store/wallet";
import { useAccounts } from "@/store/accounts";
import { c } from "@/theme";

type Market = { id: number; name: string; display_name?: string; profit_multiplier?: string };
type TradeType = { id: number; name: string };
type UserRobot = {
  id: number;
  robot?: {
    id: number;
    name: string;
    is_elite_robot?: boolean;
    is_s_digit_robot?: boolean;
    is_bulk_robot?: boolean;
  } | null;
};
type TradeTypeKey = "risefall" | "buysell";

export default function TradingPage() {
  const [tab, setTab] = useState<"trading" | "signals">("trading");
  const [market, setMarket] = useState<string | null>(null);
  const [preDir, setPreDir] = useState<"rise" | "fall" | null>(null);
  return (
    <View style={{ flex: 1, backgroundColor: c.bg, overflow: "hidden" }}>
      <PageBackground />
      <View style={{ flex: 1, width: "100%", maxWidth: 960, alignSelf: "center" }}>
        <TopTabs
          tabs={[
            { value: "trading", label: "Trading Interface" },
            { value: "signals", label: "AI Signal Bot" },
          ]}
          value={tab}
          onChange={setTab}
        />
        {tab === "trading" ? (
          <TradingDashboard market={market} setMarket={setMarket} preDir={preDir} />
        ) : (
          <ScrollView contentContainerStyle={{ paddingBottom: 40 }}>
            <SignalBot
              onUse={(s, d) => {
                setMarket(s);
                setPreDir(d);
                setTab("trading");
              }}
            />
          </ScrollView>
        )}
      </View>
    </View>
  );
}

function TradingDashboard({
  market,
  setMarket,
  preDir,
}: {
  market: string | null;
  setMarket: (s: string) => void;
  preDir: "rise" | "fall" | null;
}) {
  const balance = useWallet((w) => w.balance);
  const fetchWallets = useWallet((w) => w.fetchWallets);
  const accounts = useAccounts((s) => s.accounts);
  const activeId = useAccounts((s) => s.activeId);
  const activeAccount = accounts.find((a) => a.id === activeId);
  const accountType = activeAccount?.account_type || "standard";

  const [markets, setMarkets] = useState<Market[]>([]);
  const [tradeTypes, setTradeTypes] = useState<TradeType[]>([]);
  const [userRobots, setUserRobots] = useState<UserRobot[]>([]);
  const [chartType, setChartType] = useState<"tradingview" | "analysis">("tradingview");
  const [mode, setMode] = useState<"manual" | "robot">("manual");
  const [selectedRobotId, setSelectedRobotId] = useState<string | null>(null);
  const [tradeTypeKey, setTradeTypeKey] = useState<TradeTypeKey | null>("risefall");
  const [direction, setDirection] = useState<"rise" | "fall">(preDir ?? "rise");
  const [amount, setAmount] = useState("");
  const [target, setTarget] = useState("");
  const [stop, setStop] = useState("");
  const [martingale, setMartingale] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [trades, setTrades] = useState<SessionTrade[]>([]);
  const [sessionProfit, setSessionProfit] = useState(0);
  const [running, setRunning] = useState(false);
  const [panel, setPanel] = useState(false);
  const [msg, setMsg] = useState<{ text: string; amount: number; isProfit: boolean } | null>(null);
  const runRef = useRef(false);
  const profitRef = useRef(0);
  const levelRef = useRef(0);

  useEffect(() => {
    if (preDir) setDirection(preDir);
  }, [preDir]);

  useEffect(() => {
    (async () => {
      try {
        const [mRes, tRes, rRes] = await Promise.all([
          api.get<Market[] | { results?: Market[] }>("/api/trading/markets/"),
          api.get<TradeType[] | { results?: TradeType[] }>("/api/trading/trade-types/"),
          api.get<UserRobot[] | { results?: UserRobot[]; user_robots?: UserRobot[] }>("/api/trading/user-robots/"),
        ]);
        const mList = Array.isArray(mRes) ? mRes : mRes?.results ?? [];
        const tList = Array.isArray(tRes) ? tRes : tRes?.results ?? [];
        const rList = Array.isArray(rRes) ? rRes : rRes?.user_robots ?? rRes?.results ?? [];
        // Volatility markets belong only on Digits Trading
        // Trading page: Forex and Crypto only (EURUSD, BTCUSDT ...); synthetics live on Digit Trading
        const nonVolMarkets = mList.filter((m) => isForexOrCryptoMarket(m as any));
        setMarkets(nonVolMarkets);
        setTradeTypes(tList);
        setUserRobots(rList);
        if (!market && nonVolMarkets.length) setMarket(nonVolMarkets[0].name);
      } catch {
        setError("Failed to load markets");
      }
    })();
  }, []);

  useEffect(
    () => () => {
      runRef.current = false;
    },
    [],
  );

  const selectedMarketObj = useMemo(
    () => markets.find((m) => m.name === market || m.display_name === market || String(m.id) === market),
    [markets, market],
  );

  // Flexible trade-type match — API names vary (Rise/Fall, CALL, Buy/Sell, …)
  const selectedTradeTypeObj = useMemo(() => {
    if (!tradeTypes.length) return null;
    const key = tradeTypeKey || "risefall";
    const lower = (s: string) => s.toLowerCase();
    if (key === "risefall") {
      return (
        tradeTypes.find((t) => /rise|fall|call|put|higher|lower/.test(lower(t.name))) ||
        tradeTypes[0]
      );
    }
    return (
      tradeTypes.find((t) => /buy|sell|long|short/.test(lower(t.name))) ||
      tradeTypes.find((t) => !/rise|fall|call|put/.test(lower(t.name))) ||
      tradeTypes[0]
    );
  }, [tradeTypes, tradeTypeKey]);

  const ownedRobots = useMemo(
    () =>
      userRobots
        .map((ur) => ur.robot)
        .filter(
          (r): r is NonNullable<typeof r> =>
            !!r && !!r.id && !r.is_s_digit_robot && !r.is_bulk_robot
        ),
    [userRobots],
  );

  const selectedRobot = useMemo(
    () => ownedRobots.find((r) => String(r.id) === String(selectedRobotId)) || null,
    [ownedRobots, selectedRobotId],
  );

  const isEliteMode = !!(selectedRobot?.is_elite_robot && mode === "robot");

  const labels = tradeTypeKey === "buysell" ? (["Buy", "Sell"] as const) : (["Rise", "Fall"] as const);

  const finish = (text: string, isProfit: boolean) => {
    runRef.current = false;
    setRunning(false);
    setMsg({ text, amount: profitRef.current, isProfit });
    fetchWallets?.();
  };

  const runSession = async (base: number, tp: number, sl: number) => {
    let stake = base;
    let level = 0;
    levelRef.current = 0;

    while (runRef.current) {
      const dir = direction;
      const id = `${Date.now()}`;
      const label = tradeTypeKey === "buysell" ? (dir === "rise" ? "buy" : "sell") : dir;

      setTrades((t) => [
        ...t,
        {
          id,
          market: market || "",
          direction: label,
          amount: stake,
          martingaleLevel: level,
          status: "pending",
          at: Date.now(),
        },
      ]);

      try {
        const body: Record<string, unknown> = {
          market_id: selectedMarketObj?.id,
          direction: label,
          amount: stake,
          account_type: accountType === "mt5-demo" || accountType === "deriv-demo" ? "demo" : accountType === "mt5" || accountType === "deriv" || accountType === "pro-fx" ? "standard" : accountType,
          use_martingale: martingale,
          martingale_level: level,
          robot_id: mode === "robot" && selectedRobotId ? Number(selectedRobotId) : null,
          target_profit: tp || undefined,
          stop_loss: sl || undefined,
        };
        if (selectedTradeTypeObj?.id) body.trade_type_id = selectedTradeTypeObj.id;

        const res = await api.post<{
          trades?: Array<{ is_win: boolean; profit: string | number; entry_spot?: string; exit_spot?: string }>;
          total_profit?: string | number;
          error?: string;
        }>("/api/trading/trades/place/", body);

        if ((res as any).error) throw new Error((res as any).error);

        const backendTrade = res.trades?.[0];
        const profit = Number(res.total_profit ?? backendTrade?.profit ?? 0);
        const won = backendTrade ? backendTrade.is_win : profit > 0;

        profitRef.current = Math.round((profitRef.current + profit) * 100) / 100;
        setSessionProfit(profitRef.current);

        setTrades((t) =>
          t.map((x) =>
            x.id === id
              ? {
                  ...x,
                  status: "completed",
                  isWin: won,
                  profit,
                  entrySpot: backendTrade?.entry_spot ? Number(backendTrade.entry_spot) : undefined,
                  exitSpot: backendTrade?.exit_spot ? Number(backendTrade.exit_spot) : undefined,
                }
              : x,
          ),
        );

        await fetchWallets?.();

        if (tp > 0 && profitRef.current >= tp) {
          finish("Target profit reached! Session closed in profit.", true);
          return;
        }
        if (sl > 0 && profitRef.current <= -sl) {
          finish("Stop loss reached. Session closed to protect your balance.", false);
          return;
        }

        if (martingale && !won) {
          stake = Math.round(stake * 2 * 100) / 100;
          level += 1;
          levelRef.current = level;
        } else {
          stake = base;
          level = 0;
          levelRef.current = 0;
        }
      } catch (e) {
        setTrades((t) => t.filter((x) => x.id !== id));
        finish(e instanceof Error ? `${e.message}. Trading stopped.` : "Trading stopped.", profitRef.current >= 0);
        return;
      }
    }
  };

  const placeTrade = () => {
    setError(null);
    const amt = Number.parseFloat(amount);
    if (!market || !selectedMarketObj) return setError("Please select a market");
    if (!tradeTypeKey) return setError("Please select a trade type");
    if (mode === "robot" && !selectedRobotId) return setError("Please select a robot");
    if (!(amt >= 0.5)) return setError("Minimum amount is $0.50");
    if (Number.isFinite(balance) && balance > 0 && amt > balance) return setError("Insufficient balance");
    if (runRef.current) return setError("A session is already running. Stop it first.");

    runRef.current = true;
    profitRef.current = 0;
    setSessionProfit(0);
    setTrades((t) => t.filter((x) => x.status === "completed"));
    setRunning(true);
    setPanel(true);
    void runSession(amt, Number.parseFloat(target) || 0, Number.parseFloat(stop) || 0);
  };

  const sym = market ?? "EURUSD";
  const executing = trades.filter((t) => t.status !== "completed").length;

  // Place Trade is clickable when market + amount are set. Trade type list may be empty from API —
  // we still allow place and send direction without trade_type_id if needed.
  const amountOk = !!amount && Number.parseFloat(amount) >= 0.5;
  const marketOk = !!market && !!selectedMarketObj;
  const robotOk = mode === "manual" || !!selectedRobotId;
  const canPlace = marketOk && amountOk && !!tradeTypeKey && robotOk && !running;

  return (
    <View style={{ flex: 1 }}>
      <ScrollView refreshControl={<RefreshControl refreshing={false} onRefresh={() => {}} tintColor="#888" />} contentContainerStyle={{ padding: 16, gap: 16, paddingBottom: panel ? 460 : 80 }}>
        <Text style={{ color: c.text, fontSize: 24, fontWeight: "800" }}>Trading Dashboard</Text>

        <View style={[solid(), { borderRadius: 8, padding: 14 }]}>
          <Text style={{ color: mutedColor(), fontSize: 12, marginBottom: 4 }}>Account Balance</Text>
          <Text style={{ color: green(), fontSize: 20, fontWeight: "800" }} numberOfLines={1}>
            ${fmt(balance)}
          </Text>
          <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginTop: 4 }}>
            <Text style={{ color: mutedColor(), fontSize: 12 }}>Session P/L:</Text>
            <View
              style={{
                borderRadius: 999,
                paddingHorizontal: 8,
                paddingVertical: 4,
                backgroundColor: sessionProfit >= 0 ? "rgba(34,197,94,0.15)" : "rgba(239,68,68,0.15)",
              }}
            >
              <Text style={{ color: sessionProfit >= 0 ? green() : red(), fontSize: 12, fontWeight: "700", fontFamily: "monospace" }}>
                ${sessionProfit.toFixed(2)}
              </Text>
            </View>
          </View>
        </View>

        <View style={{ flexDirection: "row", gap: 12 }}>
          <View style={[solid(), { flex: 1, borderRadius: 8, padding: 14 }]}>
            <Text style={{ color: mutedColor(), fontSize: 12, marginBottom: 4 }}>Session Profit</Text>
            <Text style={{ color: sessionProfit >= 0 ? green() : red(), fontSize: 20, fontWeight: "800" }}>
              ${sessionProfit.toFixed(2)}
            </Text>
          </View>
          <View style={[solid(), { flex: 1, borderRadius: 8, padding: 14 }]}>
            <Text style={{ color: mutedColor(), fontSize: 12, marginBottom: 4 }}>Trading Mode</Text>
            <Text style={{ color: isEliteMode ? "#A855F7" : isDark() ? "#F472B6" : "#DB2777", fontSize: 18, fontWeight: "800", textTransform: "capitalize" }}>
              {isEliteMode ? "Elite Robot" : mode}
            </Text>
          </View>
        </View>

        <View style={{ alignItems: "flex-end" }}>
          <SelectField
            placeholder="Select Chart"
            value={chartType}
            onChange={setChartType}
            style={{ width: 180 }}
            options={[
              { value: "tradingview", label: "Trading View" },
              { value: "analysis", label: "Technical Analysis" },
            ]}
          />
        </View>
        <View style={[solid(), { borderRadius: 12, overflow: "hidden" }]}>
          <TradingViewChart
            symbol={sym.startsWith("OANDA:") || sym.includes(":") ? sym : `OANDA:${sym}`}
            height={chartType === "tradingview" ? 500 : 460}
            variant={chartType === "tradingview" ? "advanced" : "technical"}
          />
        </View>

        <View style={{ gap: 16 }}>
          <View>
            <Text style={{ color: mutedColor(), fontSize: 12, marginBottom: 4 }}>Trading Mode</Text>
            <SelectField
              placeholder="Select mode"
              value={mode}
              onChange={(v) => {
                setMode(v);
                if (v === "manual") setSelectedRobotId(null);
              }}
              options={[
                { value: "manual", label: "Manual" },
                { value: "robot", label: "Robot" },
              ]}
            />
          </View>

          {/* PWA parity: robot dropdown appears when mode === robot */}
          {mode === "robot" && (
            <View>
              <FieldLabel>Select Robot</FieldLabel>
              <SelectField
                placeholder={ownedRobots.length ? "Choose your robot…" : "No robots owned yet"}
                value={selectedRobotId}
                onChange={(id) => setSelectedRobotId(id)}
                options={ownedRobots.map((r) => ({
                  value: String(r.id),
                  label: r.is_elite_robot ? `${r.name} ★ Elite` : r.name,
                }))}
              />
              {!ownedRobots.length && (
                <Text style={{ color: mutedColor(), fontSize: 12, marginTop: 6 }}>
                  Purchase a robot from the Robots page to use robot mode.
                </Text>
              )}
            </View>
          )}
        </View>

        {isEliteMode && selectedRobot ? (
          <EliteRobotInterface
            robotName={selectedRobot.name}
            accountType={
              accountType === "mt5-demo" || accountType === "deriv-demo"
                ? "demo"
                : accountType === "mt5" || accountType === "deriv" || accountType === "pro-fx"
                  ? "standard"
                  : accountType
            }
            onResetToNormal={() => {
              setSelectedRobotId(null);
              setMode("manual");
            }}
          />
        ) : (
          <View style={[solid(), { borderRadius: 12, padding: 16, gap: 22 }]}>
            <View>
              <FieldLabel>Market</FieldLabel>
              <SelectField
                placeholder="Select market"
                value={market}
                onChange={setMarket}
                options={markets.map((m) => ({
                  value: m.name,
                  label: m.display_name || m.name,
                }))}
              />
            </View>
            <View>
              <FieldLabel>Trade Type</FieldLabel>
              <SelectField
                placeholder="Select trade type"
                value={tradeTypeKey}
                onChange={setTradeTypeKey}
                options={[
                  { value: "risefall", label: "Rise/Fall" },
                  { value: "buysell", label: "Buy/Sell" },
                ]}
              />
            </View>
            {mode === "manual" && (
              <View>
                <FieldLabel>Direction</FieldLabel>
                <View style={{ flexDirection: "row", gap: 12 }}>
                  {(["rise", "fall"] as const).map((d, i) => {
                    const on = direction === d;
                    return (
                      <Pressable
                        key={d}
                        onPress={() => setDirection(d)}
                        style={{
                          flex: 1,
                          paddingVertical: 10,
                          borderRadius: 8,
                          alignItems: "center",
                          backgroundColor: on ? (i === 0 ? "#16A34A" : "#DC2626") : isDark() ? "#27272A" : "#F1F5F9",
                          borderWidth: on ? 0 : 2,
                          borderColor: isDark() ? "#3F3F46" : "#E2E8F0",
                        }}
                      >
                        <Text style={{ color: on ? "#fff" : isDark() ? "#D4D4D8" : "#475569", fontWeight: "700" }}>
                          {labels[i]}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              </View>
            )}
            <View>
              <FieldLabel>Amount (USD)</FieldLabel>
              <NumberField value={amount} onChange={setAmount} placeholder="Enter amount" />
              <Text style={{ color: mutedColor(), fontSize: 12, marginTop: 8 }}>Available: ${fmt(balance)}</Text>
            </View>
            <View>
              <FieldLabel>Target Profit (USD)</FieldLabel>
              <NumberField value={target} onChange={setTarget} placeholder="Optional" />
            </View>
            <View>
              <FieldLabel>Stop Loss (USD)</FieldLabel>
              <NumberField value={stop} onChange={setStop} placeholder="Optional" />
            </View>
            <Pressable onPress={() => setMartingale((v) => !v)} style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
              <View
                style={{
                  width: 16,
                  height: 16,
                  borderRadius: 4,
                  borderWidth: 1,
                  borderColor: isDark() ? "#52525B" : "#CBD5E1",
                  backgroundColor: martingale ? "#2563EB" : "transparent",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                {martingale && <Text style={{ color: "#fff", fontSize: 10, fontWeight: "900" }}>✓</Text>}
              </View>
              <Text style={{ color: isDark() ? "#E2E8F0" : "#334155", fontSize: 14, fontWeight: "500" }}>Use Martingale</Text>
            </Pressable>
            {error && <Text style={{ color: red(), fontSize: 13 }}>{error}</Text>}
            {!canPlace && !running && (
              <Text style={{ color: mutedColor(), fontSize: 12 }}>
                {!marketOk
                  ? "Select a market to enable Place Trade"
                  : !amountOk
                    ? "Enter an amount of at least $0.50"
                    : mode === "robot" && !selectedRobotId
                      ? "Select a robot to enable Place Trade"
                      : "Fill the required fields to place a trade"}
              </Text>
            )}
            <Pressable
              disabled={!canPlace}
              onPress={placeTrade}
              style={({ pressed }) => ({
                backgroundColor: pressed ? "#1D4ED8" : "#2563EB",
                opacity: canPlace ? 1 : 0.5,
                borderRadius: 8,
                paddingVertical: 18,
                alignItems: "center",
              })}
            >
              <Text style={{ color: "#fff", fontWeight: "800", fontSize: 18 }}>
                {running ? "Trading..." : "Place Trade"}
              </Text>
            </Pressable>
          </View>
        )}

        {!isEliteMode && <RecentTrades trades={trades} />}
      </ScrollView>

      {!isEliteMode &&
        (panel ? (
          <ExecutionPanel
            trades={trades}
            sessionProfit={sessionProfit}
            active={running}
            onStop={() => {
              runRef.current = false;
              setRunning(false);
              setTrades((t) => t.filter((x) => x.status === "completed"));
            }}
            onClose={() => setPanel(false)}
          />
        ) : (
          <ExecutionBadge count={executing} onPress={() => setPanel(true)} />
        ))}
      <ResultModal msg={msg} onClose={() => setMsg(null)} />
    </View>
  );
}
