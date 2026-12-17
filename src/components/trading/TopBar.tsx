import { useRobot } from "@/store/robot";
import { tok } from "@/components/trading/tokens";
import { Image, Pressable, Text, View, useWindowDimensions } from "react-native";
import { Bot, ChevronDown, Volume2, VolumeX } from "lucide-react-native";
import { MenuButton } from "@/components/AppHeader";
import { useWallet } from "@/store/wallet";
import { useSettings } from "@/store/settings";
import { useUI } from "@/store/ui";
import { router } from "expo-router";
import { c, money } from "@/theme";
import { isDemoType, useActiveAccount } from "@/store/accounts";
import { accountIcon } from "@/components/AccountSwitcher";

export function TopBar() {
  const walletBalance = useWallet((w) => w.balance);
  const account = useActiveAccount();
  // Balance of the account you are trading on (demo login → demo balance), not the real wallet.
  const balance = account?.balance != null && account.balance !== "" ? Number(account.balance) || 0 : walletBalance;
  const haptics = useSettings((s) => s.haptics);
  const setSettings = useSettings((s) => s.set);
  const setUI = useUI((u) => u.set);
  const { width: winW } = useWindowDimensions();
  const round = { padding: 8, borderRadius: 999, backgroundColor: tok().muted, borderWidth: 1, borderColor: tok().border } as const;
  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: 8, paddingHorizontal: 12, paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: c.border, backgroundColor: tok().card }}>
      <MenuButton />
      <Pressable
        onPress={() => router.navigate("/wallet")}
        style={{ flex: 1, flexDirection: "row", alignItems: "center", gap: 8, backgroundColor: tok().muted, borderWidth: 1, borderColor: tok().border, borderRadius: 999, paddingLeft: 4, paddingRight: 12, paddingVertical: 4 }}
      >
        <View style={{ width: 24, height: 24, borderRadius: 12, overflow: "hidden", backgroundColor: "#fff", alignItems: "center", justifyContent: "center" }}>
          <Image source={accountIcon(account?.account_type)} style={{ width: 22, height: 22, borderRadius: 11 }} />
        </View>
        <Text numberOfLines={1} style={{ color: c.blueLight, fontWeight: "600", fontSize: 14, flexShrink: 1 }}>{money(balance)}</Text>
        {winW >= 360 && (
          <Text style={{ color: isDemoType(account?.account_type) ? c.amber : c.emeraldLight, fontWeight: "800", fontSize: 10 }}>
            {isDemoType(account?.account_type) ? "DEMO" : "LIVE"}
          </Text>
        )}

        <ChevronDown size={14} color={tok().mutedFg} />
      </Pressable>
      <Pressable onPress={() => setSettings({ haptics: !haptics })} style={round} accessibilityLabel="Toggle feedback">
        {haptics ? <Volume2 size={18} color={c.blueLight} /> : <VolumeX size={18} color={c.blueLight} />}
      </Pressable>
      <Pressable onPress={() => setUI(useRobot.getState().running ? { runPanelOpen: true } : { robotConfigOpen: true })} style={[round, { borderColor: "rgba(16,185,129,0.3)" }]} accessibilityLabel="Load robot">
        <Bot size={20} color={c.emeraldLight} strokeWidth={2.5} />
      </Pressable>
    </View>
  );
}
