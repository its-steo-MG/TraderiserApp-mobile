import { tok } from "@/components/trading/tokens";
import { useMemo, useState } from "react";
import { Pressable, Text, View } from "react-native";
import { router } from "expo-router";
import { Loader2 } from "lucide-react-native";
import { useTrades, type Trade } from "@/store/trades";
import { contractLabel } from "@/engine/contracts";
import { confirm } from "@/lib/confirm";
import { c, money, signed } from "@/theme";

type Tab = "open" | "closed" | "statement";
const label = (t: Trade) => `${contractLabel(t.type)}${t.barrier !== undefined ? ` ${t.barrier}` : ""}`;

export function PositionsPanel() {
  const trades = useTrades((s) => s.trades);
  const clear = () => useTrades.setState((s) => ({ trades: s.trades.filter((x) => x.status === "open") }));
  const [tab, setTab] = useState<Tab>("open");
  const open = useMemo(() => trades.filter((t) => t.status === "open"), [trades]);
  const closed = useMemo(() => trades.filter((t) => t.status !== "open"), [trades]);

  return (
    <View style={{ gap: 12 }}>
      <View style={{ flexDirection: "row", backgroundColor: tok().muted, borderRadius: 14, padding: 4, borderWidth: 1, borderColor: tok().border }}>
        {(["open", "closed", "statement"] as Tab[]).map((k) => (
          <Pressable key={k} onPress={() => setTab(k)} style={{ flex: 1, paddingVertical: 10, borderRadius: 10, alignItems: "center", backgroundColor: tab === k ? c.blue : "transparent" }}>
            <Text style={{ color: tab === k ? "#fff" : tok().mutedFg, fontWeight: "600", textTransform: "capitalize" }}>
              {k}
              {k === "open" && open.length ? ` (${open.length})` : ""}
            </Text>
          </Pressable>
        ))}
      </View>

      {tab === "open" &&
        (open.length === 0 ? (
          <Empty text="No open positions" />
        ) : (
          open.map((t) => (
            <Card key={t.id} t={t}>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
                <Loader2 size={12} color={c.amber} />
                <Text style={{ color: c.amber, fontSize: 12 }}>
                  {t.path?.length
                    ? `${Math.max(0, t.path.length - 1)}/${t.durationTicks ?? 1} ticks`
                    : "Waiting for settlement…"}
                </Text>
              </View>
            </Card>
          ))
        ))}

      {tab === "closed" && (
        <>
          {closed.length === 0 ? (
            <Empty text="No closed positions yet" />
          ) : (
            closed.slice(0, 100).map((t) => (
              <Card key={t.id} t={t}>
                <Text style={{ color: t.status === "void" ? tok().mutedFg : t.profit >= 0 ? c.emeraldLight : c.roseLight, fontWeight: "700" }}>
                  {t.status === "void" ? "Refunded" : signed(t.profit)}
                </Text>
              </Card>
            ))
          )}
          {closed.length > 0 && (
            <Pressable onPress={() => confirm("Clear history?", "Remove all closed demo positions?", clear)} style={{ alignSelf: "center", padding: 10 }}>
              <Text style={{ color: c.roseLight }}>Clear history</Text>
            </Pressable>
          )}
        </>
      )}

      {tab === "statement" && <Statement trades={closed} />}
    </View>
  );
}

function Card({ t, children }: { t: Trade; children: React.ReactNode }) {
  return (
    <Pressable
      onPress={() => router.push({ pathname: "/trade/[id]", params: { id: t.id } })}
      style={{ flexDirection: "row", alignItems: "center", backgroundColor: tok().card, borderWidth: 1, borderColor: c.border, borderRadius: 16, padding: 14 }}
    >
      <View style={{ flex: 1 }}>
        <Text style={{ color: c.text, fontWeight: "600" }}>
          {label(t)} · {(t as any).marketName || t.market || t.symbol || "Market"}
        </Text>
        <Text style={{ color: tok().mutedFg, fontSize: 12, marginTop: 2 }}>
          {t.openedAt ? new Date(t.openedAt).toLocaleTimeString() : "—"} · {t.origin === "robot" ? "Robot" : "Manual"} · stake {money(t.stake)}
          {t.exitDigit !== undefined ? ` · digit ${t.exitDigit}` : ""}
        </Text>
      </View>
      {children}
    </Pressable>
  );
}

function Statement({ trades }: { trades: Trade[] }) {
  // PWA-style statement: chronological buy (debit) + sell/settle (credit) rows with running balance
  const settled = [...trades]
    .filter((t) => t.status === "won" || t.status === "lost" || t.status === "void")
    .sort((a, b) => (a.openedAt || 0) - (b.openedAt || 0));

  type Row = {
    id: string;
    at: number;
    action: "buy" | "sell";
    refId: string;
    description: string;
    credit: number;
    debit: number;
    balance: number;
  };

  const rows: Row[] = [];
  let bal = 0;
  for (const t of settled) {
    const stake = Number(t.stake || 0);
    const profit = Number(t.profit || 0);
    const payout = t.status === "won" ? stake + profit : t.status === "void" ? stake : 0;
    const mkt = (t as any).marketName || t.market || t.symbol || "Market";
    const desc = `${label(t)} · ${mkt}${t.exitDigit !== undefined && t.exitDigit !== null ? ` · digit ${t.exitDigit}` : ""}`;
    const ref = String(t.id).slice(0, 10);

    bal -= stake;
    rows.push({
      id: `${t.id}-buy`,
      at: t.openedAt || Date.now(),
      action: "buy",
      refId: ref,
      description: desc,
      credit: 0,
      debit: stake,
      balance: bal,
    });
    bal += payout;
    rows.push({
      id: `${t.id}-sell`,
      at: t.closedAt || t.openedAt || Date.now(),
      action: "sell",
      refId: ref,
      description: t.status === "won" ? `Won · ${desc}` : t.status === "void" ? `Refund · ${desc}` : `Lost · ${desc}`,
      credit: payout,
      debit: 0,
      balance: bal,
    });
  }

  const display = rows.slice().reverse().slice(0, 80);
  const totalStake = settled.reduce((a, t) => a + Number(t.stake || 0), 0);
  const net = settled.reduce((a, t) => a + Number(t.profit || 0), 0);

  if (display.length === 0) {
    return (
      <View style={{ backgroundColor: tok().card, borderWidth: 1, borderColor: c.border, borderRadius: 16, paddingVertical: 40, alignItems: "center" }}>
        <Text style={{ color: tok().mutedFg, fontSize: 13 }}>No transactions yet</Text>
        <Text style={{ color: c.faint, fontSize: 11, marginTop: 4 }}>Every buy and sell will appear here</Text>
      </View>
    );
  }

  return (
    <View style={{ gap: 8 }}>
      <View style={{ backgroundColor: tok().card, borderWidth: 1, borderColor: c.border, borderRadius: 16, overflow: "hidden" }}>
        {display.map((e) => {
          const d = new Date(e.at);
          const date = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
          const time = d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" });
          return (
            <View key={e.id} style={{ paddingHorizontal: 12, paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: c.border, gap: 4 }}>
              <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
                <View style={{ flexDirection: "row", alignItems: "center", gap: 8, flex: 1 }}>
                  <View
                    style={{
                      paddingHorizontal: 6,
                      paddingVertical: 2,
                      borderRadius: 6,
                      borderWidth: 1,
                      borderColor: e.action === "buy" ? "rgba(244,63,94,0.35)" : "rgba(16,185,129,0.35)",
                      backgroundColor: e.action === "buy" ? "rgba(244,63,94,0.12)" : "rgba(16,185,129,0.12)",
                    }}
                  >
                    <Text style={{ fontSize: 10, fontWeight: "700", color: e.action === "buy" ? c.roseLight : c.emeraldLight }}>
                      {e.action === "buy" ? "Buy" : "Sell"}
                    </Text>
                  </View>
                  <Text style={{ color: c.text, fontSize: 11, fontVariant: ["tabular-nums"] }}>{e.refId}</Text>
                </View>
                <View style={{ alignItems: "flex-end" }}>
                  {e.credit > 0 && (
                    <Text style={{ color: c.emeraldLight, fontWeight: "700", fontSize: 13 }}>+${e.credit.toFixed(2)}</Text>
                  )}
                  {e.debit > 0 && (
                    <Text style={{ color: c.roseLight, fontWeight: "700", fontSize: 13 }}>-${e.debit.toFixed(2)}</Text>
                  )}
                  <Text style={{ color: tok().mutedFg, fontSize: 10 }}>Bal ${e.balance.toFixed(2)}</Text>
                </View>
              </View>
              <Text style={{ color: c.text, fontSize: 12 }} numberOfLines={1}>
                {e.description}
              </Text>
              <Text style={{ color: tok().mutedFg, fontSize: 10, fontVariant: ["tabular-nums"] }}>
                {date} {time}
              </Text>
            </View>
          );
        })}
      </View>
      <View style={{ flexDirection: "row", justifyContent: "space-between", paddingHorizontal: 4 }}>
        <Text style={{ color: tok().mutedFg }}>Total stake {money(totalStake)}</Text>
        <Text style={{ color: net >= 0 ? c.emeraldLight : c.roseLight, fontWeight: "700" }}>Net {signed(net)}</Text>
      </View>
    </View>
  );
}

function Empty({ text }: { text: string }) {
  return <Text style={{ color: tok().mutedFg, textAlign: "center", paddingVertical: 40 }}>{text}</Text>;
}
