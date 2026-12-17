import { tok } from "@/components/trading/tokens";
import { useEffect, useState } from "react";
import { Modal, Pressable, ScrollView, Switch, Text, TextInput, View } from "react-native";
import { router } from "expo-router";
import { Minimize2, X } from "lucide-react-native";
import { useRobot, type BackendRobot } from "@/store/robot";
import { useUI } from "@/store/ui";
import { startRobot } from "@/engine/robotRunner";
import { CONTRACTS, barrierRange, needsBarrier, payoutMultiplier, winProbability, type ContractType } from "@/engine/contracts";
import { api } from "@/lib/api";
import { GradientButton } from "@/components/ui";
import { SelectField } from "@/components/trading/desk/DeskParts";
import { c } from "@/theme";

type BackendMarket = { id: number; name: string; display_name?: string };

function NumField({ label, value, onChange, min }: { label: string; value: number; onChange: (v: number) => void; min: number }) {
  const [text, setText] = useState(String(value));
  useEffect(() => setText(String(value)), [value]);
  return (
    <View style={{ flexBasis: "47%", flexGrow: 1 }}>
      <Text style={{ color: tok().mutedFg, fontSize: 13, marginBottom: 6 }}>{label}</Text>
      <TextInput
        value={text}
        onChangeText={(t) => setText(t.replace(/[^0-9.]/g, ""))}
        onBlur={() => {
          const v = Math.max(min, parseFloat(text) || min);
          setText(String(v));
          onChange(v);
        }}
        keyboardType="decimal-pad"
        style={{ backgroundColor: tok().card, borderWidth: 1, borderColor: tok().border, borderRadius: 12, color: c.text, paddingHorizontal: 12, paddingVertical: 10, fontSize: 15 }}
      />
    </View>
  );
}

export function RobotConfigModal() {
  const open = useUI((u) => u.robotConfigOpen);
  const setUI = useUI((u) => u.set);
  const { config: cfg, setConfig, myRobots, fetchMyRobots, running } = useRobot();
  const close = () => setUI({ robotConfigOpen: false });
  const minimise = () => {
    if (!cfg.backendRobotId && !cfg.robotId) return;
    setUI({ robotConfigOpen: false, robotArmed: !running });
  };

  const [markets, setMarkets] = useState<BackendMarket[]>([]);
  const [localRobots, setLocalRobots] = useState<BackendRobot[]>([]);

  useEffect(() => {
    if (!open) return;
    (async () => {
      await fetchMyRobots();
      // Direct fetch as fallback so purchased S-Digit always appears
      try {
        const data = await api.get<any>("/api/trading/user-robots/");
        const list = Array.isArray(data) ? data : data?.results ?? data?.user_robots ?? [];
        const robots = list
          .map((ur: any) => ur.robot || ur)
          .filter((r: any) => r && (r.is_s_digit_robot === true || String(r.name || "").toLowerCase().includes("digit") || String(r.name || "").toLowerCase().includes("s-digit")));
        if (robots.length) setLocalRobots(robots);
      } catch {}
    })();
  }, [open, fetchMyRobots]);

  useEffect(() => {
    (async () => {
      try {
        const data = await api.get<BackendMarket[] | { results?: BackendMarket[] }>("/api/trading/markets/");
        const list = Array.isArray(data) ? data : data?.results ?? [];
        const vol = list.filter((m) => String(m.name || "").toLowerCase().includes("volatility"));
        const finalList = vol.length ? vol : list;
        setMarkets(finalList);
        // Auto-pick a real backend market id if config still has the synthetic default
        const cur = useRobot.getState().config.marketId;
        if (finalList.length && (!cur || cur === "SYN10" || !/^\d+$/.test(String(cur)))) {
          const first = finalList[0];
          setConfig({
            marketId: String(first.id),
            marketName: first.display_name || first.name,
          });
        }
      } catch {
        setMarkets([]);
      }
    })();
  }, []);

  const fromStore = myRobots
    .map((ur) => ur.robot)
    .filter((r): r is BackendRobot => !!r && (r.is_s_digit_robot === true || String(r.name || "").toLowerCase().includes("digit")));
  const ownedSDigit = localRobots.length ? localRobots : fromStore;

  const [lo, hi] = barrierRange(cfg.contract);
  const label = (t: string) => <Text style={{ color: tok().mutedFg, fontSize: 13, marginBottom: 6, marginTop: 14 }}>{t}</Text>;

  return (
    <Modal visible={open} transparent animationType="fade" onRequestClose={close}>
      <View style={{ flex: 1, backgroundColor: "rgba(0,0,0,0.6)", justifyContent: "center", padding: 14 }}>
        <View style={{ maxHeight: "94%", backgroundColor: c.bg, borderWidth: 1, borderColor: c.border, borderRadius: 24, overflow: "hidden" }}>
          <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingHorizontal: 22, paddingVertical: 16, borderBottomWidth: 1, borderBottomColor: c.border }}>
            <Text style={{ color: c.text, fontSize: 20, fontWeight: "600" }}>S-Digit Robot</Text>
            <View style={{ flexDirection: "row", gap: 8 }}>
              <Pressable onPress={minimise} hitSlop={8} style={{ width: 36, height: 36, borderRadius: 12, borderWidth: 1, borderColor: tok().border, backgroundColor: tok().muted, alignItems: "center", justifyContent: "center" }}>
                <Minimize2 size={16} color={tok().mutedFg} />
              </Pressable>
              <Pressable onPress={close} hitSlop={8} style={{ width: 36, height: 36, borderRadius: 12, borderWidth: 1, borderColor: tok().border, backgroundColor: tok().muted, alignItems: "center", justifyContent: "center" }}>
                <X size={18} color={tok().mutedFg} />
              </Pressable>
            </View>
          </View>
          <ScrollView contentContainerStyle={{ padding: 22, paddingTop: 6 }}>
            {ownedSDigit.length === 0 ? (
              <View style={{ paddingVertical: 24, gap: 14 }}>
                <Text style={{ color: c.text, textAlign: "center" }}>You don't have an S-Digit robot yet.</Text>
                <Text style={{ color: tok().mutedFg, textAlign: "center" }}>Purchase one from the Robots page first.</Text>
                <GradientButton title="Open Robots" onPress={() => { close(); router.navigate("/robots"); }} />
              </View>
            ) : (
              <>
                {label("Select S-Digit Robot")}
                <SelectField
                  placeholder="Choose your S-Digit Robot..."
                  value={cfg.robotId}
                  onChange={(robotId) => {
                    const r = ownedSDigit.find((x) => String(x.id) === robotId);
                    setConfig({
                      robotId,
                      backendRobotId: r?.id ?? null,
                      robotName: r?.name || undefined,
                      contract: (r?.default_digit_contract_type as ContractType) || "even",
                      barrier: 5,
                      multiplier: 2,
                    });
                  }}
                  options={ownedSDigit.map((r) => ({ value: String(r.id), label: `${r.name} ⭐` }))}
                />

                {cfg.robotId && (
                  <>
                    {label("Volatility Market")}
                    <SelectField
                      placeholder="Select Volatility Market"
                      value={cfg.marketId}
                      onChange={(marketId) => {
                        const m = markets.find((x) => String(x.id) === String(marketId));
                        setConfig({
                          marketId,
                          marketName: m?.display_name || m?.name || undefined,
                        });
                      }}
                      options={markets.map((m) => ({ value: String(m.id), label: m.display_name || m.name }))}
                    />

                    {label("Contract Type")}
                    <SelectField
                      placeholder="Select contract"
                      value={cfg.contract}
                      onChange={(contract) => {
                        const [l, h] = barrierRange(contract as ContractType);
                        setConfig({ contract: contract as ContractType, barrier: Math.min(h, Math.max(l, cfg.barrier)) });
                      }}
                      options={CONTRACTS.map((x) => ({ value: x.type, label: x.label }))}
                    />

                    {needsBarrier(cfg.contract) && (
                      <>
                        {label("Prediction Digit (0-9)")}
                        <SelectField
                          placeholder="Select digit"
                          value={String(cfg.barrier)}
                          onChange={(v) => setConfig({ barrier: Number(v) })}
                          options={Array.from({ length: hi - lo + 1 }, (_, i) => ({ value: String(lo + i), label: String(lo + i) }))}
                        />
                      </>
                    )}

                    <Text style={{ color: c.faint, fontSize: 12, marginTop: 10 }}>
                      Win chance ≈ {Math.round(winProbability(cfg.contract, cfg.barrier) * 100)}% · payout ×{payoutMultiplier(cfg.contract, cfg.barrier).toFixed(2)}
                    </Text>

                    {label("Ticks per contract")}
                    <SelectField
                      placeholder="Ticks"
                      value={String(cfg.durationTicks)}
                      onChange={(v) => setConfig({ durationTicks: Number(v) })}
                      options={[1, 2, 3, 5, 10].map((n) => ({ value: String(n), label: String(n) }))}
                    />

                    <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 12, marginTop: 14 }}>
                      <NumField label="Initial Stake ($) — Min 0.5" value={cfg.baseStake} min={0.5} onChange={(baseStake) => setConfig({ baseStake })} />
                      <NumField label="Martingale Multiplier — Min 1" value={cfg.multiplier} min={1} onChange={(multiplier) => setConfig({ multiplier, martingale: multiplier > 1 })} />
                      <NumField label="Target Profit ($)" value={cfg.targetProfit} min={1} onChange={(targetProfit) => setConfig({ targetProfit })} />
                      <NumField label="Stop Loss ($)" value={cfg.stopLoss} min={1} onChange={(stopLoss) => setConfig({ stopLoss })} />
                      <NumField label="Max Runs" value={cfg.maxRuns} min={1} onChange={(maxRuns) => setConfig({ maxRuns: Math.round(maxRuns) })} />
                    </View>
                    <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginTop: 14 }}>
                      <Text style={{ color: c.text }}>Switch side after a loss</Text>
                      <Switch value={cfg.switchOnLoss} onValueChange={(switchOnLoss) => setConfig({ switchOnLoss })} />
                    </View>
                    <Text style={{ color: c.faint, fontSize: 11, marginTop: 12 }}>
                      Backend applies sashi / non-sashi bias on every trade.
                    </Text>
                    <View style={{ flexDirection: "row", gap: 10, marginTop: 18 }}>
                      <Pressable onPress={minimise} style={{ flexDirection: "row", alignItems: "center", gap: 6, paddingHorizontal: 16, borderRadius: 16, borderWidth: 1, borderColor: tok().border, backgroundColor: tok().muted }}>
                        <Minimize2 size={18} color={c.text} />
                        <Text style={{ color: c.text, fontWeight: "600" }}>Minimise</Text>
                      </Pressable>
                      <GradientButton
                        title={running ? "Robot is running" : "START ROBOT"}
                        disabled={running || (!cfg.backendRobotId && !cfg.robotId) || !cfg.marketId || !/^\d+$/.test(String(cfg.marketId))}
                        colors={["#059669", "#047857"]}
                        style={{ flex: 1 }}
                        onPress={() => {
                          setUI({ robotConfigOpen: false, robotArmed: false, runPanelOpen: true });
                          startRobot();
                        }}
                      />
                    </View>
                  </>
                )}
              </>
            )}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}
