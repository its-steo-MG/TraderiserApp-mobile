import { tok } from "@/components/trading/tokens";
import { Pressable, ScrollView, Text, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { BarChart3, LineChart, Lock, MousePointerClick, Bot, Radar, type LucideIcon } from "lucide-react-native";
import { c } from "@/theme";

export type TerminalTab = "bulk" | "trader" | "manual" | "analysis" | "botbuilder";

const TABS: { key: TerminalTab; label: string; Icon: LucideIcon; locked?: boolean }[] = [
  { key: "bulk", label: "Bulk Scanner", Icon: Radar },
  { key: "trader", label: "Trader", Icon: LineChart },
  { key: "manual", label: "Manual Trader", Icon: MousePointerClick },
  { key: "analysis", label: "Analysis Tool", Icon: BarChart3 },
  { key: "botbuilder", label: "Bot Builder", Icon: Bot, locked: true },
];

export function TerminalTabs({ active, onChange, liveBadge }: { active: TerminalTab; onChange: (t: TerminalTab) => void; liveBadge?: boolean }) {
  return (
    <View style={{ borderBottomWidth: 1, borderBottomColor: tok().border, backgroundColor: c.statusBar === "light" ? "rgba(255,255,255,0.07)" : "rgba(255,255,255,0.8)" }}>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 8 }}>
        {TABS.map(({ key, label, Icon, locked }) => {
          const isActive = active === key;
          return (
            <Pressable key={key} onPress={() => !locked && onChange(key)} style={{ flexDirection: "row", alignItems: "center", gap: 8, paddingHorizontal: 12, paddingVertical: 12 }}>
              <Icon size={16} color={isActive ? c.blueLight : locked ? "rgba(161,161,170,0.5)" : tok().mutedFg} />
              <Text style={{ color: isActive ? c.text : locked ? "rgba(161,161,170,0.5)" : tok().mutedFg, fontSize: 13, fontWeight: "500" }}>{label}</Text>
              {locked && <Lock size={12} color="rgba(161,161,170,0.5)" />}
              {key === "trader" && liveBadge && (
                <View style={{ paddingHorizontal: 6, paddingVertical: 1, borderRadius: 999, backgroundColor: "rgba(16,185,129,0.15)", borderWidth: 1, borderColor: "rgba(16,185,129,0.4)" }}>
                  <Text style={{ color: c.emeraldLight, fontSize: 9, fontWeight: "800" }}>BOT LIVE</Text>
                </View>
              )}
              {isActive && (
                <LinearGradient colors={["#3B82F6", "#818CF8", "#A855F7"]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={{ position: "absolute", left: 8, right: 8, bottom: 0, height: 2, borderRadius: 2 }} />
              )}
            </Pressable>
          );
        })}
      </ScrollView>
    </View>
  );
}
