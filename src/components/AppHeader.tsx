import { Pressable, Text, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Menu } from "lucide-react-native";
import { useUI } from "@/store/ui";
import { DemoBanner } from "./ui";
import { c } from "@/theme";

/** Mobile header: the pink gradient menu toggle from the web sidebar, plus the demo banner. */
export function MenuButton() {
  const set = useUI((u) => u.set);
  return (
    <Pressable onPress={() => set({ sidebarOpen: true })} accessibilityLabel="Open menu">
      <LinearGradient colors={["#EC4899", "#DB2777"]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={{ padding: 8, borderRadius: 8 }}>
        <Menu size={22} color="#fff" />
      </LinearGradient>
    </Pressable>
  );
}

export function AppHeader({ title }: { title: string }) {
  const insets = useSafeAreaInsets();
  return (
    <View style={{ backgroundColor: c.headerBg, paddingTop: insets.top, borderBottomWidth: 1, borderBottomColor: c.border }}>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 12, paddingHorizontal: 16, paddingVertical: 10 }}>
        <MenuButton />
        <Text style={{ color: c.text, fontSize: 17, fontWeight: "700" }}>{title}</Text>
      </View>
      <DemoBanner />
    </View>
  );
}
