import { tok } from "@/components/trading/tokens";
import { sfx } from "@/lib/sound";
import { DropShine } from "@/components/ui";
import { Pressable, Text, View } from "react-native";
import { ArrowUpDown, Grid3x3, Target, TrendingUp, type LucideIcon } from "lucide-react-native";
import { c } from "@/theme";

export type TradeMode = "matches" | "evenodd" | "overunder" | "risefall";

const TABS: { key: TradeMode; label: string; Icon: LucideIcon }[] = [
  { key: "matches", label: "Match/Diff", Icon: Target },
  { key: "evenodd", label: "Even/Odd", Icon: Grid3x3 },
  { key: "overunder", label: "Over/Under", Icon: ArrowUpDown },
  { key: "risefall", label: "Rise/Fall", Icon: TrendingUp },
];

export function ModeTabs({ mode, onChange }: { mode: TradeMode; onChange: (m: TradeMode) => void }) {
  const idx = TABS.findIndex((t) => t.key === mode);
  return (
    <View style={{ paddingVertical: 12 }}>
      <View style={{ flexDirection: "row", backgroundColor: tok().muted, borderRadius: 16, padding: 6, borderWidth: 1, borderColor: tok().border }}>
        {TABS.map(({ key, label, Icon }) => {
          const active = key === mode;
          return (
            <Pressable
              key={key}
              onPress={() => {
                sfx.click();
                onChange(key);
              }}
              style={[{ flex: 1, alignItems: "center", justifyContent: "center", gap: 4, paddingVertical: 10, borderRadius: 12 }, active && { backgroundColor: tok().card, borderWidth: 1, borderColor: tok().border, overflow: "hidden" }]}
            >
              {active && <DropShine radius={12} />}
              <Icon size={18} color={active ? c.blueLight : tok().mutedFg} />
              <Text numberOfLines={1} style={{ color: active ? c.text : tok().mutedFg, fontSize: 11, fontWeight: "500" }}>
                {label}
              </Text>
            </Pressable>
          );
        })}
      </View>
      <View style={{ height: 2, marginTop: 10, marginHorizontal: 8 }}>
        <View style={{ position: "absolute", height: 2, borderRadius: 2, backgroundColor: c.blue500, left: `${idx * 25}%`, width: "25%" }} />
      </View>
    </View>
  );
}
