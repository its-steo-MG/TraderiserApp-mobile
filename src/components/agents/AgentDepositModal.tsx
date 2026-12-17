import { useState } from "react";
import {
  Modal, View, Text, TextInput, Pressable, ScrollView, StyleSheet, Alert, ActivityIndicator,
} from "react-native";
import * as ImagePicker from "expo-image-picker";
import * as Clipboard from "expo-clipboard";
import { X, Copy, Check, Upload } from "lucide-react-native";
import { LinearGradient } from "expo-linear-gradient";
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

export function AgentDepositModal({ visible, agent, onClose, onSuccess }: Props) {
  const [amount, setAmount] = useState("");
  const [phone, setPhone] = useState("");
  const [txCode, setTxCode] = useState("");
  const [note, setNote] = useState("");
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);
  const [proofUri, setProofUri] = useState<string | null>(null);

  if (!agent) return null;

  const method = (agent.method || "mpesa").toLowerCase();

  const paymentDetails = () => {
    if (method === "mpesa" && agent.mpesa_phone) return { label: "M-Pesa Number", value: agent.mpesa_phone };
    if (method === "paypal") return { label: "PayPal", value: agent.paypal_email || agent.paypal_link || "" };
    if (method.includes("bank")) return { label: "Bank Account", value: `${agent.bank_account_name || ""} · ${agent.bank_account_number || ""}` };
    if (method === "binance") return { label: "Binance Address", value: agent.binance_address || "" };
    return null;
  };

  const details = paymentDetails();

  const copyValue = async (v: string) => {
    await Clipboard.setStringAsync(v);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  const pickProof = async () => {
    const res = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      quality: 0.8,
    });
    if (!res.canceled && res.assets[0]) setProofUri(res.assets[0].uri);
  };

  const submit = async () => {
    const kes = parseFloat(amount);
    if (!kes || kes <= 0) return Alert.alert("Error", "Enter a valid amount in KES");
    if (agent.min_amount && kes < agent.min_amount) return Alert.alert("Error", `Minimum is KES ${agent.min_amount}`);
    if (agent.max_amount && kes > agent.max_amount) return Alert.alert("Error", `Maximum is KES ${agent.max_amount}`);

    setLoading(true);
    try {
      // Match PWA payload shape as closely as possible
      await api.post("/api/agents/deposit/", {
        agent_id: agent.id,
        amount_kes: kes,
        phone: phone || undefined,
        transaction_code: txCode || undefined,
        note: note || undefined,
        payment_method: agent.method,
      });
      Alert.alert("Deposit Submitted", "Your deposit request has been sent. An agent will verify it shortly.");
      setAmount("");
      setPhone("");
      setTxCode("");
      setNote("");
      setProofUri(null);
      onSuccess?.();
      onClose();
    } catch (e: any) {
      Alert.alert("Failed", e?.message || "Could not submit deposit");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <View style={styles.overlay}>
        <View style={styles.sheet}>
          <View style={styles.header}>
            <Text style={styles.title}>Deposit via {agent.name}</Text>
            <Pressable onPress={onClose} hitSlop={12}>
              <X size={22} color={c.muted} />
            </Pressable>
          </View>

          <ScrollView contentContainerStyle={{ padding: 16, gap: 14 }} keyboardShouldPersistTaps="handled">
            {/* Method badge */}
            <View style={styles.methodPill}>
              <Text style={styles.methodPillText}>{agent.method?.toUpperCase()}</Text>
            </View>

            {/* Payment info – same idea as PWA PaymentInfoDisplay */}
            {details?.value ? (
              <GlassView radius={16} style={{ padding: 14, gap: 8 }}>
                <Text style={styles.sectionLabel}>{details.label}</Text>
                <View style={styles.copyRow}>
                  <Text style={styles.copyValue} numberOfLines={2}>{details.value}</Text>
                  <Pressable onPress={() => copyValue(details.value)} style={styles.copyBtn}>
                    {copied ? <Check size={16} color="#10B981" /> : <Copy size={16} color={c.text} />}
                  </Pressable>
                </View>
                {agent.instructions ? (
                  <Text style={styles.instructions}>{agent.instructions}</Text>
                ) : (
                  <Text style={styles.instructions}>
                    Send the exact amount to the details above, then enter the amount and transaction code below.
                  </Text>
                )}
              </GlassView>
            ) : null}

            <Text style={styles.fieldLabel}>Amount (KES)</Text>
            <TextInput
              style={styles.input}
              placeholder="e.g. 5000"
              placeholderTextColor={c.muted}
              keyboardType="decimal-pad"
              value={amount}
              onChangeText={setAmount}
            />

            <Text style={styles.fieldLabel}>Your phone (optional)</Text>
            <TextInput
              style={styles.input}
              placeholder="07XX XXX XXX"
              placeholderTextColor={c.muted}
              keyboardType="phone-pad"
              value={phone}
              onChangeText={setPhone}
            />

            <Text style={styles.fieldLabel}>Transaction code / reference</Text>
            <TextInput
              style={styles.input}
              placeholder="M-Pesa code or bank ref"
              placeholderTextColor={c.muted}
              value={txCode}
              onChangeText={setTxCode}
              autoCapitalize="characters"
            />

            <Text style={styles.fieldLabel}>Note (optional)</Text>
            <TextInput
              style={[styles.input, { height: 70, textAlignVertical: "top" }]}
              placeholder="Any extra info for the agent"
              placeholderTextColor={c.muted}
              value={note}
              onChangeText={setNote}
              multiline
            />

            <Pressable onPress={pickProof} style={styles.proofBtn}>
              <Upload size={18} color={c.purple} />
              <Text style={styles.proofText}>{proofUri ? "Proof selected ✓" : "Upload payment screenshot"}</Text>
            </Pressable>

            <GradientButton
              title={loading ? "Submitting…" : "Submit Deposit"}
              onPress={submit}
              disabled={loading}
            />
            {loading && <ActivityIndicator color={c.purple} style={{ marginTop: 8 }} />}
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
    maxHeight: "92%",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.1)",
  },
  header: {
    flexDirection: "row", alignItems: "center", justifyContent: "space-between",
    paddingHorizontal: 16, paddingVertical: 14,
    borderBottomWidth: 1, borderBottomColor: "rgba(255,255,255,0.08)",
  },
  title: { color: c.text, fontSize: 17, fontWeight: "700" },
  methodPill: {
    alignSelf: "flex-start",
    backgroundColor: "rgba(168,85,247,0.18)",
    paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999,
  },
  methodPillText: { color: "#C084FC", fontSize: 11, fontWeight: "700" },
  sectionLabel: { color: c.muted, fontSize: 12, marginBottom: 2 },
  copyRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  copyValue: { flex: 1, color: c.text, fontSize: 15, fontWeight: "600" },
  copyBtn: {
    width: 36, height: 36, borderRadius: 10,
    backgroundColor: "rgba(255,255,255,0.08)", alignItems: "center", justifyContent: "center",
  },
  instructions: { color: c.muted, fontSize: 12, lineHeight: 18 },
  fieldLabel: { color: c.muted, fontSize: 12, marginBottom: -6 },
  input: {
    backgroundColor: "rgba(255,255,255,0.06)",
    borderWidth: 1, borderColor: "rgba(255,255,255,0.12)",
    borderRadius: 14, paddingHorizontal: 14, paddingVertical: 12,
    color: c.text, fontSize: 15,
  },
  proofBtn: {
    flexDirection: "row", alignItems: "center", gap: 8,
    padding: 14, borderRadius: 14,
    borderWidth: 1, borderColor: "rgba(168,85,247,0.35)",
    borderStyle: "dashed", backgroundColor: "rgba(168,85,247,0.08)",
  },
  proofText: { color: c.purple, fontSize: 14, fontWeight: "600" },
});
