import { useEffect, useState } from "react";
import { ScrollView, Text, View, TextInput, Pressable, Modal, Alert, RefreshControl, Image } from "react-native";
import { Star, MapPin, Shield, MessageCircle } from "lucide-react-native";
import { Backdrop, GradientButton, OutlineButton } from "@/components/ui";
import { api } from "@/lib/api";
import { useAccounts, useActiveAccount } from "@/store/accounts";
import { c } from "@/theme";
import { router } from "expo-router";

type Agent = {
  id: number;
  name: string;
  method: string;
  location?: string;
  rating?: number;
  reviews?: number;
  deposit_rate_kes_to_usd: number;
  withdrawal_rate_usd_to_kes: number;
  min_amount?: number;
  max_amount?: number;
  response_time?: string;
  verified?: boolean;
  image?: string;
  instructions?: string;
  mpesa_phone?: string;
  paypal_email?: string;
  paypal_link?: string;
  bank_name?: string;
  bank_account_name?: string;
  bank_account_number?: string;
  bank_swift?: string;
  binance_address?: string;
};

type Tx = {
  id: number;
  type: string;
  amount: string;
  description: string;
  created_at_formatted: string;
};

const METHODS = [
  { id: null, label: "All" },
  { id: "mpesa", label: "M-Pesa" },
  { id: "paypal", label: "PayPal" },
  { id: "bank_transfer", label: "Bank" },
  { id: "binance", label: "Binance" },
];

export default function Agents() {
  const [agents, setAgents] = useState<Agent[]>([]);
  const [filtered, setFiltered] = useState<Agent[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [method, setMethod] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState<Agent | null>(null);
  const [mode, setMode] = useState<"deposit" | "withdraw" | null>(null);
  const [txs, setTxs] = useState<Tx[]>([]);

  const load = async () => {
    try {
      const data = await api.get<Agent[] | { results?: Agent[] }>("/api/agents/list/");
      const list = Array.isArray(data) ? data : data?.results ?? [];
      setAgents(list);
    } catch (e: any) {
      Alert.alert("Error", e.message || "Could not load agents");
    } finally {
      setLoading(false);
    }
  };

  const loadTx = async () => {
    try {
      const data = await api.get<{ results?: Tx[] }>("/api/agents/transactions/?limit=20");
      setTxs(data?.results ?? []);
    } catch {}
  };

  useEffect(() => { load(); loadTx(); }, []);

  useEffect(() => {
    let list = [...agents];
    if (method) list = list.filter((a) => a.method.toLowerCase() === method);
    if (search) {
      const q = search.toLowerCase();
      list = list.filter((a) => a.name.toLowerCase().includes(q) || (a.location || "").toLowerCase().includes(q));
    }
    setFiltered(list);
  }, [agents, method, search]);

  const onRefresh = async () => {
    setRefreshing(true);
    await Promise.all([load(), loadTx()]);
    setRefreshing(false);
  };

  return (
    <Backdrop>
      <ScrollView
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={c.muted} />}
        contentContainerStyle={{ padding: 16, gap: 16, paddingBottom: 40 }}
      >
        {/* Header */}
        <View style={{ borderRadius: 20, padding: 20, backgroundColor: "#7C3AED" }}>
          <Text style={{ color: "#fff", fontSize: 28, fontWeight: "800" }}>Find an Agent</Text>
          <Text style={{ color: "#E9D5FF", marginTop: 4 }}>Choose a trusted agent to exchange your funds securely</Text>
        </View>

        {/* Search */}
        <TextInput
          value={search}
          onChangeText={setSearch}
          placeholder="Search agents by name or location..."
          placeholderTextColor={c.muted}
          style={{ backgroundColor: c.card, color: c.text, borderRadius: 12, padding: 14, borderWidth: 1, borderColor: c.border }}
        />

        {/* Method filters */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
          {METHODS.map((m) => (
            <Pressable
              key={String(m.id)}
              onPress={() => setMethod(m.id)}
              style={{
                paddingHorizontal: 14,
                paddingVertical: 8,
                borderRadius: 999,
                borderWidth: 2,
                borderColor: method === m.id ? "#7C3AED" : c.border,
                backgroundColor: method === m.id ? "rgba(124,58,237,0.1)" : c.card,
              }}
            >
              <Text style={{ color: method === m.id ? "#7C3AED" : c.text, fontWeight: "600" }}>{m.label}</Text>
            </Pressable>
          ))}
        </ScrollView>

        {loading && <Text style={{ color: c.muted, textAlign: "center", padding: 20 }}>Loading agents…</Text>}

        {!loading && filtered.length === 0 && (
          <Text style={{ color: c.muted, textAlign: "center", padding: 20 }}>No agents found.</Text>
        )}

        {filtered.map((a) => (
          <AgentCard
            key={a.id}
            agent={a}
            onDeposit={() => { setSelected(a); setMode("deposit"); }}
            onWithdraw={() => { setSelected(a); setMode("withdraw"); }}
            onChat={() => router.push(`/(app)/customercare?agent_id=${a.id}&agent_name=${encodeURIComponent(a.name)}`)}
          />
        ))}

        {/* Transaction history */}
        {txs.length > 0 && (
          <View style={{ marginTop: 12, gap: 10 }}>
            <Text style={{ color: c.text, fontSize: 18, fontWeight: "700" }}>Transaction History</Text>
            {txs.map((t) => (
              <View key={t.id} style={{ flexDirection: "row", justifyContent: "space-between", padding: 12, borderRadius: 12, backgroundColor: c.card, borderWidth: 1, borderColor: c.border }}>
                <View style={{ flex: 1 }}>
                  <Text style={{ color: c.text, fontWeight: "600", textTransform: "capitalize" }}>{t.type}</Text>
                  <Text style={{ color: c.muted, fontSize: 12 }} numberOfLines={1}>{t.description}</Text>
                </View>
                <Text style={{ color: Number(t.amount) >= 0 ? "#10B981" : "#F43F5E", fontWeight: "700" }}>
                  {Number(t.amount) >= 0 ? "+" : ""}${Math.abs(Number(t.amount)).toFixed(2)}
                </Text>
              </View>
            ))}
          </View>
        )}
      </ScrollView>

      {selected && mode === "deposit" && (
        <DepositModal agent={selected} onClose={() => { setSelected(null); setMode(null); }} onDone={() => { setSelected(null); setMode(null); loadTx(); }} />
      )}
      {selected && mode === "withdraw" && (
        <WithdrawModal agent={selected} onClose={() => { setSelected(null); setMode(null); }} onDone={() => { setSelected(null); setMode(null); loadTx(); }} />
      )}
    </Backdrop>
  );
}

function AgentCard({ agent, onDeposit, onWithdraw, onChat }: { agent: Agent; onDeposit: () => void; onWithdraw: () => void; onChat: () => void }) {
  return (
    <View style={{ borderRadius: 16, backgroundColor: c.card, borderWidth: 1, borderColor: c.border, overflow: "hidden" }}>
      {agent.image && (
        <Image source={{ uri: agent.image }} style={{ width: "100%", height: 120 }} resizeMode="cover" />
      )}
      <View style={{ padding: 14, gap: 8 }}>
        <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
          <View style={{ flex: 1 }}>
            <Text style={{ color: c.text, fontSize: 17, fontWeight: "700" }}>{agent.name}</Text>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 4, marginTop: 4 }}>
              <MapPin size={12} color={c.muted} />
              <Text style={{ color: c.muted, fontSize: 12 }}>{agent.location || "—"}</Text>
            </View>
          </View>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 4 }}>
            <Star size={14} color="#F59E0B" fill="#F59E0B" />
            <Text style={{ color: c.text, fontWeight: "700" }}>{(agent.rating || 0).toFixed(1)}</Text>
            <Text style={{ color: c.muted, fontSize: 12 }}>({agent.reviews || 0})</Text>
          </View>
        </View>

        <View style={{ flexDirection: "row", gap: 8 }}>
          <View style={{ flex: 1, padding: 10, borderRadius: 10, backgroundColor: c.cardAlt }}>
            <Text style={{ color: c.muted, fontSize: 11 }}>Deposit</Text>
            <Text style={{ color: c.text, fontWeight: "700", fontSize: 13 }}>1 USD = {agent.deposit_rate_kes_to_usd} KES</Text>
          </View>
          <View style={{ flex: 1, padding: 10, borderRadius: 10, backgroundColor: c.cardAlt }}>
            <Text style={{ color: c.muted, fontSize: 11 }}>Withdraw</Text>
            <Text style={{ color: c.text, fontWeight: "700", fontSize: 13 }}>1 USD = {agent.withdrawal_rate_usd_to_kes} KES</Text>
          </View>
        </View>

        {agent.verified && (
          <View style={{ flexDirection: "row", alignItems: "center", gap: 4 }}>
            <Shield size={14} color="#10B981" />
            <Text style={{ color: "#10B981", fontSize: 12, fontWeight: "600" }}>Verified Agent</Text>
          </View>
        )}

        {agent.instructions ? (
          <View style={{ padding: 10, borderRadius: 10, backgroundColor: "rgba(59,130,246,0.08)", borderWidth: 1, borderColor: "rgba(59,130,246,0.25)" }}>
            <Text style={{ color: "#3B82F6", fontSize: 11, fontWeight: "700", marginBottom: 4 }}>How to deposit</Text>
            <Text style={{ color: c.text, fontSize: 12 }}>{agent.instructions}</Text>
          </View>
        ) : null}

        <PaymentInfo method={agent.method} agent={agent} />

        <Pressable onPress={onChat} style={{ flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6, backgroundColor: "#7C3AED", paddingVertical: 12, borderRadius: 12 }}>
          <MessageCircle size={16} color="#fff" />
          <Text style={{ color: "#fff", fontWeight: "700" }}>Chat with {agent.name}</Text>
        </Pressable>

        <View style={{ flexDirection: "row", gap: 8 }}>
          <Pressable onPress={onDeposit} style={{ flex: 1, backgroundColor: "#16A34A", paddingVertical: 12, borderRadius: 12, alignItems: "center" }}>
            <Text style={{ color: "#fff", fontWeight: "700" }}>Deposit</Text>
          </Pressable>
          <Pressable onPress={onWithdraw} style={{ flex: 1, backgroundColor: "#2563EB", paddingVertical: 12, borderRadius: 12, alignItems: "center" }}>
            <Text style={{ color: "#fff", fontWeight: "700" }}>Withdraw</Text>
          </Pressable>
        </View>
      </View>
    </View>
  );
}

function PaymentInfo({ method, agent }: { method: string; agent: Agent }) {
  const m = method.toLowerCase();
  const box = { padding: 12, borderRadius: 12, backgroundColor: c.cardAlt, borderWidth: 1, borderColor: c.border, gap: 4 };

  if (m === "mpesa") {
    return (
      <View style={box}>
        <Text style={{ color: c.text, fontWeight: "700", fontSize: 13 }}>M-Pesa Payment</Text>
        {agent.mpesa_phone ? (
          <Text style={{ color: c.text, fontFamily: "monospace" }}>Send to: {agent.mpesa_phone}</Text>
        ) : (
          <Text style={{ color: c.muted, fontSize: 12 }}>No M-Pesa number set</Text>
        )}
        <Text style={{ color: c.muted, fontSize: 11 }}>1. Send the exact KES amount via M-Pesa{"\n"}2. Copy the transaction code{"\n"}3. Enter it below with a screenshot</Text>
      </View>
    );
  }
  if (m === "paypal") {
    return (
      <View style={box}>
        <Text style={{ color: c.text, fontWeight: "700", fontSize: 13 }}>PayPal Payment</Text>
        {agent.paypal_email && <Text style={{ color: c.text }}>Email: {agent.paypal_email}</Text>}
        {agent.paypal_link && <Text style={{ color: "#3B82F6", fontSize: 12 }} numberOfLines={1}>{agent.paypal_link}</Text>}
        <Text style={{ color: c.muted, fontSize: 11 }}>Send the amount, then enter the PayPal Transaction ID</Text>
      </View>
    );
  }
  if (m === "bank_transfer" || m === "bank") {
    return (
      <View style={box}>
        <Text style={{ color: c.text, fontWeight: "700", fontSize: 13 }}>Bank Transfer</Text>
        {agent.bank_name && <Text style={{ color: c.text }}>Bank: {agent.bank_name}</Text>}
        {agent.bank_account_name && <Text style={{ color: c.text }}>Name: {agent.bank_account_name}</Text>}
        {agent.bank_account_number && <Text style={{ color: c.text, fontFamily: "monospace" }}>Acc: {agent.bank_account_number}</Text>}
        {agent.bank_swift && <Text style={{ color: c.text }}>SWIFT: {agent.bank_swift}</Text>}
        <Text style={{ color: c.muted, fontSize: 11 }}>Transfer the amount, then enter the bank reference</Text>
      </View>
    );
  }
  if (m === "binance") {
    return (
      <View style={box}>
        <Text style={{ color: c.text, fontWeight: "700", fontSize: 13 }}>Binance Deposit</Text>
        {agent.binance_address ? (
          <Text style={{ color: c.text, fontFamily: "monospace", fontSize: 12 }} selectable>{agent.binance_address}</Text>
        ) : (
          <Text style={{ color: c.muted, fontSize: 12 }}>No address set</Text>
        )}
        <Text style={{ color: c.muted, fontSize: 11 }}>Send USDT (BEP20 recommended), then enter the Tx Hash</Text>
      </View>
    );
  }
  return null;
}

function DepositModal({ agent, onClose, onDone }: { agent: Agent; onClose: () => void; onDone: () => void }) {
  const accounts = useAccounts((s) => s.accounts);
  const active = useActiveAccount();
  const allowed = accounts.filter((a) => ["standard", "pro-fx", "mt5"].includes(a.account_type));
  const [accountId, setAccountId] = useState<number | null>(active?.id ?? allowed[0]?.id ?? null);
  const [amount, setAmount] = useState("");
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);

  const isBinance = agent.method.toLowerCase() === "binance";
  const isBank = agent.method.toLowerCase() === "bank_transfer";

  const submit = async () => {
    if (!accountId || !amount || !code) return Alert.alert("Error", "Fill all fields");
    setBusy(true);
    try {
      const payload: any = { agent: agent.id, account: accountId };
      if (isBinance) {
        payload.amount_usd_input = Number(amount);
        payload.binance_tx_hash = code;
      } else if (isBank) {
        payload.amount_kes = Number(amount);
        payload.bank_reference = code;
      } else {
        payload.amount_kes = Number(amount);
        payload.transaction_code = code;
      }
      await api.post("/api/agents/deposit/", payload);
      Alert.alert("Submitted", "Deposit request received. We'll verify and credit your wallet.");
      onDone();
    } catch (e: any) {
      Alert.alert("Failed", e.message || "Could not submit deposit");
    } finally {
      setBusy(false);
    }
  };

  const rate = agent.deposit_rate_kes_to_usd || 130;
  const preview = amount
    ? isBinance
      ? `≈ ${(Number(amount) * rate).toFixed(0)} KES`
      : `≈ $${(Number(amount) / rate).toFixed(2)} USD`
    : "";

  return (
    <Modal visible transparent animationType="slide">
      <View style={{ flex: 1, backgroundColor: "rgba(0,0,0,0.6)", justifyContent: "flex-end" }}>
        <View style={{ backgroundColor: c.card, borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 20, gap: 12, maxHeight: "90%" }}>
          <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
            <Text style={{ color: c.text, fontSize: 20, fontWeight: "800" }}>Deposit via {agent.name}</Text>
            <Pressable onPress={onClose}><Text style={{ color: c.muted, fontSize: 22 }}>✕</Text></Pressable>
          </View>
          {agent.instructions ? (
          <View style={{ padding: 10, borderRadius: 10, backgroundColor: "rgba(59,130,246,0.08)", borderWidth: 1, borderColor: "rgba(59,130,246,0.25)" }}>
            <Text style={{ color: "#3B82F6", fontSize: 11, fontWeight: "700", marginBottom: 4 }}>How to deposit</Text>
            <Text style={{ color: c.text, fontSize: 12 }}>{agent.instructions}</Text>
          </View>
        ) : null}

        <PaymentInfo method={agent.method} agent={agent} />

          <Text style={{ color: c.muted, fontSize: 13 }}>Account</Text>
          <ScrollView horizontal contentContainerStyle={{ gap: 8 }}>
            {allowed.map((a) => (
              <Pressable key={a.id} onPress={() => setAccountId(a.id)} style={{ paddingHorizontal: 12, paddingVertical: 8, borderRadius: 10, borderWidth: 2, borderColor: accountId === a.id ? "#7C3AED" : c.border }}>
                <Text style={{ color: c.text }}>{a.account_type}</Text>
              </Pressable>
            ))}
          </ScrollView>

          <Text style={{ color: c.muted, fontSize: 13 }}>{isBinance ? "Amount (USD)" : "Amount (KES)"}</Text>
          <TextInput value={amount} onChangeText={setAmount} keyboardType="decimal-pad" placeholder={isBinance ? "50.00" : "6500"} placeholderTextColor={c.muted} style={{ backgroundColor: c.bg, color: c.text, borderRadius: 12, padding: 14, borderWidth: 1, borderColor: c.border }} />
          {!!preview && <Text style={{ color: c.muted, fontSize: 12 }}>{preview}</Text>}

          <Text style={{ color: c.muted, fontSize: 13 }}>{isBinance ? "Binance Tx Hash" : isBank ? "Bank Reference" : "Transaction Code"}</Text>
          <TextInput value={code} onChangeText={setCode} placeholder="Enter code" placeholderTextColor={c.muted} style={{ backgroundColor: c.bg, color: c.text, borderRadius: 12, padding: 14, borderWidth: 1, borderColor: c.border }} />

          <GradientButton title={busy ? "Submitting…" : "Submit Deposit"} onPress={submit} disabled={busy} />
        </View>
      </View>
    </Modal>
  );
}

function WithdrawModal({ agent, onClose, onDone }: { agent: Agent; onClose: () => void; onDone: () => void }) {
  const accounts = useAccounts((s) => s.accounts);
  const active = useActiveAccount();
  const allowed = accounts.filter((a) => ["standard", "pro-fx", "mt5"].includes(a.account_type));
  const [step, setStep] = useState<"amount" | "details" | "otp" | "done">("amount");
  const [accountId, setAccountId] = useState<number | null>(active?.id ?? allowed[0]?.id ?? null);
  const [amountUsd, setAmountUsd] = useState("");
  const [otp, setOtp] = useState("");
  const [withdrawalId, setWithdrawalId] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);

  const [paypalEmail, setPaypalEmail] = useState("");
  const [bankName, setBankName] = useState("");
  const [accName, setAccName] = useState("");
  const [accNumber, setAccNumber] = useState("");
  const [swift, setSwift] = useState("");
  const [mpesaPhone, setMpesaPhone] = useState("");
  const [binanceAddress, setBinanceAddress] = useState("");

  const method = agent.method.toLowerCase();
  const rate = agent.withdrawal_rate_usd_to_kes || 129.5;
  const kes = amountUsd ? (Number(amountUsd) * rate).toFixed(0) : "0";

  const request = async () => {
    if (!accountId || Number(amountUsd) < 10) return Alert.alert("Error", "Min withdrawal is $10");
    setBusy(true);
    try {
      const payload: any = { agent: agent.id, account: accountId, amount_usd: Number(amountUsd) };
      if (method === "paypal") payload.user_paypal_email = paypalEmail;
      if (method === "bank_transfer") {
        payload.user_bank_name = bankName;
        payload.user_bank_account_name = accName;
        payload.user_bank_account_number = accNumber;
        if (swift) payload.user_bank_swift = swift;
      }
      if (method === "mpesa") payload.phone_number = mpesaPhone;
      if (method === "binance") payload.user_binance_address = binanceAddress;

      const res = await api.post<{ id: number }>("/api/agents/withdraw/request/", payload);
      setWithdrawalId(res.id);
      setStep("otp");
      Alert.alert("OTP sent", "Check your email for the OTP");
    } catch (e: any) {
      Alert.alert("Failed", e.message || "Request failed");
    } finally {
      setBusy(false);
    }
  };

  const verify = async () => {
    if (otp.length !== 6 || !withdrawalId) return;
    setBusy(true);
    try {
      await api.post("/api/agents/withdraw/verify/", { withdrawal_id: withdrawalId, otp });
      setStep("done");
      onDone();
    } catch (e: any) {
      Alert.alert("Failed", e.message || "Invalid OTP");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal visible transparent animationType="slide">
      <View style={{ flex: 1, backgroundColor: "rgba(0,0,0,0.6)", justifyContent: "flex-end" }}>
        <View style={{ backgroundColor: c.card, borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 20, gap: 12, maxHeight: "90%" }}>
          <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
            <Text style={{ color: c.text, fontSize: 20, fontWeight: "800" }}>
              {step === "amount" ? "Withdraw" : step === "details" ? "Your Details" : step === "otp" ? "Verify OTP" : "Done"}
            </Text>
            <Pressable onPress={onClose}><Text style={{ color: c.muted, fontSize: 22 }}>✕</Text></Pressable>
          </View>

          {step === "amount" && (
            <>
              <Text style={{ color: c.muted, fontSize: 13 }}>From Account</Text>
              <ScrollView horizontal contentContainerStyle={{ gap: 8 }}>
                {allowed.map((a) => (
                  <Pressable key={a.id} onPress={() => setAccountId(a.id)} style={{ paddingHorizontal: 12, paddingVertical: 8, borderRadius: 10, borderWidth: 2, borderColor: accountId === a.id ? "#7C3AED" : c.border }}>
                    <Text style={{ color: c.text }}>{a.account_type}</Text>
                  </Pressable>
                ))}
              </ScrollView>
              <Text style={{ color: c.muted, fontSize: 13 }}>Amount (USD)</Text>
              <TextInput value={amountUsd} onChangeText={setAmountUsd} keyboardType="decimal-pad" placeholder="10.00" placeholderTextColor={c.muted} style={{ backgroundColor: c.bg, color: c.text, borderRadius: 12, padding: 14, fontSize: 20, textAlign: "center", borderWidth: 1, borderColor: c.border }} />
              <Text style={{ color: c.muted, textAlign: "center" }}>≈ {kes} KES</Text>
              <GradientButton title="Continue" onPress={() => setStep("details")} disabled={Number(amountUsd) < 10} />
            </>
          )}

          {step === "details" && (
            <>
              {method === "paypal" && <TextInput value={paypalEmail} onChangeText={setPaypalEmail} placeholder="PayPal email" placeholderTextColor={c.muted} style={{ backgroundColor: c.bg, color: c.text, borderRadius: 12, padding: 14, borderWidth: 1, borderColor: c.border }} />}
              {method === "bank_transfer" && (
                <>
                  <TextInput value={bankName} onChangeText={setBankName} placeholder="Bank Name" placeholderTextColor={c.muted} style={{ backgroundColor: c.bg, color: c.text, borderRadius: 12, padding: 14, borderWidth: 1, borderColor: c.border }} />
                  <TextInput value={accName} onChangeText={setAccName} placeholder="Account Name" placeholderTextColor={c.muted} style={{ backgroundColor: c.bg, color: c.text, borderRadius: 12, padding: 14, borderWidth: 1, borderColor: c.border }} />
                  <TextInput value={accNumber} onChangeText={setAccNumber} placeholder="Account Number" placeholderTextColor={c.muted} style={{ backgroundColor: c.bg, color: c.text, borderRadius: 12, padding: 14, borderWidth: 1, borderColor: c.border }} />
                  <TextInput value={swift} onChangeText={setSwift} placeholder="SWIFT (optional)" placeholderTextColor={c.muted} style={{ backgroundColor: c.bg, color: c.text, borderRadius: 12, padding: 14, borderWidth: 1, borderColor: c.border }} />
                </>
              )}
              {method === "mpesa" && <TextInput value={mpesaPhone} onChangeText={setMpesaPhone} placeholder="M-Pesa phone" placeholderTextColor={c.muted} keyboardType="phone-pad" style={{ backgroundColor: c.bg, color: c.text, borderRadius: 12, padding: 14, borderWidth: 1, borderColor: c.border }} />}
              {method === "binance" && <TextInput value={binanceAddress} onChangeText={setBinanceAddress} placeholder="Binance address (BEP20)" placeholderTextColor={c.muted} style={{ backgroundColor: c.bg, color: c.text, borderRadius: 12, padding: 14, borderWidth: 1, borderColor: c.border }} />}
              <GradientButton title={busy ? "Sending…" : "Send Request"} onPress={request} disabled={busy} />
            </>
          )}

          {step === "otp" && (
            <>
              <Text style={{ color: c.muted, textAlign: "center" }}>Enter 6-digit OTP from email</Text>
              <TextInput value={otp} onChangeText={(t) => setOtp(t.slice(0, 6))} keyboardType="number-pad" maxLength={6} placeholder="000000" placeholderTextColor={c.muted} style={{ backgroundColor: c.bg, color: c.text, borderRadius: 12, padding: 16, fontSize: 24, textAlign: "center", letterSpacing: 8, borderWidth: 1, borderColor: c.border }} />
              <GradientButton title={busy ? "Verifying…" : "Verify OTP"} onPress={verify} disabled={busy || otp.length !== 6} />
            </>
          )}

          {step === "done" && (
            <>
              <Text style={{ color: c.text, fontSize: 22, fontWeight: "800", textAlign: "center" }}>Success!</Text>
              <Text style={{ color: c.muted, textAlign: "center" }}>${amountUsd} locked → {kes} KES{"\n"}{agent.name} will pay shortly</Text>
              <GradientButton title="Close" onPress={onClose} />
            </>
          )}
        </View>
      </View>
    </Modal>
  );
}
