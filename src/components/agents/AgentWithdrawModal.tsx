import { useState } from "react";
import {
  Modal, View, Text, TextInput, Pressable, ScrollView, StyleSheet, Alert, ActivityIndicator,
} from "react-native";
import { X } from "lucide-react-native";
import { GlassView, GradientButton } from "@/components/ui";
import { c } from "@/theme";
import { api } from "@/lib/api";
import type { Agent } from "./AgentCard";

type Props = {
  visible: boolean;
  agent: Agent | null;
  onClose: () => void;
  onSuccess?: () => void;
};

export function AgentWithdrawModal({ visible, agent, onClose, onSuccess }: Props) {
  const [step, setStep] = useState<"form" | "otp">("form");
  const [amountUsd, setAmountUsd] = useState("");
  const [phone, setPhone] = useState("");
  const [otp, setOtp] = useState("");
  const [loading, setLoading] = useState(false);

  if (!agent) return null;

  const requestOtp = async () => {
    const usd = parseFloat(amountUsd);
    if (!usd || usd <= 0) return Alert.alert("Error", "Enter a valid USD amount");
    if (!phone) return Alert.alert("Error", "Enter the phone that will receive funds");

    setLoading(true);
    try {
      await api.post("/api/agents/withdrawal/", {
        agent_id: agent.id,
        amount_usd: usd,
        phone,
      });
      setStep("otp");
      Alert.alert("OTP Sent", "Enter the OTP sent to your email / phone to confirm.");
    } catch (e: any) {
      Alert.alert("Failed", e?.message || "Could not start withdrawal");
    } finally {
      setLoading(false);
    }
  };

  const confirm = async () => {
    if (!otp || otp.length < 4) return Alert.alert("Error", "Enter the OTP");
    setLoading(true);
    try {
      await api.post("/api/agents/withdrawal/confirm/", {
        agent_id: agent.id,
        amount_usd: parseFloat(amountUsd),
        phone,
        otp,
      });
      Alert.alert("Withdrawal Submitted", "Your withdrawal request is being processed by the agent.");
      setAmountUsd("");
      setPhone("");
      setOtp("");
      setStep("form");
      onSuccess?.();
      onClose();
    } catch (e: any) {
      Alert.alert("Failed", e?.message || "Invalid OTP or request failed");
    } finally {
      setLoading(false);
    }
  };

  const close = () => {
    setStep("form");
    setOtp("");
    onClose();
  };

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={close}>
      <View style={styles.overlay}>
        <View style={styles.sheet}>
          <View style={styles.header}>
            <Text style={styles.title}>Withdraw via {agent.name}</Text>
            <Pressable onPress={close} hitSlop={12}>
              <X size={22} color={c.muted} />
            </Pressable>
          </View>

          <ScrollView contentContainerStyle={{ padding: 16, gap: 14 }} keyboardShouldPersistTaps="handled">
            <GlassView radius={16} style={{ padding: 14 }}>
              <Text style={{ color: c.muted, fontSize: 12 }}>Agent rate</Text>
              <Text style={{ color: c.emerald, fontSize: 16, fontWeight: "700", marginTop: 2 }}>
                {agent.withdrawal_rate_usd_to_kes ? `${agent.withdrawal_rate_usd_to_kes} KES per $1` : "See agent card"}
              </Text>
            </GlassView>

            {step === "form" ? (
              <>
                <Text style={styles.fieldLabel}>Amount (USD)</Text>
                <TextInput
                  style={styles.input}
                  placeholder="e.g. 20"
                  placeholderTextColor={c.muted}
                  keyboardType="decimal-pad"
                  value={amountUsd}
                  onChangeText={setAmountUsd}
                />

                <Text style={styles.fieldLabel}>Receive on phone</Text>
                <TextInput
                  style={styles.input}
                  placeholder="07XX XXX XXX"
                  placeholderTextColor={c.muted}
                  keyboardType="phone-pad"
                  value={phone}
                  onChangeText={setPhone}
                />

                <GradientButton
                  title={loading ? "Requesting…" : "Request OTP & Continue"}
                  onPress={requestOtp}
                  disabled={loading}
                />
              </>
            ) : (
              <>
                <Text style={{ color: c.muted, fontSize: 13, lineHeight: 20 }}>
                  We sent a one-time code. Enter it below to confirm your withdrawal of ${amountUsd} via {agent.name}.
                </Text>
                <Text style={styles.fieldLabel}>OTP Code</Text>
                <TextInput
                  style={styles.input}
                  placeholder="6-digit code"
                  placeholderTextColor={c.muted}
                  keyboardType="number-pad"
                  value={otp}
                  onChangeText={setOtp}
                  maxLength={8}
                />
                <GradientButton
                  title={loading ? "Confirming…" : "Confirm Withdrawal"}
                  onPress={confirm}
                  disabled={loading}
                />
                <Pressable onPress={() => setStep("form")} style={{ alignItems: "center", padding: 10 }}>
                  <Text style={{ color: c.muted }}>← Back</Text>
                </Pressable>
              </>
            )}
            {loading && <ActivityIndicator color={c.purple} />}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: { flex: 1, backgroundColor: "rgba(0,0,0,0.7)", justifyContent: "flex-end" },
  sheet: {
    backgroundColor: "#09090B",
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: "90%",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.1)",
  },
  header: {
    flexDirection: "row", alignItems: "center", justifyContent: "space-between",
    paddingHorizontal: 16, paddingVertical: 14,
    borderBottomWidth: 1, borderBottomColor: "rgba(255,255,255,0.08)",
  },
  title: { color: c.text, fontSize: 17, fontWeight: "700" },
  fieldLabel: { color: c.muted, fontSize: 12, marginBottom: -6 },
  input: {
    backgroundColor: "rgba(255,255,255,0.06)",
    borderWidth: 1, borderColor: "rgba(255,255,255,0.12)",
    borderRadius: 14, paddingHorizontal: 14, paddingVertical: 12,
    color: c.text, fontSize: 15,
  },
});
