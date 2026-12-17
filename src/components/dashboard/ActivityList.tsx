import { DropShine } from "@/components/ui";
import { useMemo } from "react";
import { Pressable, Text, View } from "react-native";
import { router } from "expo-router";
import { ArrowDownLeft, ArrowUpRight, RotateCcw } from "lucide-react-native";
import { useTrades } from "@/store/trades";
import { useWallet } from "@/store/wallet";
import { contractLabel } from "@/engine/contracts";
import { marketById } from "@/engine/markets";
import { c, money } from "@/theme";
import { useFx } from "@/engine/fx";

type Row = { id: string; kind: "topup" | "reset" | "trade" | "transfer_in" | "transfer_out"; title: string; description: string; amount: number; at: number; tradeId?: string };

/** "Recent activity": virtual top-ups, resets and settled demo trades. */
export function ActivityList({ limit = 10, title = "Recent activity", viewAll, filter = "all" }: { limit?: number; title?: string; viewAll?: boolean; filter?: "all" | "trades" | "topups" }) {
  const fxClosed = useFx((f) => f.closed) ?? [];
  const trades = useTrades((s) => s.trades) ?? [];
  const ledger = useWallet((w) => (w as any).ledger) ?? [];
  const rows = useMemo<Row[]>(() => {
    const t: Row[] = trades
      .filter((x: any) => x.status === "won" || x.status === "lost" || x.is_win !== undefined)
      .map((x: any) => ({
        id: String(x.id),
        kind: "trade",
        title: "trade",
        description: [x.symbol || x.market, x.type || x.trade_type].filter(Boolean).join(" · ") || "Trade",
        amount: Number(x.profit ?? x.amount ?? 0),
        at: x.closedAt ?? x.openedAt ?? (x.created_at ? new Date(x.created_at).getTime() : Date.now()),
        tradeId: String(x.id),
      }));
    const l: Row[] = (ledger as any[]).map((e) => ({
      id: String(e.id),
      kind: e.type,
      title: e.type === "topup" ? "top-up" : e.type === "reset" ? "reset" : e.type === "transfer_in" ? "transfer in" : "transfer out",
      description: e.description || "",
      amount: Number(e.amount),
      at: e.at ?? Date.now(),
    }));
    const f: Row[] = (fxClosed as any[]).map((x) => ({
      id: String(x.id),
      kind: "trade",
      title: "trade",
      description: `${x.side?.toUpperCase() || ""} ${x.volume || ""} ${x.symbol || ""}`,
      amount: Number(x.profit ?? 0),
      at: x.closedAt ?? Date.now(),
    }));
    const all = filter === "trades" ? [...t, ...f] : filter === "topups" ? l : [...t, ...f, ...l];
    return all.sort((a, b) => b.at - a.at).slice(0, limit);
  }, [trades, ledger, fxClosed, limit, filter]);

  return (
    <View style={{ borderRadius: 16, borderWidth: 1, borderColor: c.border, backgroundColor: c.bg, padding: 14 }}>
      <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "baseline", marginBottom: 12 }}>
        <Text style={{ color: c.text, fontSize: 16, fontWeight: "600" }}>{title}</Text>
        {viewAll ? (
          <Pressable onPress={() => router.push("/wallet/transactions")} hitSlop={8}>
            <Text style={{ color: "#C084FC", fontWeight: "600", fontSize: 13 }}>View all</Text>
          </Pressable>
        ) : (
          <Text style={{ color: c.muted, fontSize: 12 }}>{rows.length}</Text>
        )}
      </View>
      {rows.length === 0 ? (
        <Text style={{ color: c.muted, textAlign: "center", paddingVertical: 32 }}>No transactions yet</Text>
      ) : (
        <View style={{ gap: 8 }}>
          {rows.map((r) => {
            const out = (r.kind === "trade" && r.amount < 0) || r.kind === "transfer_out";
            const Icon = r.kind === "reset" ? RotateCcw : out ? ArrowUpRight : ArrowDownLeft;
            const tone = out ? { bd: "rgba(244,63,94,0.3)", bg: "rgba(244,63,94,0.2)", fg: "#F87171" } : { bd: "rgba(16,185,129,0.3)", bg: "rgba(16,185,129,0.2)", fg: "#34D399" };
            return (
              <Pressable
                key={r.id}
                disabled={!r.tradeId}
                onPress={() => r.tradeId && router.push({ pathname: "/trade/[id]", params: { id: r.tradeId } })}
                style={{ overflow: "hidden", flexDirection: "row", alignItems: "center", gap: 10, borderRadius: 16, borderWidth: 1, borderColor: c.glassBorder, backgroundColor: c.glass, padding: 10 }}
              >
                <DropShine radius={16} />
                <View style={{ width: 40, height: 40, borderRadius: 14, borderWidth: 1, borderColor: tone.bd, backgroundColor: tone.bg, alignItems: "center", justifyContent: "center" }}>
                  <Icon size={15} color={tone.fg} />
                </View>
                <View style={{ flex: 1, minWidth: 0 }}>
                  <Text numberOfLines={1} style={{ color: c.text, fontWeight: "500", textTransform: "capitalize" }}>
                    {r.title}
                  </Text>
                  <Text numberOfLines={1} style={{ color: c.muted, fontSize: 11 }}>
                    {r.description}
                  </Text>
                </View>
                <View style={{ alignItems: "flex-end" }}>
                  <Text style={{ color: tone.fg, fontWeight: "600", fontSize: 13 }}>
                    {r.kind === "reset" ? "" : out ? "-" : "+"}
                    {money(Math.abs(r.amount))}
                  </Text>
                  <Text style={{ color: c.muted, fontSize: 10 }}>{new Date(r.at).toLocaleDateString("en-US", { month: "short", day: "numeric" })}</Text>
                </View>
              </Pressable>
            );
          })}
        </View>
      )}
    </View>
  );
}
