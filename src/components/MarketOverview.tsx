import { useEffect, useState } from "react";
import { Pressable, Text, View } from "react-native";
import { router } from "expo-router";
import { LineChart } from "@/components/charts";
import { backendTickFeed, type BackendTick } from "@/engine/backendTicks";
import { useActiveAccount } from "@/store/accounts";
import { api } from "@/lib/api";
import { c } from "@/theme";

export function MarketOverview({ marketId }: { marketId: string }) {
  const account = useActiveAccount();
  const accountLabel = account?.account_type === "demo" ? "Demo" : (account?.account_type || "Live");
  const [name, setName] = useState(marketId);
  const [ticks, setTicks] = useState<BackendTick[]>([]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const data = await api.get<any>("/api/trading/markets/?page_size=100");
        const list = Array.isArray(data) ? data : data?.results ?? [];
        // Prefer a volatility market (same universe as digits trading)
        const vol = list.find((x: any) => /volatility/i.test(x.name || x.display_name || ""));
        const exact = list.find((x: any) => String(x.id) === String(marketId) || x.name === marketId);
        const chosen = exact || vol || list[0];
        if (chosen && !cancelled) {
          setName(chosen.name || chosen.display_name || marketId);
        }
      } catch {}
    })();
    return () => { cancelled = true; };
  }, [marketId]);

  useEffect(() => {
    if (!name) return;
    backendTickFeed.start();
    backendTickFeed.setMarket(name);
    // Immediate history (seeded or live) so the chart never stays on "Waiting for ticks"
    setTicks(backendTickFeed.getHistory());
    const unsub = backendTickFeed.subscribe(() => setTicks(backendTickFeed.getHistory()));
    return () => unsub();
  }, [name]);

  const last = ticks[ticks.length - 1];
  const first = ticks[0];
  const price = last && Number.isFinite(last.price) ? last.price : null;
  const chg = price && first && first.price ? ((price - first.price) / first.price) * 100 : 0;
  const series = ticks.map((t) => Number(t.price)).filter(Number.isFinite);

  return (
    <Pressable onPress={() => router.navigate("/digits-trading")} style={{ borderRadius: 16, borderWidth: 1, borderColor: c.border, backgroundColor: c.bg, padding: 14 }}>
      <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
        <View style={{ flex: 1, paddingRight: 8 }}>
          <Text style={{ color: c.text, fontWeight: "700", fontSize: 15 }} numberOfLines={1}>{name}</Text>
          <Text style={{ color: c.muted, fontSize: 11 }}>{accountLabel} · tap to trade</Text>
        </View>
        <View style={{ alignItems: "flex-end" }}>
          <Text style={{ color: c.text, fontWeight: "800", fontSize: 18 }}>{price != null ? price.toFixed(2) : "—"}</Text>
          <Text style={{ color: chg >= 0 ? c.emeraldLight : c.roseLight, fontSize: 12, fontWeight: "600" }}>
            {chg >= 0 ? "+" : ""}{Number.isFinite(chg) ? chg.toFixed(3) : "0.000"}%
          </Text>
        </View>
      </View>
      {series.length > 1 ? <LineChart data={series} height={170} /> : <Text style={{ color: c.muted, textAlign: "center", marginTop: 40 }}>Loading chart…</Text>}
    </Pressable>
  );
}
