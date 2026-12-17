import { useEffect, useRef, useState } from "react";
import { Pressable, Text, TextInput, View } from "react-native";
import { router } from "expo-router";
import { AuthShell } from "@/components/AuthShell";
import { GradientButton } from "@/components/ui";
import { useAuth } from "@/store/auth";
import { c } from "@/theme";

/**
 * Email OTP gate — user cannot reach the app until is_email_verified is true.
 * Reached after signup or login when the account is not yet verified.
 */
export default function VerifyEmail() {
  const user = useAuth((a) => a.user);
  const pendingEmail = useAuth((a) => a.pendingEmail);
  const verifyEmailOtp = useAuth((a) => a.verifyEmailOtp);
  const resendEmailOtp = useAuth((a) => a.resendEmailOtp);
  const signOut = useAuth((a) => a.signOut);

  const email =
    pendingEmail || user?.email || "";

  const [otp, setOtp] = useState(["", "", "", "", "", ""]);
  const [secondsLeft, setSecondsLeft] = useState(60);
  const [canResend, setCanResend] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const otpRefs = useRef<Array<TextInput | null>>([]);

  useEffect(() => {
    // No session / nothing to verify → login
    if (!email) {
      router.replace("/login");
    }
  }, [email]);

  useEffect(() => {
    if (secondsLeft <= 0) {
      setCanResend(true);
      return;
    }
    const t = setTimeout(() => setSecondsLeft((s) => s - 1), 1000);
    return () => clearTimeout(t);
  }, [secondsLeft]);

  const handleOtpChange = (idx: number, val: string) => {
    if (!/^\d?$/.test(val)) return;
    const next = [...otp];
    next[idx] = val;
    setOtp(next);
    if (val && idx < 5) otpRefs.current[idx + 1]?.focus();
  };

  const handleOtpKey = (idx: number, key: string) => {
    if (key === "Backspace" && !otp[idx] && idx > 0) {
      otpRefs.current[idx - 1]?.focus();
    }
  };

  const verify = async () => {
    const code = otp.join("");
    if (code.length !== 6) {
      setError("Please enter the 6-digit code");
      return;
    }
    setError(null);
    setBusy(true);
    try {
      await verifyEmailOtp(email, code);
      router.replace("/dashboard");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Invalid or expired code");
    } finally {
      setBusy(false);
    }
  };

  const resend = async () => {
    setBusy(true);
    setError(null);
    try {
      await resendEmailOtp(email);
      setOtp(["", "", "", "", "", ""]);
      setSecondsLeft(60);
      setCanResend(false);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not resend code");
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthShell>
      <Text style={{ color: "#fff", fontSize: 24, fontWeight: "700" }}>
        Verify Your Email
      </Text>
      <Text
        style={{
          color: "rgba(255,255,255,0.7)",
          marginTop: 8,
          marginBottom: 22,
          textAlign: "center",
          lineHeight: 20,
        }}
      >
        Enter the 6-digit code we sent to{"\n"}
        <Text style={{ color: "#fff", fontWeight: "600" }}>{email}</Text>
        {"\n\n"}
        You cannot use the app until your email is verified.
      </Text>

      <View
        style={{
          flexDirection: "row",
          justifyContent: "center",
          gap: 8,
          marginBottom: 18,
        }}
      >
        {otp.map((digit, i) => (
          <TextInput
            key={i}
            ref={(el) => {
              otpRefs.current[i] = el;
            }}
            value={digit}
            onChangeText={(v) => handleOtpChange(i, v)}
            onKeyPress={({ nativeEvent }) => handleOtpKey(i, nativeEvent.key)}
            keyboardType="number-pad"
            maxLength={1}
            editable={!busy}
            style={{
              width: 44,
              height: 52,
              borderRadius: 12,
              backgroundColor: "rgba(255,255,255,0.08)",
              borderWidth: 1,
              borderColor: "rgba(255,255,255,0.18)",
              color: "#fff",
              fontSize: 20,
              fontWeight: "700",
              textAlign: "center",
            }}
          />
        ))}
      </View>

      {error ? (
        <Text
          style={{
            color: c.roseLight,
            marginBottom: 10,
            textAlign: "center",
          }}
        >
          {error}
        </Text>
      ) : null}

      <GradientButton
        title="Verify & Continue"
        onPress={verify}
        loading={busy}
        colors={[c.pink, c.purple]}
      />

      <Text
        style={{
          color: "rgba(255,255,255,0.7)",
          textAlign: "center",
          marginTop: 16,
        }}
      >
        {canResend ? (
          <Text
            onPress={resend}
            style={{ color: c.blueLight, fontWeight: "600" }}
          >
            Resend code
          </Text>
        ) : (
          <>Resend available in {secondsLeft}s</>
        )}
      </Text>

      <Pressable
        onPress={async () => {
          await signOut();
          router.replace("/login");
        }}
        style={{ marginTop: 20, alignItems: "center" }}
      >
        <Text style={{ color: "rgba(255,255,255,0.55)" }}>
          Use a different account
        </Text>
      </Pressable>
    </AuthShell>
  );
}
