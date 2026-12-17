import { useState, type ReactNode } from "react";
import { Modal, Pressable, ScrollView, Text, TextInput, View, useWindowDimensions, type ViewStyle } from "react-native";
import { CheckCircle2, ChevronDown, Check, X, XCircle, ArrowUpRight, ArrowDownRight, Activity } from "lucide-react-native";
import { LinearGradient } from "expo-linear-gradient";
import { DropShine } from "@/components/ui";
import { c } from "@/theme";

export const isDark = () => c.statusBar === "light";
/** bg-white dark:bg-zinc-900 border-slate-200 dark:border-zinc-800 (solid opaque cards in the web app). */
export const solid = (): ViewStyle => ({ backgroundColor: isDark() ? "#18181B" : "#FFFFFF", borderWidth: 1, borderColor: isDark() ? "#27272A" : "#E2E8F0" });
const field = (): ViewStyle => ({ backgroundColor: isDark() ? "#27272A" : "#FFFFFF", borderWidth: 1, borderColor: isDark() ? "#3F3F46" : "#E2E8F0", borderRadius: 8, height: 42, paddingHorizontal: 12 });
const labelColor = () => (isDark() ? "#E2E8F0" : "#334155");
export const mutedColor = () => (isDark() ? "#A1A1AA" : "#64748B");
export const green = () => (isDark() ? "#4ADE80" : "#16A34A");
export const red = () => (isDark() ? "#F87171" : "#DC2626");
export const fmt = (v: number) => Math.abs(v).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export function FieldLabel({ children }: { children: ReactNode }) {
  return <Text style={{ color: labelColor(), fontSize: 14, fontWeight: "500", marginBottom: 8 }}>{children}</Text>;
}

/** shadcn Select look: trigger + popover list. */
export function SelectField<T extends string>({ value, options, onChange, placeholder, style, testID }: { value: T | null; options: { value: T; label: string; note?: string }[]; onChange: (v: T) => void; placeholder?: string; style?: ViewStyle; testID?: string }) {
  const [open, setOpen] = useState(false);
  const cur = options.find((o) => o.value === value);
  return (
    <>
      <Pressable testID={testID} accessibilityRole="button" accessibilityLabel={placeholder ?? "Select"} onPress={() => setOpen(true)} style={[field(), { flexDirection: "row", alignItems: "center", justifyContent: "space-between" }, style]}>
        <Text style={{ color: cur ? c.text : mutedColor(), fontSize: 14 }} numberOfLines={1}>
          {cur ? cur.label : placeholder}
        </Text>
        <ChevronDown size={16} color={mutedColor()} />
      </Pressable>
      <Modal transparent visible={open} animationType="fade" onRequestClose={() => setOpen(false)}>
        <Pressable style={{ flex: 1, backgroundColor: "rgba(0,0,0,0.45)", justifyContent: "center", padding: 24 }} onPress={() => setOpen(false)}>
          <View style={[solid(), { borderRadius: 12, maxHeight: 460, overflow: "hidden" }]}>
            <ScrollView>
              {options.map((o) => (
                <Pressable
                  key={o.value}
                  onPress={() => {
                    onChange(o.value);
                    setOpen(false);
                  }}
                  style={({ pressed }) => ({ flexDirection: "row", alignItems: "center", gap: 8, paddingVertical: 12, paddingHorizontal: 14, backgroundColor: pressed ? (isDark() ? "#27272A" : "#F1F5F9") : "transparent" })}
                >
                  <View style={{ width: 16 }}>{o.value === value && <Check size={14} color={c.text} />}</View>
                  <Text style={{ color: c.text, fontSize: 14, flex: 1 }}>{o.label}</Text>
                  {o.note && <Text style={{ color: green(), fontSize: 12 }}>{o.note}</Text>}
                </Pressable>
              ))}
            </ScrollView>
          </View>
        </Pressable>
      </Modal>
    </>
  );
}

export function NumberField({ value, onChange, placeholder, testID }: { value: string; onChange: (v: string) => void; placeholder?: string; testID?: string }) {
  return (
    <TextInput
      testID={testID}
      accessibilityLabel={placeholder}
      value={value}
      onChangeText={(t) => onChange(t.replace(/[^0-9.]/g, ""))}
      placeholder={placeholder}
      placeholderTextColor={isDark() ? "#71717A" : "#94A3B8"}
      keyboardType="decimal-pad"
      style={[field(), { color: c.text, fontSize: 14 }]}
    />
  );
}

/** "Trading Interface | AI Signal Bot" sticky tab bar. */
export function TopTabs<T extends string>({ tabs, value, onChange }: { tabs: { value: T; label: string }[]; value: T; onChange: (v: T) => void }) {
  const { width } = useWindowDimensions();
  const narrow = width < 400;
  return (
    <View style={{ padding: 16, borderBottomWidth: 1, borderColor: isDark() ? "#27272A" : "#E2E8F0", backgroundColor: isDark() ? "rgba(0,0,0,0.7)" : "rgba(255,255,255,0.8)" }}>
      <View style={{ flexDirection: "row", alignSelf: narrow ? "stretch" : "flex-start", gap: 6, padding: 6, borderRadius: 16, backgroundColor: isDark() ? "rgba(15,23,42,0.8)" : "#F1F5F9", borderWidth: 1, borderColor: isDark() ? "#27272A" : "#E2E8F0" }}>
        {tabs.map((t) => {
          const active = t.value === value;
          return (
            <Pressable key={t.value} accessibilityRole="tab" accessibilityState={{ selected: active }} onPress={() => onChange(t.value)} style={{ borderRadius: 12, overflow: "hidden", flex: narrow ? 1 : undefined }}>
              {active ? (
                <View style={{ borderRadius: 12, overflow: "hidden", shadowColor: c.pink, shadowOpacity: 0.25, shadowRadius: 10, elevation: 4 }}>
                  <GradientFill narrow={narrow}>
                    <Text numberOfLines={1} style={{ color: "#fff", fontWeight: "600", fontSize: narrow ? 13 : 15, textAlign: "center" }}>{t.label}</Text>
                  </GradientFill>
                </View>
              ) : (
                <View style={{ paddingHorizontal: narrow ? 8 : 22, paddingVertical: 12 }}>
                  <Text numberOfLines={1} style={{ color: mutedColor(), fontWeight: "600", fontSize: narrow ? 13 : 15, textAlign: "center" }}>{t.label}</Text>
                </View>
              )}
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

function GradientFill({ children, narrow }: { children: ReactNode; narrow?: boolean }) {
  return (
    <LinearGradient colors={["#EC4899", "#9333EA"]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={{ paddingHorizontal: narrow ? 8 : 22, paddingVertical: 12 }}>
      <DropShine radius={12} />
      {children}
    </LinearGradient>
  );
}

export type SessionTrade = {
  id: string;
  market: string;
  direction: string;
  amount: number;
  martingaleLevel: number;
  status: "pending" | "executing" | "completed";
  timeLeft?: number;
  entrySpot?: number;
  exitSpot?: number;
  profit?: number;
  isWin?: boolean;
  at: number;
};

/** Result modal: check / X, message, amount, "View Trade & Exit". */
export function ResultModal({ msg, onClose }: { msg: { text: string; amount: number; isProfit: boolean } | null; onClose: () => void }) {
  if (!msg) return null;
  const col = msg.isProfit ? green() : red();
  return (
    <Modal transparent visible animationType="fade" onRequestClose={onClose}>
      <View style={{ flex: 1, backgroundColor: "rgba(0,0,0,0.5)", alignItems: "center", justifyContent: "center", padding: 16 }}>
        <View style={{ width: "100%", maxWidth: 384, borderRadius: 24, padding: 32, backgroundColor: isDark() ? "#18181B" : "#FFFFFF", borderWidth: 1, borderColor: isDark() ? "#3F3F46" : "#E2E8F0" }}>
          <View style={{ alignItems: "center", marginBottom: 24 }}>
            <View style={{ padding: 16, borderRadius: 999, borderWidth: 2, borderColor: msg.isProfit ? (isDark() ? "rgba(34,197,94,0.4)" : "#86EFAC") : isDark() ? "rgba(239,68,68,0.4)" : "#FCA5A5", backgroundColor: msg.isProfit ? (isDark() ? "rgba(34,197,94,0.2)" : "#DCFCE7") : isDark() ? "rgba(239,68,68,0.2)" : "#FEE2E2" }}>
              {msg.isProfit ? <CheckCircle2 size={48} color={col} /> : <XCircle size={48} color={col} />}
            </View>
          </View>
          <Text style={{ color: c.text, fontSize: 16, fontWeight: "600", textAlign: "center", marginBottom: 16, lineHeight: 24 }}>{msg.text}</Text>
          <Text style={{ color: col, fontSize: 36, fontWeight: "800", textAlign: "center", marginBottom: 32 }}>
            {msg.amount < 0 ? "-" : ""}${fmt(msg.amount)}
          </Text>
          <Pressable accessibilityRole="button" onPress={onClose} style={({ pressed }) => ({ backgroundColor: msg.isProfit ? (pressed ? "#15803D" : "#16A34A") : pressed ? "#B91C1C" : "#DC2626", borderRadius: 12, paddingVertical: 13, alignItems: "center" })}>
            <Text style={{ color: "#fff", fontWeight: "800" }}>View Trade & Exit</Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}

/** Bottom "Trade Execution" panel. */
export function ExecutionPanel({ trades, sessionProfit, active, onStop, onClose }: { trades: SessionTrade[]; sessionProfit: number; active: boolean; onStop: () => void; onClose: () => void }) {
  const done = trades.filter((t) => t.status === "completed");
  const wins = done.filter((t) => t.isWin).length;
  const row = (l: string, v: ReactNode) => (
    <View style={{ flexDirection: "row", justifyContent: "space-between", marginTop: 2 }}>
      <Text style={{ color: mutedColor(), fontSize: 12 }}>{l}</Text>
      {typeof v === "string" ? <Text style={{ color: c.text, fontSize: 12 }}>{v}</Text> : v}
    </View>
  );
  return (
    <View style={[solid(), { position: "absolute", left: 0, right: 0, bottom: 0, borderTopLeftRadius: 24, borderTopRightRadius: 24, shadowColor: "#000", shadowOpacity: 0.35, shadowRadius: 24, elevation: 16, maxHeight: "72%" }]}>
      <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingHorizontal: 16, paddingVertical: 14, borderBottomWidth: 1, borderColor: isDark() ? "#27272A" : "#E2E8F0" }}>
        <Text style={{ color: c.text, fontSize: 18, fontWeight: "800" }}>Trade Execution</Text>
        <Pressable accessibilityLabel="Close trade execution" onPress={onClose} hitSlop={10}>
          <X size={20} color={mutedColor()} />
        </Pressable>
      </View>
      <ScrollView style={{ maxHeight: 300 }} contentContainerStyle={{ padding: 16, gap: 12 }}>
        {trades.length === 0 && <Text style={{ color: mutedColor(), fontSize: 12 }}>Waiting...</Text>}
        {[...trades].reverse().map((t) => (
          <View key={t.id} style={{ padding: 14, borderRadius: 12, backgroundColor: isDark() ? "#27272A" : "#F8FAFC", borderWidth: 1, borderColor: isDark() ? "#3F3F46" : "#E2E8F0" }}>
            <View style={{ flexDirection: "row", justifyContent: "space-between", marginBottom: 6, gap: 8 }}>
              <Text style={{ color: c.text, fontSize: 13, fontWeight: "700", flexShrink: 1 }}>
                {t.market} ({t.direction.toUpperCase()}){t.martingaleLevel > 0 ? ` (Martingale Level ${t.martingaleLevel})` : ""}
              </Text>
              <Text style={{ color: mutedColor(), fontSize: 11 }}>Trade ID: {t.id.slice(-6)}</Text>
            </View>
            {row("Amount:", `$${t.amount.toFixed(2)}`)}
            {t.entrySpot !== undefined && row("Entry Spot:", String(t.entrySpot))}
            {t.exitSpot !== undefined && row("Exit Spot:", String(t.exitSpot))}
            {t.status === "executing" && t.timeLeft !== undefined && row("Time Left:", `${t.timeLeft}s`)}
            {t.status === "completed" && row("P/L:", <Text style={{ color: t.isWin ? green() : red(), fontSize: 12, fontWeight: "800" }}>{t.isWin ? "WIN" : "LOSS"} • {(t.profit ?? 0) < 0 ? "-" : "+"}${fmt(t.profit ?? 0)}</Text>)}
            {t.status === "pending" && <Text style={{ color: mutedColor(), fontSize: 12 }}>Waiting...</Text>}
          </View>
        ))}
      </ScrollView>
      <View style={{ borderTopWidth: 1, borderColor: isDark() ? "#27272A" : "#E2E8F0", padding: 16, gap: 14, backgroundColor: isDark() ? "rgba(39,39,42,0.5)" : "#F8FAFC" }}>
        <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
          <Text style={{ color: mutedColor(), fontSize: 12, flex: 1 }}>Trades execute in less than 5 seconds</Text>
          <Text style={{ fontSize: 14, fontWeight: "800" }}>
            <Text style={{ color: mutedColor() }}>Profit/Loss: </Text>
            <Text style={{ color: sessionProfit >= 0 ? green() : red() }}>
              {sessionProfit < 0 ? "-" : ""}${fmt(sessionProfit)}
            </Text>
          </Text>
        </View>
        <View style={{ flexDirection: "row" }}>
          {(
            [
              ["Contracts", done.length, c.text],
              ["Won", wins, green()],
              ["Lost", done.length - wins, red()],
            ] as const
          ).map(([l, v, col]) => (
            <View key={l} style={{ flex: 1 }}>
              <Text style={{ color: mutedColor(), fontSize: 12 }}>{l}</Text>
              <Text style={{ color: col, fontSize: 14, fontWeight: "800" }}>{v}</Text>
            </View>
          ))}
        </View>
        <Pressable accessibilityRole="button" disabled={!active} onPress={onStop} style={({ pressed }) => ({ backgroundColor: pressed ? "#B91C1C" : "#DC2626", opacity: active ? 1 : 0.5, borderRadius: 12, paddingVertical: 13, alignItems: "center" })}>
          <Text style={{ color: "#fff", fontWeight: "800" }}>Stop Trading</Text>
        </Pressable>
      </View>
    </View>
  );
}

/** Floating badge with the number of running trades (TradeExecutionBadge). */
export function ExecutionBadge({ count, onPress }: { count: number; onPress: () => void }) {
  if (count <= 0) return null;
  return (
    <Pressable accessibilityLabel="Show trade execution" onPress={onPress} style={{ position: "absolute", right: 16, bottom: 24, borderRadius: 999, overflow: "hidden", elevation: 8 }}>
      <LinearGradient colors={["#2563EB", "#4F46E5"]} style={{ flexDirection: "row", alignItems: "center", gap: 8, paddingHorizontal: 16, paddingVertical: 12 }}>
        <Activity size={16} color="#fff" />
        <Text style={{ color: "#fff", fontWeight: "800" }}>{count} executing</Text>
      </LinearGradient>
    </Pressable>
  );
}

/** Recent Trades list rows (glass rows with drop-on-top, like trade-history.tsx). */
export function RecentTrades({ trades }: { trades: SessionTrade[] }) {
  const done = trades.filter((t) => t.status === "completed").reverse();
  return (
    <View style={[solid(), { borderRadius: 12, padding: 14 }]}>
      <Text style={{ color: c.text, fontSize: 14, fontWeight: "700", letterSpacing: 1.2, marginBottom: 12 }}>RECENT TRADES</Text>
      <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "baseline", marginBottom: 10 }}>
        <Text style={{ color: c.text, fontSize: 16, fontWeight: "600" }}>Trade History</Text>
        <Text style={{ color: mutedColor(), fontSize: 12 }}>{done.length}</Text>
      </View>
      {done.length === 0 ? (
        <Text style={{ color: mutedColor(), fontSize: 14, textAlign: "center", paddingVertical: 28 }}>No trades yet</Text>
      ) : (
        <View style={{ gap: 8 }}>
          {done.slice(0, 20).map((t) => {
            const win = !!t.isWin;
            const up = t.direction === "rise" || t.direction === "buy";
            return (
              <View key={t.id} style={{ flexDirection: "row", alignItems: "center", gap: 10, borderRadius: 16, overflow: "hidden", borderWidth: 1, borderColor: isDark() ? "rgba(255,255,255,0.1)" : "rgba(255,255,255,0.7)", backgroundColor: isDark() ? "rgba(255,255,255,0.05)" : "rgba(255,255,255,0.4)", padding: 10 }}>
                <DropShine radius={16} />
                <View style={{ width: 40, height: 40, borderRadius: 14, alignItems: "center", justifyContent: "center", borderWidth: 1, borderColor: win ? "rgba(16,185,129,0.3)" : "rgba(239,68,68,0.3)", backgroundColor: win ? "rgba(16,185,129,0.12)" : "rgba(239,68,68,0.12)" }}>
                  {up ? <ArrowUpRight size={18} color={win ? green() : red()} /> : <ArrowDownRight size={18} color={win ? green() : red()} />}
                </View>
                <View style={{ flex: 1, minWidth: 0 }}>
                  <Text style={{ color: c.text, fontSize: 14, fontWeight: "500" }} numberOfLines={1}>
                    {t.market}
                  </Text>
                  <Text style={{ color: mutedColor(), fontSize: 11 }} numberOfLines={1}>
                    {t.direction.toUpperCase()} · ${t.amount.toFixed(2)} · {new Date(t.at).toLocaleTimeString()}
                  </Text>
                </View>
                <View style={{ alignItems: "flex-end" }}>
                  <Text style={{ color: win ? green() : red(), fontSize: 13, fontWeight: "700" }}>
                    {win ? "+" : "-"}${fmt(t.profit ?? 0)}
                  </Text>
                  <Text style={{ color: mutedColor(), fontSize: 10 }}>{win ? "WIN" : "LOSS"}</Text>
                </View>
              </View>
            );
          })}
        </View>
      )}
    </View>
  );
}
