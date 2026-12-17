import { tok } from "@/components/trading/tokens";
import { useEffect, useState } from "react";
import { Modal, Pressable, Text, View, ActivityIndicator, ScrollView } from "react-native";
import { api } from "@/lib/api";
import { c } from "@/theme";
import { isSyntheticMarket } from "@/engine/markets";

type BackendMarket = { id: number; name: string; display_name?: string; market_type?: unknown };

/** Deriv-style display: volatility-10-1s -> Volatility 10 (1s) Index */
function derivName(raw: string): string {
  const s = (raw || "").trim();
  if (!s) return "Market";
  if (/index/i.test(s) && /[A-Z]/.test(s)) return s;
  const oneS = /-1s$/i.test(s) || /\(1s\)/i.test(s);
  const core = s.replace(/-1s$/i, "").replace(/\(1s\)/i, "");
  const parts = core.split(/[-_]/).filter(Boolean);
  const titled = parts.map((p) => p.charAt(0).toUpperCase() + p.slice(1).toLowerCase()).join(" ");
  return `${titled}${oneS ? " (1s)" : ""} Index`;
}

export function MarketSelect({ value, onChange, compact }: { value: string; onChange: (id: string) => void; compact?: boolean }) {
  const [open, setOpen] = useState(false);
  const [markets, setMarkets] = useState<BackendMarket[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    (async () => {
      setLoading(true);
      try {
        const data = await api.get<BackendMarket[] | { results?: BackendMarket[]; next?: string }>("/api/trading/markets/?page_size=100");
        let list = Array.isArray(data) ? data : data?.results ?? [];
        // Follow pagination if the API pages results
        let next = !Array.isArray(data) ? (data as any)?.next : null;
        while (next) {
          try {
            const more = await api.get<any>(next);
            const chunk = Array.isArray(more) ? more : more?.results ?? [];
            list = list.concat(chunk);
            next = more?.next;
          } catch { break; }
        }
        // Digit Trading shows synthetic indices only
        list = list.filter(isSyntheticMarket);
        setMarkets(list);
        // If current value is not a backend id, select the first one
        if (list.length && !list.some((m) => String(m.id) === value)) {
          onChange(String(list[0].id));
        }
      } catch {
        setMarkets([]);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const selected = markets.find((m) => String(m.id) === value);
  const label = selected ? derivName(selected.display_name || selected.name) : "Select market";

  return (
    <>
      <Pressable
        onPress={() => setOpen(true)}
        style={{ flexDirection: "row", alignItems: "center", gap: 8, backgroundColor: tok().card, borderWidth: 1, borderColor: tok().border, borderRadius: 16, paddingHorizontal: 12, paddingVertical: compact ? 6 : 10, alignSelf: "flex-start" }}
      >
        <Text style={{ fontSize: 16 }}>📈</Text>
        <Text style={{ color: c.text, fontWeight: "500", fontSize: 13 }} numberOfLines={1}>{label}</Text>
        <Text style={{ color: tok().mutedFg, fontSize: 10 }}>▼</Text>
      </Pressable>
      <Modal visible={open} transparent animationType="fade" onRequestClose={() => setOpen(false)}>
        <Pressable onPress={() => setOpen(false)} style={{ flex: 1, backgroundColor: "rgba(0,0,0,0.6)", justifyContent: "center", padding: 24 }}>
          <View style={{ backgroundColor: tok().card, borderRadius: 20, borderWidth: 1, borderColor: tok().border, overflow: "hidden", maxHeight: 400 }}>
            <Text style={{ color: tok().mutedFg, fontSize: 12, padding: 14, paddingBottom: 6 }}>Select market ({markets.length})</Text>
            {loading && <ActivityIndicator style={{ margin: 16 }} />}
            <ScrollView style={{ maxHeight: 360 }}>
            {markets.map((m) => (
              <Pressable
                key={m.id}
                onPress={() => {
                  onChange(String(m.id));
                  setOpen(false);
                }}
                style={{ paddingHorizontal: 16, paddingVertical: 14, backgroundColor: String(m.id) === value ? "rgba(37,99,235,0.15)" : "transparent", borderTopWidth: 1, borderTopColor: c.border }}
              >
                <Text style={{ color: String(m.id) === value ? c.blueLight : c.text, fontWeight: "600" }}>{derivName(m.display_name || m.name)}</Text>
              </Pressable>
            ))}
            </ScrollView>
            {!loading && markets.length === 0 && (
              <Text style={{ color: tok().mutedFg, padding: 16, textAlign: "center" }}>No markets from backend</Text>
            )}
          </View>
        </Pressable>
      </Modal>
    </>
  );
}
