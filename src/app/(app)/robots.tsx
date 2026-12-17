import { useEffect, useMemo, useState } from "react";
import { ActivityIndicator, Image, Modal, Pressable, ScrollView, Text, TextInput, View } from "react-native";
import { router } from "expo-router";
import { LinearGradient } from "expo-linear-gradient";
import { Bot, RefreshCw, Settings, Crown, Copy } from "lucide-react-native";
import { Backdrop, GradientButton, OutlineButton, PillTabs, styles as ui } from "@/components/ui";
import {
  useRobot,
  robotAccent,
  formatRobotPrice,
  type BackendRobot,
  type UserRobot,
} from "@/store/robot";
import { useWallet } from "@/store/wallet";
import { useAccounts, isDemoType, useActiveAccount } from "@/store/accounts";
import { useUI } from "@/store/ui";
import { c, money } from "@/theme";
import { mediaUrl } from "@/config/env";
import { getEliteConfig, saveEliteConfig } from "@/lib/eliteApi";

/** Robot image with graceful fallback when /media/… 404s. */
function RobotImage({
  path,
  style,
  iconSize = 48,
}: {
  path?: string | null;
  style: any;
  iconSize?: number;
}) {
  const uri = mediaUrl(path);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    setFailed(false);
  }, [uri]);
  if (!uri || failed) {
    return <Bot size={iconSize} color="#fff" />;
  }
  return (
    <Image
      source={{ uri }}
      style={style}
      resizeMode="cover"
      onError={() => setFailed(true)}
    />
  );
}

type Tab = "marketplace" | "my-robots";

const TIMEFRAMES = ["1m", "5m", "15m", "30m", "1h", "4h"];
const POPULAR_MARKETS = ["XAUUSD", "EURUSD", "GBPUSD", "USDJPY", "EURJPY", "BTCUSD", "ETHUSD", "NAS100", "US30", "XAGUSD"];

export default function Robots() {
  const balance = useWallet((w) => w.balance);
  const account = useActiveAccount();
  const {
    robots,
    myRobots,
    loading,
    error,
    fetchRobots,
    fetchMyRobots,
    purchase,
    running,
    config,
    setConfig,
  } = useRobot();
  const setUI = useUI((u) => u.set);
  const [tab, setTab] = useState<Tab>("my-robots");
  const [busyId, setBusyId] = useState<number | null>(null);
  const [localError, setLocalError] = useState<string | null>(null);
  const [eliteTarget, setEliteTarget] = useState<{ id: number; name: string } | null>(null);

  useEffect(() => {
    fetchRobots();
    fetchMyRobots();
  }, [fetchRobots, fetchMyRobots]);

  const ownedBackendIds = useMemo(
    () => new Set(myRobots.map((ur) => ur.robot?.id).filter(Boolean) as number[]),
    [myRobots]
  );

  const buy = async (robot: BackendRobot) => {
    setLocalError(null);
    setBusyId(robot.id);
    try {
      await purchase(robot.id, account?.account_type);
      setTab("my-robots");
    } catch (e) {
      setLocalError(e instanceof Error ? e.message : "Purchase failed");
    } finally {
      setBusyId(null);
    }
  };

  const configure = (ur: UserRobot | BackendRobot, isOwned: boolean) => {
    const robot = "robot" in ur && ur.robot ? ur.robot : (ur as BackendRobot);
    if (!robot?.id) return;

    // Digit-style (S-Digit / Bulk) → digits terminal config (correct for those types)
    if (robot.is_s_digit_robot || robot.is_bulk_robot) {
      if (!running) {
        setConfig({
          robotId: String(robot.id),
          backendRobotId: robot.id,
          contract: (robot.default_digit_contract_type as any) || "even",
          barrier: 5,
          multiplier: 2,
          martingale: true,
        });
      }
      router.navigate("/digits-trading");
      setUI({ robotConfigOpen: true });
      return;
    }

    // Elite robots open their own dedicated config (matches PWA EliteConfigPanel)
    if (robot.is_elite_robot) {
      setEliteTarget({ id: robot.id, name: robot.name || "Elite Robot" });
      return;
    }

    // Normal robots → trading interface (not digits)
    router.navigate("/trading");
  };

  const demo = isDemoType(account?.account_type);

  return (
    <Backdrop>
      <ScrollView contentContainerStyle={{ padding: 16, gap: 22, paddingBottom: 40 }}>
        <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start" }}>
          <View style={{ flex: 1 }}>
            <Text style={ui.h1}>Trading Robots</Text>
            <Text style={[ui.sub, { fontSize: 15 }]}>
              {demo ? "Demo robots from your account" : "Marketplace robots from Traderiser"}
            </Text>
          </View>
          <Pressable
            onPress={() => {
              fetchRobots();
              fetchMyRobots();
            }}
            style={{ padding: 10, borderRadius: 12, backgroundColor: c.card, borderWidth: 1, borderColor: c.border }}
            accessibilityLabel="Refresh robots"
          >
            <RefreshCw size={18} color={c.muted} />
          </Pressable>
        </View>

        <View style={{ borderRadius: 24, padding: 22, backgroundColor: c.bg, borderWidth: 1, borderColor: c.border }}>
          <Text style={{ color: c.muted, fontSize: 13, marginBottom: 6 }}>
            {demo ? "Demo Account" : "Account Balance"}
          </Text>
          <Text style={{ color: c.text, fontSize: 40, fontWeight: "800", letterSpacing: -1 }}>
            {money(balance)}
          </Text>
        </View>

        {(error || localError) && (
          <View style={{ borderRadius: 16, padding: 14, backgroundColor: "rgba(239,68,68,0.12)", borderWidth: 1, borderColor: "rgba(239,68,68,0.35)" }}>
            <Text style={{ color: "#FCA5A5", fontSize: 13 }}>{localError || error}</Text>
          </View>
        )}

        <PillTabs
          tabs={[
            { value: "my-robots", label: `My Robots${myRobots.length ? ` (${myRobots.length})` : ""}` },
            { value: "marketplace", label: "Marketplace" },
          ]}
          value={tab}
          onChange={setTab}
        />

        {loading && robots.length === 0 ? (
          <View style={{ padding: 40, alignItems: "center", gap: 12 }}>
            <ActivityIndicator color={c.blueLight} />
            <Text style={{ color: c.muted }}>Loading robots…</Text>
          </View>
        ) : null}

        {tab === "marketplace" &&
          robots.map((r) => {
            const have = ownedBackendIds.has(r.id);
            const accent = robotAccent(r);
            const priceLabel = formatRobotPrice(r);
            return (
              <View
                key={r.id}
                style={{ borderRadius: 24, padding: 20, backgroundColor: c.bg, borderWidth: 1, borderColor: c.border }}
              >
                <View style={{ position: "relative" }}>
                  <LinearGradient
                    colors={accent}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                    style={{
                      height: 130,
                      borderRadius: 16,
                      marginBottom: 14,
                      alignItems: "center",
                      justifyContent: "center",
                      overflow: "hidden",
                    }}
                  >
                    <RobotImage path={r.image} style={{ width: "100%", height: "100%" }} iconSize={48} />
                  </LinearGradient>
                  {/* Happy New Year offer banner */}
                  <View
                    style={{
                      position: "absolute",
                      top: 10,
                      right: 10,
                      backgroundColor: "#EC4899",
                      paddingHorizontal: 10,
                      paddingVertical: 5,
                      borderRadius: 12,
                      borderWidth: 1,
                      borderColor: "#F472B6",
                    }}
                  >
                    <Text style={{ color: "#fff", fontSize: 11, fontWeight: "800" }}>Happy New Year Offer</Text>
                  </View>
                </View>
                <Text style={{ color: c.text, fontSize: 20, fontWeight: "800", marginBottom: 6 }}>{r.name}</Text>
                <Text style={{ color: c.muted, fontSize: 13, lineHeight: 18, marginBottom: 12 }} numberOfLines={3}>
                  {r.description || "Automated trading robot"}
                </Text>
                <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6, marginBottom: 14 }}>
                  {r.is_s_digit_robot ? (
                    <Badge label="S-Digit" color="#EC4899" />
                  ) : null}
                  {r.is_elite_robot ? <Badge label="Elite" color="#F59E0B" /> : null}
                  {r.is_deriv_robot ? <Badge label="Deriv" color="#10B981" /> : null}
                  {r.is_bulk_robot ? <Badge label="Bulk AI" color="#6366F1" /> : null}
                  {typeof r.win_rate === "number" ? (
                    <Badge label={`${r.win_rate}% WR`} color={c.muted} />
                  ) : null}
                </View>
                <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 12 }}>
                  <Text style={{ color: c.text, fontSize: 20, fontWeight: "800" }}>{priceLabel}</Text>
                  {have ? (
                    <Text style={{ color: c.emeraldLight, fontWeight: "700" }}>Owned ✓</Text>
                  ) : (
                    <GradientButton
                      title={busyId === r.id ? "…" : demo && r.available_for_demo !== false ? "Add Robot" : "Buy"}
                      onPress={() => buy(r)}
                      disabled={busyId === r.id}
                      style={{ minWidth: 130 }}
                    />
                  )}
                </View>
              </View>
            );
          })}

        {tab === "marketplace" && !loading && robots.length === 0 && (
          <Empty
            title="No robots available"
            subtitle="The backend returned an empty catalogue. Check /api/trading/robots/."
            actionLabel="Retry"
            onAction={() => fetchRobots()}
          />
        )}

        {tab === "my-robots" &&
          (myRobots.length === 0 ? (
            <Empty
              title="No robots yet"
              subtitle="Purchase or add a robot from the Marketplace to start automated trading."
              actionLabel="Browse Marketplace"
              onAction={() => setTab("marketplace")}
            />
          ) : (
            myRobots.map((ur) => {
              const r = ur.robot;
              if (!r) return null;
              const accent = robotAccent(r);
              const active = running && (config.backendRobotId === r.id || config.robotId === String(r.id));
              return (
                <View
                  key={ur.id}
                  style={{
                    borderRadius: 20,
                    padding: 16,
                    backgroundColor: c.bg,
                    borderWidth: 1,
                    borderColor: active ? c.emerald : c.border,
                  }}
                >
                  <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
                    <LinearGradient
                      colors={accent}
                      style={{ width: 52, height: 52, borderRadius: 16, alignItems: "center", justifyContent: "center", overflow: "hidden" }}
                    >
                      <RobotImage path={r.image} style={{ width: 52, height: 52 }} iconSize={26} />
                    </LinearGradient>
                    <View style={{ flex: 1 }}>
                      <Text style={{ color: c.text, fontWeight: "700", fontSize: 16 }}>{r.name}</Text>
                      <Text style={{ color: c.muted, fontSize: 12 }}>
                        {[
                          r.is_s_digit_robot && "S-Digit",
                          r.is_elite_robot && "Elite",
                          r.is_deriv_robot && "Deriv",
                          r.is_bulk_robot && "Bulk",
                          ur.is_upgraded && "Upgraded",
                        ]
                          .filter(Boolean)
                          .join(" · ") || "Robot"}
                      </Text>
                      {active && (
                        <Text style={{ color: c.emeraldLight, fontSize: 12, fontWeight: "700", marginTop: 2 }}>
                          ● Running
                        </Text>
                      )}
                    </View>
                    <OutlineButton
                      title={r.is_elite_robot ? "Configure Elite" : active ? "Open" : "Configure"}
                      onPress={() => configure(ur, true)}
                    />
                  </View>
                </View>
              );
            })
          ))}
      </ScrollView>

      {eliteTarget && (
        <EliteConfigModal
          robotId={eliteTarget.id}
          robotName={eliteTarget.name}
          onClose={() => setEliteTarget(null)}
        />
      )}
    </Backdrop>
  );
}

function EliteConfigModal({
  robotId,
  robotName,
  onClose,
}: {
  robotId: number;
  robotName: string;
  onClose: () => void;
}) {
  const [timeframe, setTimeframe] = useState("5m");
  const [stake, setStake] = useState("1000");
  const [targetProfit, setTargetProfit] = useState("500");
  const [targetMarket, setTargetMarket] = useState("XAUUSD");
  const [customMarket, setCustomMarket] = useState("");
  const [saving, setSaving] = useState(false);
  const [lastCode, setLastCode] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isPro, setIsPro] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const res = await getEliteConfig();
        const cfg = (res as any)?.config || (res as any)?.data?.config;
        if (cfg) {
          setTimeframe(cfg.timeframe || "5m");
          setStake(String(cfg.stake || 1000));
          setTargetProfit(String(cfg.target_profit || 500));
          setTargetMarket(cfg.target_market || "XAUUSD");
          if (cfg.config_code) setLastCode(cfg.config_code);
          setIsPro(!!cfg.is_pro);
        }
      } catch {}
    })();
  }, [robotId]);

  const save = async () => {
    const stakeNum = Number(stake);
    const profitNum = Number(targetProfit);
    const market = (customMarket.trim() || targetMarket).toUpperCase();
    if (stakeNum < 1000) return setError("Minimum stake is $1000");
    if (profitNum < 50) return setError("Minimum target profit is $50");
    if (!market) return setError("Select or enter a target market");
    setError(null);
    setSaving(true);
    try {
      const res = await saveEliteConfig({
        timeframe,
        stake: stakeNum,
        target_profit: profitNum,
        target_market: market,
      });
      const code = (res as any)?.config_code || (res as any)?.data?.config_code || (res as any)?.config?.config_code;
      if (code) setLastCode(code);
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to save configuration");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal visible transparent animationType="slide" onRequestClose={onClose}>
      <View style={{ flex: 1, backgroundColor: "rgba(0,0,0,0.7)", justifyContent: "flex-end" }}>
        <View style={{ backgroundColor: c.card, borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 20, maxHeight: "90%" }}>
          <ScrollView contentContainerStyle={{ gap: 14, paddingBottom: 20 }}>
            <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
                {isPro ? <Crown size={20} color="#A855F7" /> : <Settings size={20} color="#F59E0B" />}
                <Text style={{ color: c.text, fontSize: 18, fontWeight: "800" }}>
                  {isPro ? "Elite Pro Configuration" : "Elite Robot Configuration"}
                </Text>
              </View>
              <Pressable onPress={onClose} style={{ padding: 6 }}>
                <Text style={{ color: c.muted, fontSize: 18 }}>✕</Text>
              </Pressable>
            </View>
            <Text style={{ color: c.muted, fontSize: 13 }}>
              Configure how <Text style={{ color: c.text, fontWeight: "700" }}>{robotName}</Text> will trade autonomously.
            </Text>

            <Text style={{ color: c.muted, fontSize: 12, marginTop: 4 }}>Timeframe</Text>
            <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
              {TIMEFRAMES.map((tf) => (
                <Pressable
                  key={tf}
                  onPress={() => setTimeframe(tf)}
                  style={{
                    paddingHorizontal: 14,
                    paddingVertical: 8,
                    borderRadius: 12,
                    backgroundColor: timeframe === tf ? c.blue : c.cardAlt,
                    borderWidth: 1,
                    borderColor: timeframe === tf ? c.blue : c.border,
                  }}
                >
                  <Text style={{ color: timeframe === tf ? "#fff" : c.text, fontWeight: "700" }}>{tf}</Text>
                </Pressable>
              ))}
            </View>

            <Text style={{ color: c.muted, fontSize: 12 }}>Stake (min $1000)</Text>
            <TextInput
              value={stake}
              onChangeText={setStake}
              keyboardType="numeric"
              style={{ backgroundColor: c.bg, color: c.text, borderRadius: 12, padding: 12, borderWidth: 1, borderColor: c.border }}
            />

            <Text style={{ color: c.muted, fontSize: 12 }}>Target Profit (min $50)</Text>
            <TextInput
              value={targetProfit}
              onChangeText={setTargetProfit}
              keyboardType="numeric"
              style={{ backgroundColor: c.bg, color: c.text, borderRadius: 12, padding: 12, borderWidth: 1, borderColor: c.border }}
            />

            <Text style={{ color: c.muted, fontSize: 12 }}>Target Market</Text>
            <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
              {POPULAR_MARKETS.map((m) => (
                <Pressable
                  key={m}
                  onPress={() => { setTargetMarket(m); setCustomMarket(""); }}
                  style={{
                    paddingHorizontal: 12,
                    paddingVertical: 6,
                    borderRadius: 10,
                    backgroundColor: targetMarket === m && !customMarket ? "#F59E0B22" : c.cardAlt,
                    borderWidth: 1,
                    borderColor: targetMarket === m && !customMarket ? "#F59E0B" : c.border,
                  }}
                >
                  <Text style={{ color: targetMarket === m && !customMarket ? "#F59E0B" : c.text, fontSize: 12 }}>{m}</Text>
                </Pressable>
              ))}
            </View>
            <TextInput
              value={customMarket}
              onChangeText={setCustomMarket}
              placeholder="Or custom market (e.g. XAUUSD)"
              placeholderTextColor={c.faint}
              style={{ backgroundColor: c.bg, color: c.text, borderRadius: 12, padding: 12, borderWidth: 1, borderColor: c.border }}
            />

            {lastCode && (
              <View style={{ flexDirection: "row", alignItems: "center", gap: 8, padding: 12, borderRadius: 12, backgroundColor: "rgba(16,185,129,0.12)", borderWidth: 1, borderColor: "rgba(16,185,129,0.4)" }}>
                <Text style={{ color: c.emeraldLight, flex: 1, fontWeight: "700" }}>Code: {lastCode}</Text>
                <Pressable onPress={() => { setCopied(true); setTimeout(() => setCopied(false), 1500); }}>
                  <Copy size={16} color={copied ? c.emeraldLight : c.muted} />
                </Pressable>
              </View>
            )}

            {error && <Text style={{ color: "#FCA5A5", fontSize: 13 }}>{error}</Text>}

            <GradientButton title={saving ? "Saving…" : "Save Configuration"} onPress={save} disabled={saving} />
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

function Badge({ label, color }: { label: string; color: string }) {
  return (
    <View
      style={{
        paddingHorizontal: 10,
        paddingVertical: 4,
        borderRadius: 999,
        backgroundColor: `${color}22`,
        borderWidth: 1,
        borderColor: `${color}55`,
      }}
    >
      <Text style={{ color, fontSize: 11, fontWeight: "700" }}>{label}</Text>
    </View>
  );
}

function Empty({
  title,
  subtitle,
  actionLabel,
  onAction,
}: {
  title: string;
  subtitle: string;
  actionLabel: string;
  onAction: () => void;
}) {
  return (
    <View
      style={{
        borderRadius: 24,
        padding: 28,
        backgroundColor: c.bg,
        borderWidth: 1,
        borderColor: c.border,
        alignItems: "center",
        gap: 12,
      }}
    >
      <Bot size={40} color={c.muted} />
      <Text style={{ color: c.text, fontSize: 16, fontWeight: "600" }}>{title}</Text>
      <Text style={{ color: c.muted, textAlign: "center" }}>{subtitle}</Text>
      <GradientButton title={actionLabel} onPress={onAction} />
    </View>
  );
}
