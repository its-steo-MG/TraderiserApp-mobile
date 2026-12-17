import { useMemo } from "react";
import { ScrollView, Text, View } from "react-native";
import { useLocalSearchParams } from "expo-router";
import { Backdrop, DemoBanner } from "@/components/ui";
import { LineChart } from "@/components/charts";
import { useTrades } from "@/store/trades";
import { contractLabel, winProbability } from "@/engine/contracts";
import { marketById } from "@/engine/markets";
import { backendTickFeed } from "@/engine/backendTicks";
import { c, money, signed } from "@/theme";

function Line({ k, v, color }: { k: string; v: string; color?: string }) {
  return (
    <View style={{ flexDirection: "row", justifyContent: "space-between", paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: c.border }}>
      <Text style={{ color: c.faint }}>{k}</Text>
      <Text style={{ color: color ?? c.text, fontWeight: "500" }}>{v}</Text>
    </View>
  );
}

/** Build a chart series from trade path, entry/exit spots, or recent backend ticks. */
function buildSeries(t: {
  path?: number[];
  entryQuote?: number;
  exitQuote?: number;
  market?: string;
  symbol?: string;
}): number[] {
  const path = (t.path || []).filter((n) => Number.isFinite(n) && n > 0);
  if (path.length > 1) return path;

  const entry = Number(t.entryQuote);
  const exit = Number(t.exitQuote);
  if (Number.isFinite(entry) && entry > 0 && Number.isFinite(exit) && exit > 0) {
    // interpolate a short path so the chart always has shape
    const steps = 8;
    const series: number[] = [];
    for (let i = 0; i <= steps; i++) {
      series.push(entry + ((exit - entry) * i) / steps);
    }
    return series;
  }

  // Fall back to recent live ticks for this market so we never show "Waiting for ticks"
  const name = t.market || t.symbol || "";
  if (name) {
    const hist = backendTickFeed.getMarketHistory(name);
    if (hist.length > 1) return hist.slice(-40).map((x) => x.price);
  }
  const live = backendTickFeed.getHistory();
  if (live.length > 1) return live.slice(-40).map((x) => x.price);

  if (Number.isFinite(entry) && entry > 0) return [entry, entry];
  if (Number.isFinite(exit) && exit > 0) return [exit, exit];
  return [];
}

export default function TradeDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const t = useTrades((s) => s.trades.find((x) => String(x.id) === String(id)));
  const series = useMemo(() => (t ? buildSeries(t) : []), [t]);

  if (!t) {
    return (
      <Backdrop>
        <Text style={{ color: c.muted, padding: 16 }}>Contract not found.</Text>
      </Backdrop>
    );
  }
  const m = marketById(t.symbol || t.market || "");
  const marketLabel = (t as any).marketName || m?.name || t.market || t.symbol || "Market";
  const col = t.status === "won" ? c.emeraldLight : t.status === "lost" ? c.roseLight : c.muted;
  const decimals = m?.decimals ?? 2;

  return (
    <Backdrop>
      <DemoBanner />
      <ScrollView contentContainerStyle={{ padding: 16, gap: 16 }}>
        <View style={{ borderRadius: 24, borderWidth: 1, borderColor: c.border, backgroundColor: c.bg, padding: 16 }}>
          <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
            <Text style={{ color: c.text, fontWeight: "700", fontSize: 16 }}>
              {contractLabel(t.type as any)}
              {t.barrier !== undefined ? ` ${t.barrier}` : ""} · {marketLabel}
            </Text>
            <Text style={{ color: col, fontWeight: "800" }}>{String(t.status).toUpperCase()}</Text>
          </View>
          <LineChart data={series} marker={t.entryQuote} height={160} />
          <Text style={{ color: c.faint, fontSize: 11 }}>
            {t.path && t.path.length > 1
              ? "Dashed line: entry price"
              : t.entryQuote && t.exitQuote
                ? "Path reconstructed from entry → exit (backend settled)"
                : "Live market ticks (contract path not stored by backend)"}
          </Text>
        </View>
        <View style={{ borderRadius: 24, borderWidth: 1, borderColor: c.border, backgroundColor: c.bg, padding: 16 }}>
          <Line k="Origin" v={t.origin === "robot" ? "Robot" : "Manual"} />
          <Line k="Stake" v={money(t.stake)} />
          {t.payoutMultiplier != null && (
            <Line k="Payout multiplier" v={`×${Number(t.payoutMultiplier).toFixed(4)}`} />
          )}
          <Line k="Theoretical win chance" v={`${Math.round(winProbability(t.type as any, t.barrier) * 100)}%`} />
          <Line k="Duration" v={`${t.durationTicks ?? 1} ticks`} />
          <Line k="Entry" v={t.entryQuote !== undefined && t.entryQuote !== null ? Number(t.entryQuote).toFixed(decimals) : "—"} />
          <Line k="Exit" v={t.exitQuote !== undefined && t.exitQuote !== null ? Number(t.exitQuote).toFixed(decimals) : "—"} />
          <Line k="Exit digit" v={t.exitDigit !== undefined && t.exitDigit !== null ? String(t.exitDigit) : "—"} />
          <Line k="Payout" v={money(t.payout ?? 0)} />
          <Line k="Profit" v={signed(t.profit)} color={col} />
          <Line k="Opened" v={t.openedAt ? new Date(t.openedAt).toLocaleString() : "—"} />
          {t.closedAt ? <Line k="Closed" v={new Date(t.closedAt).toLocaleString()} /> : null}
        </View>
      </ScrollView>
    </Backdrop>
  );
}
