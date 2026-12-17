import { useState } from "react";
import { Alert, ScrollView, Text, TextInput, View, Pressable } from "react-native";
import { CheckCircle2, DollarSign, Users, Zap, Shield } from "lucide-react-native";
import { Backdrop, GradientButton } from "@/components/ui";
import { api } from "@/lib/api";
import { c } from "@/theme";
import { router } from "expo-router";

export default function BecomeTrader() {
  const [bio, setBio] = useState("");
  const [risk, setRisk] = useState<"low" | "medium" | "high">("medium");
  const [minAlloc, setMinAlloc] = useState("10");
  const [maxAlloc, setMaxAlloc] = useState("1000");
  const [fee, setFee] = useState("20");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);

  const submit = async () => {
    const min = Number(minAlloc);
    const max = Number(maxAlloc);
    if (max < min) return Alert.alert("Invalid", "Max allocation must be ≥ min");
    setBusy(true);
    try {
      await api.post("/api/copy-trading/become-trader/", {
        bio,
        risk_level: risk,
        min_allocation: min,
        max_allocation: max,
        performance_fee_percent: Number(fee),
      });
      setDone(true);
    } catch (e: any) {
      Alert.alert("Error", e.message || "Failed to submit");
    } finally {
      setBusy(false);
    }
  };

  if (done) {
    return (
      <Backdrop>
        <View style={{ flex: 1, alignItems: "center", justifyContent: "center", padding: 24, gap: 16 }}>
          <CheckCircle2 size={64} color="#10B981" />
          <Text style={{ color: c.text, fontSize: 26, fontWeight: "800", textAlign: "center" }}>Application Submitted!</Text>
          <Text style={{ color: c.muted, textAlign: "center" }}>We'll review your application within 24-48 hours.</Text>
          <GradientButton title="Back to Copy Trading" onPress={() => router.back()} />
        </View>
      </Backdrop>
    );
  }

  return (
    <Backdrop>
      <ScrollView contentContainerStyle={{ padding: 16, gap: 16, paddingBottom: 40 }}>
        <Text style={{ color: c.text, fontSize: 28, fontWeight: "800" }}>Share Your <Text style={{ color: "#EC4899" }}>Trading Expertise</Text></Text>
        <Text style={{ color: c.muted }}>Turn your trading skills into passive income. Allow others to copy your trades and earn performance fees.</Text>

        <View style={{ flexDirection: "row", gap: 10 }}>
          <Perk icon={DollarSign} title="Earn Fees" />
          <Perk icon={Users} title="Build Following" />
          <Perk icon={Zap} title="Automated" />
        </View>

        <View style={{ flexDirection: "row", gap: 8, padding: 12, borderRadius: 12, backgroundColor: "rgba(59,130,246,0.1)", borderWidth: 1, borderColor: "rgba(59,130,246,0.3)" }}>
          <Shield size={16} color="#3B82F6" />
          <Text style={{ color: c.muted, flex: 1, fontSize: 12 }}>Requirements: Real Standard or Pro-FX account with min $500 and 30 days history.</Text>
        </View>

        <View style={{ borderRadius: 16, padding: 16, backgroundColor: c.card, borderWidth: 1, borderColor: c.border, gap: 12 }}>
          <Text style={{ color: c.text, fontWeight: "700" }}>Trading Bio</Text>
          <TextInput
            value={bio}
            onChangeText={setBio}
            multiline
            placeholder="Describe your strategy..."
            placeholderTextColor={c.muted}
            style={{ backgroundColor: c.bg, color: c.text, borderRadius: 12, padding: 12, minHeight: 100, borderWidth: 1, borderColor: c.border, textAlignVertical: "top" }}
          />

          <Text style={{ color: c.text, fontWeight: "700" }}>Risk Level</Text>
          <View style={{ flexDirection: "row", gap: 8 }}>
            {(["low", "medium", "high"] as const).map((r) => (
              <Pressable key={r} onPress={() => setRisk(r)} style={{ flex: 1, paddingVertical: 10, borderRadius: 10, alignItems: "center", backgroundColor: risk === r ? "#EC4899" : c.cardAlt }}>
                <Text style={{ color: risk === r ? "#fff" : c.text, fontWeight: "700", textTransform: "capitalize" }}>{r}</Text>
              </Pressable>
            ))}
          </View>

          <Text style={{ color: c.text, fontWeight: "700" }}>Min Allocation (USD)</Text>
          <TextInput value={minAlloc} onChangeText={setMinAlloc} keyboardType="number-pad" style={{ backgroundColor: c.bg, color: c.text, borderRadius: 12, padding: 12, borderWidth: 1, borderColor: c.border }} />

          <Text style={{ color: c.text, fontWeight: "700" }}>Max Allocation (USD)</Text>
          <TextInput value={maxAlloc} onChangeText={setMaxAlloc} keyboardType="number-pad" style={{ backgroundColor: c.bg, color: c.text, borderRadius: 12, padding: 12, borderWidth: 1, borderColor: c.border }} />

          <Text style={{ color: c.text, fontWeight: "700" }}>Performance Fee (%)</Text>
          <TextInput value={fee} onChangeText={setFee} keyboardType="number-pad" style={{ backgroundColor: c.bg, color: c.text, borderRadius: 12, padding: 12, borderWidth: 1, borderColor: c.border }} />

          <GradientButton title={busy ? "Submitting…" : "Submit Application"} onPress={submit} disabled={busy || !bio.trim()} />
        </View>
      </ScrollView>
    </Backdrop>
  );
}

function Perk({ icon: Icon, title }: { icon: any; title: string }) {
  return (
    <View style={{ flex: 1, padding: 12, borderRadius: 14, backgroundColor: c.card, borderWidth: 1, borderColor: c.border, alignItems: "center", gap: 6 }}>
      <Icon size={20} color="#EC4899" />
      <Text style={{ color: c.text, fontSize: 12, fontWeight: "600", textAlign: "center" }}>{title}</Text>
    </View>
  );
}
