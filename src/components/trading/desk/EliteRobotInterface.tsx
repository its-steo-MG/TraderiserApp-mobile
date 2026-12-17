import { useCallback, useEffect, useRef, useState } from "react";
import { ActivityIndicator, Pressable, Text, TextInput, View } from "react-native";
import {
  activateElitePro,
  getEliteProPaymentStatus,
  getEliteStatus,
  initiateEliteProMpesa,
  resetEliteRun,
  startEliteRun,
  stopEliteRun,
  validateEliteCode,
  type EliteRunStatus,
} from "@/lib/eliteApi";
import { c } from "@/theme";
import { FieldLabel, fmt, green, isDark, mutedColor, red, solid } from "./DeskParts";

type Phase =
  | "idle"
  | "enter-code"
  | "running"
  | "paused"
  | "mpesa-form"
  | "mpesa-waiting"
  | "payment-paid"
  | "upgrading-pro"
  | "finished";

function extractStatus(res: any): EliteRunStatus | null {
  if (!res) return null;
  if (res.data && typeof res.data === "object" && "is_running" in res.data) return res.data as EliteRunStatus;
  if (typeof res.is_running === "boolean") return res as EliteRunStatus;
  return null;
}

function formatTime(secs: number) {
  const h = Math.floor(secs / 3600);
  const m = Math.floor((secs % 3600) / 60);
  const s = Math.floor(secs % 60);
  return `${h}h ${String(m).padStart(2, "0")}m ${String(s).padStart(2, "0")}s`;
}

/** Elite robot console — same backend flow as the PWA (code → start → poll → pro upgrade). */
export function EliteRobotInterface({
  robotName,
  accountType,
  onResetToNormal,
}: {
  robotName: string;
  accountType: string;
  onResetToNormal: () => void;
}) {
  const [phase, setPhase] = useState<Phase>("idle");
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState<EliteRunStatus | null>(null);
  const [checking, setChecking] = useState(true);
  const [isPro, setIsPro] = useState(false);
  const [mpesaPhone, setMpesaPhone] = useState("");
  const [paymentId, setPaymentId] = useState<number | null>(null);
  const [amountKes, setAmountKes] = useState<number | null>(null);
  const [proProgress, setProProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const payPollRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const phaseRef = useRef<Phase>("idle");

  const setPhaseSafe = useCallback((p: Phase) => {
    phaseRef.current = p;
    setPhase(p);
  }, []);

  const stopPolls = () => {
    if (pollRef.current) clearInterval(pollRef.current);
    if (payPollRef.current) clearInterval(payPollRef.current);
    pollRef.current = null;
    payPollRef.current = null;
  };

  const startPolling = useCallback(() => {
    if (pollRef.current) clearInterval(pollRef.current);
    pollRef.current = setInterval(async () => {
      try {
        const res = await getEliteStatus(accountType);
        const data = extractStatus(res);
        if (!data) return;
        setStatus(data);
        if (data.is_pro) setIsPro(true);
        if (data.target_reached) {
          setPhaseSafe("finished");
          if (pollRef.current) clearInterval(pollRef.current);
          return;
        }
        const current = phaseRef.current;
        if (["mpesa-form", "mpesa-waiting", "payment-paid", "upgrading-pro"].includes(current)) return;
        if (data.is_running && data.is_paused) setPhaseSafe("paused");
        else if (data.is_running) setPhaseSafe("running");
        else {
          setPhaseSafe(Number(data.current_profit) > 0 || data.target_reached ? "finished" : "idle");
          if (pollRef.current) clearInterval(pollRef.current);
        }
      } catch {
        /* soft fail */
      }
    }, 4000);
  }, [accountType, setPhaseSafe]);

  useEffect(() => {
    (async () => {
      try {
        const res = await getEliteStatus(accountType);
        const data = extractStatus(res);
        if (data?.is_pro) setIsPro(true);
        if (data?.is_running && data?.is_paused) {
          setStatus(data);
          setPhaseSafe("paused");
          startPolling();
        } else if (data?.is_running) {
          setStatus(data);
          setPhaseSafe("running");
          startPolling();
        } else if (data?.target_reached || (Number(data?.current_profit) > 0 && !data?.is_running)) {
          setStatus(data);
          setPhaseSafe("finished");
        } else {
          setPhaseSafe("idle");
        }
      } catch {
        setPhaseSafe("idle");
      } finally {
        setChecking(false);
      }
    })();
    return () => stopPolls();
  }, [accountType, setPhaseSafe, startPolling]);

  const handleValidateAndStart = async () => {
    setError(null);
    if (!code.trim()) {
      setError("Please enter the configuration code");
      return;
    }
    setBusy(true);
    try {
      const valRes = await validateEliteCode(code.trim().toUpperCase());
      if (!(valRes as any)?.valid) throw new Error((valRes as any)?.error || "Invalid code");
      const startRes = await startEliteRun(accountType);
      const data = extractStatus(startRes);
      setPhaseSafe("running");
      setStatus(data);
      startPolling();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to start");
    } finally {
      setBusy(false);
    }
  };

  const handleStop = async () => {
    try {
      await stopEliteRun();
      stopPolls();
      setPhaseSafe("idle");
      setStatus(null);
    } catch {
      setError("Failed to stop");
    }
  };

  const handleReset = async () => {
    try {
      await resetEliteRun();
      stopPolls();
      setPhaseSafe("idle");
      setStatus(null);
      setCode("");
      setError(null);
    } catch {
      setError("Reset failed");
    }
  };

  const handleSendStk = async () => {
    if (!mpesaPhone.trim()) {
      setError("Enter your M-Pesa number");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const data = await initiateEliteProMpesa(mpesaPhone.trim());
      setPaymentId(data.payment_id);
      setAmountKes(data.amount_kes);
      setPhaseSafe("mpesa-waiting");
      if (payPollRef.current) clearInterval(payPollRef.current);
      payPollRef.current = setInterval(async () => {
        try {
          const s = await getEliteProPaymentStatus(data.payment_id);
          if (s.status === "success") {
            if (payPollRef.current) clearInterval(payPollRef.current);
            setPhaseSafe("payment-paid");
          } else if (s.status === "failed" || s.status === "cancelled") {
            if (payPollRef.current) clearInterval(payPollRef.current);
            setError(s.result_desc || "Payment failed or cancelled");
            setPhaseSafe("paused");
          }
        } catch {
          /* soft */
        }
      }, 3000);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to send STK Push");
    } finally {
      setBusy(false);
    }
  };

  const handleDownloadPro = async () => {
    if (!paymentId) {
      setError("No payment found");
      return;
    }
    setPhaseSafe("upgrading-pro");
    setProProgress(0);
    setBusy(true);
    for (const pct of [12, 28, 45, 62, 78, 90, 100]) {
      await new Promise((r) => setTimeout(r, 450));
      setProProgress(pct);
    }
    try {
      await activateElitePro(paymentId);
      setIsPro(true);
      setPhaseSafe("paused");
      startPolling();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to activate Elite Pro");
      setPhaseSafe("payment-paid");
    } finally {
      setBusy(false);
    }
  };

  if (checking) {
    return (
      <View style={[solid(), { borderRadius: 12, padding: 24, alignItems: "center", gap: 12 }]}>
        <ActivityIndicator color="#A855F7" />
        <Text style={{ color: mutedColor() }}>Checking robot status…</Text>
      </View>
    );
  }

  const profit = Number(status?.current_profit ?? 0);
  const target = Number(status?.target_profit ?? 0);
  const progress = Math.min(100, Math.max(0, Number(status?.progress_percent ?? 0)));

  return (
    <View style={[solid(), { borderRadius: 12, padding: 16, gap: 16 }]}>
      <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
        <View>
          <Text style={{ color: isDark() ? "#E9D5FF" : "#7E22CE", fontSize: 11, fontWeight: "700", letterSpacing: 1 }}>
            ELITE ROBOT {isPro ? "PRO" : ""}
          </Text>
          <Text style={{ color: c.text, fontSize: 20, fontWeight: "800" }}>{robotName}</Text>
        </View>
        <Pressable onPress={onResetToNormal} style={{ paddingHorizontal: 10, paddingVertical: 6, borderRadius: 8, borderWidth: 1, borderColor: isDark() ? "#3F3F46" : "#E2E8F0" }}>
          <Text style={{ color: mutedColor(), fontSize: 12 }}>Back to normal</Text>
        </Pressable>
      </View>

      {error ? <Text style={{ color: red(), fontSize: 13 }}>{error}</Text> : null}

      {(phase === "idle" || phase === "enter-code") && (
        <View style={{ gap: 12 }}>
          <Text style={{ color: mutedColor(), fontSize: 13 }}>
            Enter the configuration code from your Elite setup email to start the engine.
          </Text>
          <FieldLabel>Configuration code</FieldLabel>
          <TextInput
            value={code}
            onChangeText={setCode}
            autoCapitalize="characters"
            placeholder="ELITE-XXXX"
            placeholderTextColor={isDark() ? "#71717A" : "#94A3B8"}
            style={{
              borderWidth: 1,
              borderColor: isDark() ? "#3F3F46" : "#E2E8F0",
              borderRadius: 8,
              paddingHorizontal: 12,
              paddingVertical: 12,
              color: c.text,
              fontSize: 16,
              fontWeight: "700",
              letterSpacing: 1,
            }}
          />
          <Pressable
            disabled={busy}
            onPress={handleValidateAndStart}
            style={{
              backgroundColor: "#7C3AED",
              opacity: busy ? 0.6 : 1,
              borderRadius: 10,
              paddingVertical: 16,
              alignItems: "center",
            }}
          >
            <Text style={{ color: "#fff", fontWeight: "800", fontSize: 16 }}>
              {busy ? "Starting…" : "Validate & Start"}
            </Text>
          </Pressable>
        </View>
      )}

      {(phase === "running" || phase === "paused") && status && (
        <View style={{ gap: 14 }}>
          <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
            <Text style={{ color: mutedColor(), fontSize: 12 }}>Status</Text>
            <Text style={{ color: phase === "paused" ? "#F59E0B" : green(), fontWeight: "700" }}>
              {phase === "paused" ? "Paused" : "Running"}
            </Text>
          </View>
          <Text style={{ color: mutedColor(), fontSize: 12 }}>{status.status_message || "Engine active"}</Text>
          <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
            <View>
              <Text style={{ color: mutedColor(), fontSize: 11 }}>Current profit</Text>
              <Text style={{ color: profit >= 0 ? green() : red(), fontSize: 22, fontWeight: "800" }}>
                ${fmt(profit)}
              </Text>
            </View>
            <View style={{ alignItems: "flex-end" }}>
              <Text style={{ color: mutedColor(), fontSize: 11 }}>Target</Text>
              <Text style={{ color: c.text, fontSize: 18, fontWeight: "700" }}>${fmt(target)}</Text>
            </View>
          </View>
          <View style={{ height: 8, borderRadius: 99, backgroundColor: isDark() ? "#27272A" : "#E2E8F0", overflow: "hidden" }}>
            <View style={{ width: `${progress}%`, height: "100%", backgroundColor: "#A855F7" }} />
          </View>
          <Text style={{ color: mutedColor(), fontSize: 11 }}>
            Time remaining: {formatTime(Number(status.time_remaining_seconds || 0))}
          </Text>
          {status.market ? (
            <Text style={{ color: mutedColor(), fontSize: 12 }}>Market: {status.market}</Text>
          ) : null}

          <View style={{ flexDirection: "row", gap: 10 }}>
            <Pressable
              onPress={handleStop}
              style={{ flex: 1, backgroundColor: "#DC2626", borderRadius: 10, paddingVertical: 14, alignItems: "center" }}
            >
              <Text style={{ color: "#fff", fontWeight: "700" }}>Stop</Text>
            </Pressable>
            {phase === "paused" && !isPro && (
              <Pressable
                onPress={() => {
                  setError(null);
                  setPhaseSafe("mpesa-form");
                }}
                style={{ flex: 1, backgroundColor: "#7C3AED", borderRadius: 10, paddingVertical: 14, alignItems: "center" }}
              >
                <Text style={{ color: "#fff", fontWeight: "700" }}>Upgrade Pro</Text>
              </Pressable>
            )}
          </View>
        </View>
      )}

      {phase === "mpesa-form" && (
        <View style={{ gap: 12 }}>
          <Text style={{ color: mutedColor(), fontSize: 13 }}>
            Upgrade to Elite Pro via M-Pesa STK. Enter the phone number that will receive the prompt.
          </Text>
          <FieldLabel>M-Pesa phone</FieldLabel>
          <TextInput
            value={mpesaPhone}
            onChangeText={setMpesaPhone}
            keyboardType="phone-pad"
            placeholder="07XXXXXXXX"
            placeholderTextColor={isDark() ? "#71717A" : "#94A3B8"}
            style={{
              borderWidth: 1,
              borderColor: isDark() ? "#3F3F46" : "#E2E8F0",
              borderRadius: 8,
              paddingHorizontal: 12,
              paddingVertical: 12,
              color: c.text,
            }}
          />
          <Pressable
            disabled={busy}
            onPress={handleSendStk}
            style={{ backgroundColor: "#16A34A", opacity: busy ? 0.6 : 1, borderRadius: 10, paddingVertical: 14, alignItems: "center" }}
          >
            <Text style={{ color: "#fff", fontWeight: "800" }}>{busy ? "Sending…" : "Send STK Push"}</Text>
          </Pressable>
          <Pressable onPress={() => setPhaseSafe("paused")}>
            <Text style={{ color: mutedColor(), textAlign: "center" }}>Cancel</Text>
          </Pressable>
        </View>
      )}

      {phase === "mpesa-waiting" && (
        <View style={{ alignItems: "center", gap: 12, paddingVertical: 12 }}>
          <ActivityIndicator color="#16A34A" />
          <Text style={{ color: c.text, fontWeight: "700" }}>Waiting for M-Pesa payment…</Text>
          {amountKes != null && (
            <Text style={{ color: mutedColor() }}>Amount: KES {amountKes.toLocaleString()}</Text>
          )}
          <Text style={{ color: mutedColor(), fontSize: 12, textAlign: "center" }}>
            Enter your PIN on the phone. We will confirm once traderiserapp marks the payment paid.
          </Text>
        </View>
      )}

      {phase === "payment-paid" && (
        <View style={{ gap: 12, alignItems: "center" }}>
          <Text style={{ color: green(), fontWeight: "800", fontSize: 16 }}>Payment confirmed</Text>
          <Pressable
            onPress={handleDownloadPro}
            style={{ backgroundColor: "#7C3AED", borderRadius: 10, paddingVertical: 14, paddingHorizontal: 24, alignItems: "center" }}
          >
            <Text style={{ color: "#fff", fontWeight: "800" }}>Download Elite Pro</Text>
          </Pressable>
        </View>
      )}

      {phase === "upgrading-pro" && (
        <View style={{ gap: 10 }}>
          <Text style={{ color: c.text, fontWeight: "700" }}>Installing Elite Pro… {proProgress}%</Text>
          <View style={{ height: 8, borderRadius: 99, backgroundColor: isDark() ? "#27272A" : "#E2E8F0", overflow: "hidden" }}>
            <View style={{ width: `${proProgress}%`, height: "100%", backgroundColor: "#A855F7" }} />
          </View>
        </View>
      )}

      {phase === "finished" && (
        <View style={{ gap: 12 }}>
          <Text style={{ color: green(), fontSize: 18, fontWeight: "800" }}>Target reached</Text>
          <Text style={{ color: mutedColor() }}>
            Final profit: ${fmt(profit)} (target ${fmt(target)})
          </Text>
          <Pressable
            onPress={handleReset}
            style={{ backgroundColor: "#2563EB", borderRadius: 10, paddingVertical: 14, alignItems: "center" }}
          >
            <Text style={{ color: "#fff", fontWeight: "800" }}>Reset robot</Text>
          </Pressable>
        </View>
      )}
    </View>
  );
}
