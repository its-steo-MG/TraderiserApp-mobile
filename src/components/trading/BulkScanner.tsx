import { useEffect, useState } from "react";
import { Pressable, Text, View } from "react-native";
import { Radar } from "lucide-react-native";
import { GradientButton } from "@/components/ui";
import { CONTRACTS, barrierRange, needsBarrier, type ContractType } from "@/engine/contracts";
import { placeContract } from "@/engine/tradeEngine";
import { api } from "@/lib/api";
import { c, signed } from "@/theme";

type BackendMarket = { id: number; name: string; display_name?: string };
type Row = { marketId: string; name: string; status: "open" | "won" | "lost" | "error"; profit?: number; digit?: number };

export function BulkScanner() {
  const [markets, setMarkets] = useState<BackendMarket[]>([]);
  const [selected, setSelected] = useState<string[]>([]);
  const [type, setType] = useState<ContractType>("even");
  const [barrier, setBarrier] = useState(5);
  const [stake, setStake] = useState(1);
  const [rows, setRows] = useState<Row[]>([]);
  const [busy, setBusy] = useState(false);
  const [lo, hi] = barrierRange(type);

  useEffect(() => {
    (async () => {
      try {
        const data = await api.get<BackendMarket[] | { results?: BackendMarket[] }>("/api/trading/markets/");
        const list = Array.isArray(data) ? data : data?.results ?? [];
        setMarkets(list);
        setSelected(list.map((m) => String(m.id)));
      } catch {
        setMarkets([]);
      }
    })();
  }, []);

  const fire = async () => {
    setBusy(true);
    setRows(selected.map((id) => ({ marketId: id, name: markets.find((m) => String(m.id) === id)?.name || id, status: "open" })));
    await Promise.all(
      selected.map((marketId) =>
        placeContract({ marketId, type, barrier, stake, durationTicks: 1, origin: "robot" })
          .then((t) =>
            setRows((r) =>
              r.map((x) =>
                x.marketId === marketId
                  ? { ...x, status: t.status === "won" ? "won" : "lost", profit: t.profit, digit: t.exitDigit }
                  : x
              )
            )
          )
          .catch(() => setRows((r) => r.map((x) => (x.marketId === marketId ? { ...x, status: "error" } : x))))
      )
    );
    setBusy(false);
  };

  const chip = (active: boolean) => ({
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: active ? c.blue500 : c.border700,
    backgroundColor: active ? "rgba(59,130,246,0.15)" : c.card,
  });
  const net = rows.reduce((a, r) => a + (r.profit ?? 0), 0);

  return (
    <View style={{ gap: 12, paddingTop: 14 }}>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
        <Radar size={18} color={c.emeraldLight} />
        <Text style={{ color: c.text, fontWeight: "800", fontSize: 16 }}>Bulk Robot</Text>
      </View>
      <Text style={{ color: c.muted, fontSize: 12 }}>
        Scans the markets you pick and fires one contract on each at once.
      </Text>
      <Text style={{ color: c.muted }}>Markets ({markets.length} from backend)</Text>
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
        {markets.map((m) => {
          const id = String(m.id);
          const on = selected.includes(id);
          return (
            <Pressable
              key={m.id}
              onPress={() => setSelected((s) => (on ? s.filter((x) => x !== id) : [...s, id]))}
              style={chip(on)}
            >
              <Text style={{ color: on ? c.blueLight : c.text, fontSize: 13 }}>{m.display_name || m.name}</Text>
            </Pressable>
          );
        })}
      </View>
      <Text style={{ color: c.muted }}>Scan Mode</Text>
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
        {CONTRACTS.filter((x) => x.group === "digit").map((x) => (
          <Pressable
            key={x.type}
            onPress={() => {
              setType(x.type);
              const [l, h] = barrierRange(x.type);
              setBarrier((b) => Math.min(h, Math.max(l, b)));
            }}
            style={chip(type === x.type)}
          >
            <Text style={{ color: type === x.type ? c.blueLight : c.text, fontSize: 13 }}>{x.label}</Text>
          </Pressable>
        ))}
      </View>
      {needsBarrier(type) && (
        <>
          <Text style={{ color: c.muted }}>Barrier Digit</Text>
          <View style={{ flexDirection: "row", gap: 4 }}>
            {Array.from({ length: hi - lo + 1 }, (_, i) => lo + i).map((d) => (
              <Pressable key={d} onPress={() => setBarrier(d)} style={[chip(d === barrier), { flex: 1, alignItems: "center", paddingHorizontal: 0 }]}>
                <Text style={{ color: d === barrier ? c.blueLight : c.text }}>{d}</Text>
              </Pressable>
            ))}
          </View>
        </>
      )}
      <Text style={{ color: c.muted }}>Stake per Trade (V$)</Text>
      <View style={{ flexDirection: "row", gap: 6 }}>
        {[0.5, 1, 2, 5, 10].map((v) => (
          <Pressable key={v} onPress={() => setStake(v)} style={[chip(stake === v), { flex: 1, alignItems: "center" }]}>
            <Text style={{ color: stake === v ? c.blueLight : c.text }}>{v}</Text>
          </Pressable>
        ))}
      </View>
      <GradientButton
        title={busy ? "Batch running…" : `Fire batch on ${selected.length} markets`}
        disabled={busy || selected.length === 0}
        colors={["#059669", "#047857"]}
        onPress={fire}
      />
      {rows.length > 0 && (
        <View style={{ backgroundColor: c.card, borderRadius: 16, borderWidth: 1, borderColor: c.border, padding: 12, gap: 6 }}>
          {rows.map((r) => (
            <View key={r.marketId} style={{ flexDirection: "row", justifyContent: "space-between" }}>
              <Text style={{ color: c.text }}>{r.name}</Text>
              <Text style={{ color: r.status === "won" ? c.emeraldLight : r.status === "lost" ? c.roseLight : r.status === "error" ? c.amber : c.muted }}>
                {r.status === "open" ? "running…" : r.status === "error" ? "failed" : `${signed(r.profit ?? 0)} · digit ${r.digit}`}
              </Text>
            </View>
          ))}
          {!busy && (
            <Text style={{ color: net >= 0 ? c.emeraldLight : c.roseLight, fontWeight: "700", textAlign: "right" }}>Batch net {signed(net)}</Text>
          )}
        </View>
      )}
    </View>
  );
}
