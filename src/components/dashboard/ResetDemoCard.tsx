import { useState } from "react";
import { Alert, Pressable, Text, View, ActivityIndicator } from "react-native";
import { RotateCcw } from "lucide-react-native";
import { api } from "@/lib/api";
import { useAccounts } from "@/store/accounts";
import { useWallet } from "@/store/wallet";
import { c } from "@/theme";

/**
 * Demo-only card. Calls the backend ResetDemoBalanceView
 * (POST /api/trading/reset-demo-balance/), which sets the demo account back to 10,000.
 */
export function ResetDemoCard() {
  const [busy, setBusy] = useState(false);
  const fetchAccounts = useAccounts((s) => s.fetchAccounts);
  const refreshWallet = useWallet((s) => s.refresh);

  const doReset = async () => {
    setBusy(true);
    try {
      const res = await api.post<{ message?: string; error?: string }>("/api/trading/reset-demo-balance/");
      await Promise.all([fetchAccounts?.(), refreshWallet?.()]);
      Alert.alert("Demo balance reset", res?.message || "Your demo balance is back to V$10,000.");
    } catch (e: unknown) {
      Alert.alert("Reset failed", e instanceof Error ? e.message : "Could not reset the demo balance.");
    } finally {
      setBusy(false);
    }
  };

  const confirm = () =>
    Alert.alert("Reset demo balance?", "Your demo balance will go back to V$10,000.", [
      { text: "Cancel", style: "cancel" },
      { text: "Reset", style: "destructive", onPress: doReset },
    ]);

  return (
    <View style={{ borderRadius: 16, padding: 16, borderWidth: 1, borderColor: c.border, backgroundColor: c.card, flexDirection: "row", alignItems: "center", gap: 12 }}>
      <View style={{ flex: 1 }}>
        <Text style={{ color: c.text, fontSize: 16, fontWeight: "700" }}>Demo balance</Text>
        <Text style={{ color: c.muted, fontSize: 12, marginTop: 2 }}>Ran low? Start again with V$10,000.</Text>
      </View>
      <Pressable
        onPress={confirm}
        disabled={busy}
        style={{ flexDirection: "row", alignItems: "center", gap: 6, backgroundColor: c.pink600, paddingHorizontal: 14, paddingVertical: 10, borderRadius: 12, opacity: busy ? 0.6 : 1 }}
      >
        {busy ? <ActivityIndicator size="small" color="#fff" /> : <RotateCcw size={16} color="#fff" />}
        <Text style={{ color: "#fff", fontWeight: "700" }}>{busy ? "Resetting..." : "Reset"}</Text>
      </Pressable>
    </View>
  );
}
