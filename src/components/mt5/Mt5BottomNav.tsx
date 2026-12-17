import { Pressable, Text, View } from "react-native";
import { router, usePathname } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { ArrowUpDown, Bot, CandlestickChart, History, LineChart } from "lucide-react-native";

const ITEMS = [
  { href: "/mt5", label: "Quotes", Icon: ArrowUpDown },
  { href: "/mt5/chart", label: "Chart", Icon: CandlestickChart },
  { href: "/mt5/trade", label: "Trade", Icon: LineChart },
  { href: "/mt5/history", label: "History", Icon: History },
  { href: "/mt5/bots", label: "Bots", Icon: Bot },
];

/** Floating pill navigation from the web MT5 section. */
export function Mt5BottomNav() {
  const path = usePathname();
  const insets = useSafeAreaInsets();
  return (
    <View pointerEvents="box-none" style={{ position: "absolute", left: 0, right: 0, bottom: insets.bottom + 12, alignItems: "center" }}>
      <View style={{ flexDirection: "row", gap: 2, borderRadius: 999, borderWidth: 1, borderColor: "rgba(255,255,255,0.10)", backgroundColor: "rgba(26,31,44,0.95)", paddingHorizontal: 10, paddingVertical: 6 }}>
        {ITEMS.map(({ href, label, Icon }) => {
          const active = path === href;
          const col = active ? "#38BDF8" : "rgba(255,255,255,0.6)";
          return (
            <Pressable key={href} onPress={() => router.replace(href as never)} style={{ alignItems: "center", paddingHorizontal: 10, paddingVertical: 4 }}>
              <Icon size={20} color={col} />
              <Text style={{ color: col, fontSize: 10, marginTop: 2 }}>{label}</Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}
