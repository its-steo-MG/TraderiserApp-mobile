import { type ReactNode } from "react";
import { Pressable, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Menu } from "lucide-react-native";
import { useUI } from "@/store/ui";
import { DemoBanner } from "@/components/ui";

/** Dark terminal header: hamburger (opens the app sidebar), title, optional right slot. */
export function Mt5Header({ title, subtitle, subtitleColor, right }: { title: string; subtitle?: string; subtitleColor?: string; right?: ReactNode }) {
  const insets = useSafeAreaInsets();
  const set = useUI((u) => u.set);
  return (
    <View style={{ backgroundColor: "#000", paddingTop: insets.top }}>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 12, paddingHorizontal: 16, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: "rgba(255,255,255,0.05)" }}>
        <Pressable onPress={() => set({ sidebarOpen: true })} accessibilityLabel="Open menu" style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: "rgba(255,255,255,0.05)", alignItems: "center", justifyContent: "center" }}>
          <Menu size={20} color="rgba(255,255,255,0.85)" />
        </Pressable>
        <View style={{ flex: 1 }}>
          <Text style={{ color: "#fff", fontSize: 16, fontWeight: "600" }}>{title}</Text>
          {subtitle !== undefined && <Text style={{ color: subtitleColor ?? "rgba(255,255,255,0.5)", fontSize: 14, fontVariant: ["tabular-nums"] }}>{subtitle}</Text>}
        </View>
        {right}
      </View>
      <DemoBanner />
    </View>
  );
}
