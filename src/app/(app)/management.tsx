import { useEffect, useState, useCallback } from "react";
import { ScrollView, Text, View, TextInput, Pressable, Alert, RefreshControl } from "react-native";
import { TrendingUp, Shield, CheckCircle2, Clock } from "lucide-react-native";
import { Backdrop, GradientButton } from "@/components/ui";
import { api } from "@/lib/api";
import { c } from "@/theme";

type MgmtRequest = {
  id: number;
  management_id: string;
  stake: number;
  target_profit: number;
  payment_amount: number;
  status: string;
  status_display: string;
  current_pnl: number;
  days?: number | null;
  daily_target_profit?: number | null;
  start_date?: string | null;
  end_date?: string | null;
  created_at: string;
  account_type: string;
};

const RATE = 130;

const STATUS_LABEL: Record<string, string> = {
  pending_payment: "Pending Payment",
  payment_verified: "Payment Verified",
  credentials_pending: "Awaiting Credentials",
  active: "Active",
  completed: "Completed",
  failed: "Failed",
};

const STATUS_COLOR: Record<string, string> = {
  pending_payment: "#F97316",
  payment_verified: "#3B82F6",
  credentials_pending: "#A855F7",
  active: "#10B981",
  completed: "#15803D",
  failed: "#EF4444",
};

export default function Management() {
  const [requests, setRequests] = useState<MgmtRequest[]>([]);
  const [current, setCurrent] = useState<MgmtRequest | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [polling, setPolling] = useState(false);

  const load = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      const data = await api.get<MgmtRequest[] | { results?: MgmtRequest[] }>("/api/management/status/");
      const list = Array.isArray(data) ? data : data?.results ?? [];
      setRequests(list);
      const latest = list.find((r) =>
        ["pending_payment", "payment_verified", "credentials_pending", "active"].includes(r.status)
      );
      setCurrent(latest ?? null);
      if (latest?.status === "pending_payment") setPolling(true);
      else setPolling(false);
    } catch (e: any) {
      if (!silent) Alert.alert("Error", e.message || "Could not load management status");
    } finally {
      if (!silent) setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  useEffect(() => {
    if (!polling) return;
    const id = setInterval(() => load(true), 15000);
    return () => clearInterval(id);
  }, [polling, load]);

  const onRefresh = async () => {
    setRefreshing(true);
    await load(true);
    setRefreshing(false);
  };

  const showInitiate = !current || current.status === "completed" || current.status === "failed";
  const showCredentials = current?.status === "payment_verified";

  return (
    <Backdrop>
      <ScrollView
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={c.muted} />}
        contentContainerStyle={{ padding: 16, gap: 16, paddingBottom: 40 }}
      >
        <View style={{ alignItems: "center", gap: 8, marginBottom: 8 }}>
          <View style={{ width: 48, height: 48, borderRadius: 24, backgroundColor: "#EC4899", alignItems: "center", justifyContent: "center" }}>
            <TrendingUp size={24} color="#fff" />
          </View>
          <Text style={{ color: c.text, fontSize: 26, fontWeight: "800", textAlign: "center" }}>Account Management</Text>
          <Text style={{ color: c.muted, textAlign: "center" }}>Get professional trading management on your account</Text>
        </View>

        {loading && <Text style={{ color: c.muted, textAlign: "center" }}>Loading…</Text>}

        {current && <StatusTracker req={current} />}

        {showInitiate && <InitiateForm onSuccess={() => { setPolling(true); load(); }} />}

        {showCredentials && current && (
          <CredentialsForm managementId={current.management_id} onSuccess={() => load()} />
        )}

        {current?.status === "credentials_pending" && (
          <View style={{ padding: 16, borderRadius: 16, backgroundColor: "rgba(168,85,247,0.08)", borderWidth: 1, borderColor: "rgba(168,85,247,0.3)", gap: 8 }}>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
              <CheckCircle2 size={20} color="#A855F7" />
              <Text style={{ color: c.text, fontSize: 18, fontWeight: "700" }}>Waiting for Admin Activation</Text>
            </View>
            <Text style={{ color: c.muted }}>
              Your credentials have been submitted. Our team will review and activate management shortly. You'll get an email once it's active.
            </Text>
          </View>
        )}

        {current?.status === "active" && (
          <View style={{ padding: 16, borderRadius: 16, backgroundColor: "rgba(16,185,129,0.08)", borderWidth: 1, borderColor: "rgba(16,185,129,0.3)", gap: 10 }}>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
              <CheckCircle2 size={20} color="#10B981" />
              <Text style={{ color: c.text, fontSize: 18, fontWeight: "700" }}>Management Active</Text>
            </View>
            <Text style={{ color: c.muted }}>Your account is being managed by our professional team.</Text>
            <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 10 }}>
              <Stat label="Target" value={`$${Number(current.target_profit).toFixed(2)}`} />
              <Stat label="Current P/L" value={`$${Number(current.current_pnl).toFixed(2)}`} color={Number(current.current_pnl) >= 0 ? "#10B981" : "#EF4444"} />
              {current.days && <Stat label="Duration" value={`${current.days} days`} />}
              {current.daily_target_profit && <Stat label="Daily Target" value={`$${Number(current.daily_target_profit).toFixed(2)}`} />}
            </View>
          </View>
        )}

        {requests.length > 0 && <History requests={requests} />}
      </ScrollView>
    </Backdrop>
  );
}

function Stat({ label, value, color }: { label: string; value: string; color?: string }) {
  return (
    <View style={{ flex: 1, minWidth: 140, padding: 12, borderRadius: 12, backgroundColor: c.cardAlt }}>
      <Text style={{ color: c.muted, fontSize: 12 }}>{label}</Text>
      <Text style={{ color: color || c.text, fontWeight: "700", fontSize: 16 }}>{value}</Text>
    </View>
  );
}

function StatusTracker({ req }: { req: MgmtRequest }) {
  const color = STATUS_COLOR[req.status] || "#6B7280";
  const steps = [
    { key: "pending_payment", label: "Payment" },
    { key: "payment_verified", label: "Credentials" },
    { key: "active", label: "Active" },
  ];
  const idx = req.status === "pending_payment" ? 0 : (req.status === "payment_verified" || req.status === "credentials_pending") ? 1 : 2;

  return (
    <View style={{ padding: 16, borderRadius: 16, backgroundColor: c.card, borderWidth: 1, borderColor: color + "55", gap: 12 }}>
      <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
        <View style={{ flex: 1 }}>
          <Text style={{ color: c.muted, fontSize: 12 }}>Management ID</Text>
          <Text style={{ color: c.text, fontFamily: "monospace", fontWeight: "700" }}>{req.management_id}</Text>
        </View>
        <View style={{ backgroundColor: color, paddingHorizontal: 12, paddingVertical: 6, borderRadius: 999 }}>
          <Text style={{ color: "#fff", fontWeight: "700", fontSize: 12 }}>{STATUS_LABEL[req.status] || req.status_display}</Text>
        </View>
      </View>

      <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
        {steps.map((s, i) => (
          <View key={s.key} style={{ alignItems: "center", gap: 6, flex: 1 }}>
            <View style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: i <= idx ? color : c.cardAlt, alignItems: "center", justifyContent: "center" }}>
              <Text style={{ color: i <= idx ? "#fff" : c.muted, fontWeight: "700" }}>{i + 1}</Text>
            </View>
            <Text style={{ color: i <= idx ? c.text : c.muted, fontSize: 12 }}>{s.label}</Text>
          </View>
        ))}
      </View>

      {req.status === "pending_payment" && (
        <View style={{ flexDirection: "row", gap: 8, alignItems: "flex-start", borderTopWidth: 1, borderTopColor: c.border, paddingTop: 12 }}>
          <Clock size={18} color="#F97316" />
          <View style={{ flex: 1 }}>
            <Text style={{ color: c.text, fontWeight: "600" }}>Complete Payment</Text>
            <Text style={{ color: c.muted, fontSize: 13 }}>Check your phone for the M-Pesa prompt and complete the payment.</Text>
          </View>
        </View>
      )}
    </View>
  );
}

function InitiateForm({ onSuccess }: { onSuccess: () => void }) {
  const [stake, setStake] = useState("");
  const [target, setTarget] = useState("");
  const [phone, setPhone] = useState("");
  const [accountType, setAccountType] = useState<"standard" | "pro-fx">("standard");
  const [busy, setBusy] = useState(false);

  const stakeNum = Number(stake) || 0;
  const targetNum = Number(target) || 0;
  const feeUsd = targetNum * 0.2;
  const feeKes = feeUsd * RATE;
  const valid = stakeNum >= 50 && targetNum >= 10 && phone.length >= 9;

  const submit = async () => {
    if (!valid) return;
    setBusy(true);
    try {
      await api.post("/api/management/initiate/", {
        stake: stakeNum,
        target_profit: targetNum,
        mpesa_phone: phone.trim(),
        account_type: accountType,
      });
      Alert.alert("Payment Initiated", "Complete the M-Pesa payment on your phone.");
      setStake(""); setTarget(""); setPhone("");
      onSuccess();
    } catch (e: any) {
      Alert.alert("Failed", e.message || "Could not initiate");
    } finally {
      setBusy(false);
    }
  };

  return (
    <View style={{ padding: 16, borderRadius: 16, backgroundColor: c.card, borderWidth: 1, borderColor: c.border, gap: 12 }}>
      <Text style={{ color: c.text, fontSize: 20, fontWeight: "800" }}>Initiate Management Request</Text>
      <Text style={{ color: c.muted }}>Fill in your details to start professional account management</Text>

      <Text style={{ color: c.muted, fontSize: 13 }}>Account Type</Text>
      <View style={{ flexDirection: "row", gap: 8 }}>
        {(["standard", "pro-fx"] as const).map((t) => (
          <Pressable key={t} onPress={() => setAccountType(t)} style={{ flex: 1, padding: 12, borderRadius: 12, borderWidth: 2, borderColor: accountType === t ? "#EC4899" : c.border, backgroundColor: accountType === t ? "rgba(236,72,153,0.1)" : "transparent" }}>
            <Text style={{ color: c.text, fontWeight: "700" }}>{t === "standard" ? "TradR" : "Pro-FX"}</Text>
            <Text style={{ color: c.muted, fontSize: 11 }}>{t === "standard" ? "Regular account" : "Professional FX"}</Text>
          </Pressable>
        ))}
      </View>

      <Text style={{ color: c.muted, fontSize: 13 }}>Stake Amount (USD) — min $50</Text>
      <TextInput value={stake} onChangeText={setStake} keyboardType="decimal-pad" placeholder="50" placeholderTextColor={c.muted} style={{ backgroundColor: c.bg, color: c.text, borderRadius: 12, padding: 14, borderWidth: 1, borderColor: c.border }} />
      {stakeNum > 0 && stakeNum < 50 && <Text style={{ color: "#EF4444", fontSize: 12 }}>Minimum stake is $50</Text>}

      <Text style={{ color: c.muted, fontSize: 13 }}>Target Profit (USD) — min $10</Text>
      <TextInput value={target} onChangeText={setTarget} keyboardType="decimal-pad" placeholder="10" placeholderTextColor={c.muted} style={{ backgroundColor: c.bg, color: c.text, borderRadius: 12, padding: 14, borderWidth: 1, borderColor: c.border }} />
      {targetNum > 0 && targetNum < 10 && <Text style={{ color: "#EF4444", fontSize: 12 }}>Minimum target is $10</Text>}

      <Text style={{ color: c.muted, fontSize: 13 }}>M-Pesa Phone (2547…)</Text>
      <TextInput value={phone} onChangeText={setPhone} keyboardType="phone-pad" placeholder="254712345678" placeholderTextColor={c.muted} style={{ backgroundColor: c.bg, color: c.text, borderRadius: 12, padding: 14, borderWidth: 1, borderColor: c.border }} />

      {targetNum >= 10 && (
        <View style={{ padding: 14, borderRadius: 12, backgroundColor: "rgba(236,72,153,0.08)", borderWidth: 1, borderColor: "rgba(236,72,153,0.3)" }}>
          <Text style={{ color: c.muted, fontSize: 12 }}>Service Fee (20% of target)</Text>
          <Text style={{ color: c.text, fontSize: 22, fontWeight: "800" }}>KES {feeKes.toFixed(0)}</Text>
          <Text style={{ color: c.muted, fontSize: 12 }}>${feeUsd.toFixed(2)} USD</Text>
        </View>
      )}

      {valid && (
        <GradientButton title={busy ? "Processing…" : `Pay KES ${feeKes.toFixed(0)} via M-Pesa`} onPress={submit} disabled={busy} />
      )}
    </View>
  );
}

function CredentialsForm({ managementId, onSuccess }: { managementId: string; onSuccess: () => void }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const valid = email.includes("@") && password.length >= 6;

  const submit = async () => {
    if (!valid) return;
    setBusy(true);
    try {
      await api.post("/api/management/credentials/", {
        management_id: managementId,
        account_email: email,
        account_password: password,
      });
      Alert.alert("Submitted", "Admin will start management soon.");
      setEmail(""); setPassword("");
      onSuccess();
    } catch (e: any) {
      Alert.alert("Failed", e.message || "Could not submit credentials");
    } finally {
      setBusy(false);
    }
  };

  return (
    <View style={{ padding: 16, borderRadius: 16, backgroundColor: c.card, borderWidth: 1, borderColor: c.border, gap: 12 }}>
      <View style={{ flexDirection: "row", gap: 10, alignItems: "center" }}>
        <Shield size={22} color="#3B82F6" />
        <Text style={{ color: c.text, fontSize: 18, fontWeight: "800", flex: 1 }}>Submit Trading Credentials</Text>
      </View>
      <Text style={{ color: c.muted }}>Payment verified! Provide your trading account credentials to begin management.</Text>

      <Text style={{ color: c.muted, fontSize: 13 }}>Management ID</Text>
      <Text style={{ color: c.text, fontFamily: "monospace", padding: 12, borderRadius: 10, backgroundColor: c.cardAlt }}>{managementId}</Text>

      <Text style={{ color: c.muted, fontSize: 13 }}>Trading Account Email</Text>
      <TextInput value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" placeholder="your.email@example.com" placeholderTextColor={c.muted} style={{ backgroundColor: c.bg, color: c.text, borderRadius: 12, padding: 14, borderWidth: 1, borderColor: c.border }} />

      <Text style={{ color: c.muted, fontSize: 13 }}>Trading Account Password</Text>
      <View style={{ position: "relative" }}>
        <TextInput value={password} onChangeText={setPassword} secureTextEntry={!show} placeholder="••••••••" placeholderTextColor={c.muted} style={{ backgroundColor: c.bg, color: c.text, borderRadius: 12, padding: 14, paddingRight: 60, borderWidth: 1, borderColor: c.border }} />
        <Pressable onPress={() => setShow(!show)} style={{ position: "absolute", right: 14, top: 14 }}>
          <Text style={{ color: c.muted }}>{show ? "Hide" : "Show"}</Text>
        </Pressable>
      </View>

      <View style={{ padding: 12, borderRadius: 10, backgroundColor: c.cardAlt }}>
        <Text style={{ color: c.muted, fontSize: 12 }}>🔒 Your credentials are encrypted and securely stored. They will only be used by our admin team to manage your trading account.</Text>
      </View>

      <GradientButton title={busy ? "Submitting…" : "Submit Credentials"} onPress={submit} disabled={!valid || busy} />
    </View>
  );
}

function History({ requests }: { requests: MgmtRequest[] }) {
  return (
    <View style={{ gap: 10 }}>
      <Text style={{ color: c.text, fontSize: 18, fontWeight: "700" }}>Management History</Text>
      {requests.map((r) => {
        const color = STATUS_COLOR[r.status] || "#6B7280";
        return (
          <View key={r.id} style={{ padding: 14, borderRadius: 12, backgroundColor: c.card, borderWidth: 1, borderColor: c.border, gap: 8 }}>
            <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
              <Text style={{ color: c.text, fontFamily: "monospace", fontWeight: "700" }}>{r.management_id}</Text>
              <View style={{ backgroundColor: color, paddingHorizontal: 8, paddingVertical: 3, borderRadius: 999 }}>
                <Text style={{ color: "#fff", fontSize: 11, fontWeight: "700" }}>{STATUS_LABEL[r.status] || r.status}</Text>
              </View>
            </View>
            <View style={{ flexDirection: "row", gap: 12 }}>
              <Text style={{ color: c.muted, fontSize: 12 }}>Stake ${Number(r.stake).toFixed(2)}</Text>
              <Text style={{ color: c.muted, fontSize: 12 }}>Target ${Number(r.target_profit).toFixed(2)}</Text>
              <Text style={{ color: Number(r.current_pnl) >= 0 ? "#10B981" : "#EF4444", fontSize: 12 }}>P/L ${Number(r.current_pnl).toFixed(2)}</Text>
            </View>
            <Text style={{ color: c.muted, fontSize: 11 }}>{r.account_type} · {new Date(r.created_at).toLocaleDateString()}</Text>
          </View>
        );
      })}
    </View>
  );
}
