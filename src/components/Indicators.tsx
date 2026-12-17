import { Pressable, ScrollView, Text, View } from "react-native";
import { c } from "@/theme";
import { INDICATORS, type IndicatorDef, type IndicatorId } from "@/lib/indicators";
import { tap } from "@/lib/haptics";

export type { IndicatorId } from "@/lib/indicators";

/**
 * "Indicators" tab that sits on the digit-trading Rise/Fall candle chart.
 * Renders the tab button (top-right of the chart) and, when open, the list of
 * available indicators. Checked indicators are drawn on the candles by PriceChart.
 * Place it inside the chart card (position: relative container).
 */
export function IndicatorTab({
  enabled,
  onToggle,
  onClear,
  open,
  onOpenChange,
  maxHeight,
}: {
  enabled: IndicatorId[];
  onToggle: (id: IndicatorId) => void;
  onClear: () => void;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  maxHeight: number;
}) {
  const dark = c.statusBar === "light";
  const panelBg = dark ? "#18181B" : "#FFFFFF";
  const border = dark ? "rgba(255,255,255,0.16)" : "#E3E3E3";
  const fg = dark ? "#FAFAFA" : "#0A0A0A";
  const muted = dark ? "#A1A1AA" : "#64748B";
  const count = enabled.length;

  const Row = ({ d }: { d: IndicatorDef }) => {
    const on = enabled.includes(d.id);
    return (
      <Pressable
        onPress={() => { tap(); onToggle(d.id); }}
        accessibilityRole="checkbox"
        accessibilityState={{ checked: on }}
        accessibilityLabel={`${d.name} ${d.params}`}
        style={({ pressed }) => ({
          flexDirection: "row",
          alignItems: "center",
          gap: 10,
          paddingVertical: 8,
          paddingHorizontal: 12,
          backgroundColor: pressed ? (dark ? "rgba(255,255,255,0.06)" : "#F4F4F5") : "transparent",
        })}
      >
        <View style={{ width: 20, height: 20, borderRadius: 5, borderWidth: 2, borderColor: on ? d.color : border, backgroundColor: on ? d.color : "transparent", alignItems: "center", justifyContent: "center" }}>
          {on && <Text style={{ color: "#fff", fontSize: 12, fontWeight: "800", lineHeight: 14 }}>✓</Text>}
        </View>
        <View style={{ width: 14, height: 3, borderRadius: 2, backgroundColor: d.color }} />
        <View style={{ flex: 1 }}>
          <Text style={{ color: fg, fontSize: 13, fontWeight: "700" }}>
            {d.name} <Text style={{ color: muted, fontWeight: "500", fontSize: 11 }}>({d.params})</Text>
          </Text>
          <Text style={{ color: muted, fontSize: 11, marginTop: 1 }} numberOfLines={1}>{d.description}</Text>
        </View>
      </Pressable>
    );
  };

  return (
    <>
      <View style={{ position: "absolute", top: 10, right: 10, zIndex: 30 }}>
        <Pressable
          onPress={() => { tap(); onOpenChange(!open); }}
          accessibilityRole="button"
          accessibilityLabel="Indicators"
          style={{
            flexDirection: "row",
            alignItems: "center",
            gap: 6,
            paddingHorizontal: 10,
            height: 32,
            borderRadius: 999,
            backgroundColor: open ? "#2563EB" : dark ? "rgba(24,24,27,0.85)" : "rgba(255,255,255,0.92)",
            borderWidth: 1,
            borderColor: open ? "#2563EB" : border,
          }}
        >
          <Text style={{ color: open ? "#fff" : fg, fontSize: 13, fontWeight: "800", fontStyle: "italic" }}>ƒx</Text>
          <Text style={{ color: open ? "#fff" : fg, fontSize: 12, fontWeight: "700" }}>Indicators</Text>
          {count > 0 && (
            <View style={{ minWidth: 18, height: 18, borderRadius: 9, paddingHorizontal: 4, backgroundColor: open ? "#fff" : "#2563EB", alignItems: "center", justifyContent: "center" }}>
              <Text style={{ color: open ? "#2563EB" : "#fff", fontSize: 10, fontWeight: "800" }}>{count}</Text>
            </View>
          )}
        </Pressable>
      </View>

      {open && (
        <>
          {/* tap outside the list to close it */}
          <Pressable onPress={() => onOpenChange(false)} style={{ position: "absolute", left: 0, right: 0, top: 0, bottom: 0, zIndex: 34 }} />
          <View
            style={{
              position: "absolute",
              top: 48,
              right: 10,
              width: 268,
              maxHeight,
              zIndex: 35,
              borderRadius: 16,
              backgroundColor: panelBg,
              borderWidth: 1,
              borderColor: border,
              overflow: "hidden",
              shadowColor: "#000",
              shadowOpacity: 0.3,
              shadowRadius: 16,
              shadowOffset: { width: 0, height: 8 },
              elevation: 12,
            }}
          >
            <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 12, paddingTop: 10, paddingBottom: 6 }}>
              <Text style={{ color: fg, fontWeight: "800", fontSize: 14 }}>Indicators</Text>
              {count > 0 && (
                <Pressable onPress={() => { tap(); onClear(); }} hitSlop={8}>
                  <Text style={{ color: "#3B82F6", fontSize: 12, fontWeight: "700" }}>Clear all</Text>
                </Pressable>
              )}
            </View>
            <ScrollView nestedScrollEnabled style={{ maxHeight: maxHeight - 40 }} contentContainerStyle={{ paddingBottom: 8 }}>
              <Text style={{ color: muted, fontSize: 10, fontWeight: "700", letterSpacing: 0.8, paddingHorizontal: 12, paddingTop: 4 }}>ON THE CANDLES</Text>
              {INDICATORS.filter((d) => d.kind === "overlay").map((d) => <Row key={d.id} d={d} />)}
              <Text style={{ color: muted, fontSize: 10, fontWeight: "700", letterSpacing: 0.8, paddingHorizontal: 12, paddingTop: 8 }}>BELOW THE CHART</Text>
              {INDICATORS.filter((d) => d.kind === "oscillator").map((d) => <Row key={d.id} d={d} />)}
            </ScrollView>
          </View>
        </>
      )}
    </>
  );
}
