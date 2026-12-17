import { DropShine } from "@/components/ui";
import { Pressable, Text, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { ArrowDownLeft, RotateCcw } from "lucide-react-native";

/**
 * Same emerald / red pair as the web app. Deposit becomes a virtual top-up and
 * Withdraw becomes a reset, because the demo never moves real money.
 */
export function ActionButtons({ onTopUp, onReset, disabled = false }: { onTopUp: () => void; onReset: () => void; disabled?: boolean }) {
  const Btn = ({ colors, label, Icon, onPress }: { colors: [string, string]; label: string; Icon: typeof ArrowDownLeft; onPress: () => void }) => (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityState={{ disabled }}
      style={({ pressed }) => ({ flex: 1, opacity: disabled ? 0.4 : pressed ? 0.85 : 1 })}
    >
      <LinearGradient colors={colors} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ overflow: "hidden", borderRadius: 12, paddingVertical: 16, paddingHorizontal: 12, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8 }}>
        <DropShine radius={12} />
        <Icon size={20} color="#fff" />
        <Text style={{ color: "#fff", fontWeight: "600", fontSize: 15 }}>{label}</Text>
      </LinearGradient>
    </Pressable>
  );
  return (
    <View>
    <View style={{ flexDirection: "row", gap: 16 }}>
      <Btn colors={["#059669", "#047857"]} label="Deposit" Icon={ArrowDownLeft} onPress={onTopUp} />
      <Btn colors={["#DC2626", "#B91C1C"]} label="Withdraw" Icon={RotateCcw} onPress={onReset} />
    </View>
    {disabled && (
      <Text style={{ color: "rgba(255,255,255,0.55)", fontSize: 12, textAlign: "center", marginTop: 8 }}>
        Deposit and Withdraw are not available on a demo account.
      </Text>
    )}
    </View>
  );
}
