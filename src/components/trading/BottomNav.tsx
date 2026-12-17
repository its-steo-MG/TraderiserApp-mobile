import { tok } from "@/components/trading/tokens";
import { Pressable, Text, View } from "react-native";
import { BarChart3, Clock } from "lucide-react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { c } from "@/theme";

export function BottomNav({ tab, onChange, openCount }: { tab: "trade" | "positions"; onChange: (t: "trade" | "positions") => void; openCount: number }) {
  const insets = useSafeAreaInsets();
  const items = [
    { key: "trade" as const, label: "Trade", Icon: BarChart3 },
    { key: "positions" as const, label: "Positions", Icon: Clock },
  ];
  return (
    <View style={{ flexDirection: "row", borderTopWidth: 1, borderTopColor: c.border, backgroundColor: tok().card, paddingBottom: insets.bottom }}>
      {items.map(({ key, label, Icon }) => {
        const active = tab === key;
        return (
          <Pressable key={key} onPress={() => onChange(key)} style={{ flex: 1, alignItems: "center", paddingVertical: 10, gap: 4 }}>
            <View>
              <Icon size={20} color={active ? c.blueLight : tok().mutedFg} />
              {key === "positions" && openCount > 0 && (
                <View style={{ position: "absolute", top: -6, right: -10, minWidth: 18, height: 18, borderRadius: 9, backgroundColor: c.emerald, alignItems: "center", justifyContent: "center", paddingHorizontal: 3 }}>
                  <Text style={{ color: "#fff", fontSize: 10, fontWeight: "800" }}>{openCount > 99 ? "99+" : openCount}</Text>
                </View>
              )}
            </View>
            <Text style={{ color: active ? c.blueLight : tok().mutedFg, fontSize: 12 }}>{label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}
