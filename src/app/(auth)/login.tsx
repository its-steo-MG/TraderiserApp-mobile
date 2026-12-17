import { useEffect, useRef, useState } from "react";
import { Modal, Pressable, Text, TextInput, View } from "react-native";
import { Link, router } from "expo-router";
import { Eye, EyeOff } from "lucide-react-native";
import { AuthShell } from "@/components/AuthShell";
import { AccountInfoCard, AccountTypeTabs } from "@/components/AccountInfoCard";
import { type LoginType } from "@/store/accounts";
import { GradientButton, Input } from "@/components/ui";
import { useAuth } from "@/store/auth";
import { c } from "@/theme";

export default function Login() {
  const {
    signIn,
    requestPasswordReset,
    verifyPasswordResetOtp,
    confirmPasswordReset,
  } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [type, setType] = useState<LoginType>("real");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  // Password reset (matches PWA 4-digit flow)
  const [showReset, setShowReset] = useState(false);
  const [resetStep, setResetStep] = useState<"email" | "otp" | "newPassword">(
    "email"
  );
  const [resetEmail, setResetEmail] = useState("");
  const [otp, setOtp] = useState(["", "", "", ""]);
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [secondsLeft, setSecondsLeft] = useState(60);
  const [canResend, setCanResend] = useState(false);
  const otpRefs = useRef<Array<TextInput | null>>([]);

  const accountType = type === "demo" ? "demo" : "standard";

  useEffect(() => {
    if (resetStep !== "otp" || secondsLeft <= 0) {
      if (secondsLeft === 0) setCanResend(true);
      return;
    }
    const t = setTimeout(() => setSecondsLeft((s) => s - 1), 1000);
    return () => clearTimeout(t);
  }, [resetStep, secondsLeft]);

  const runLogin = async () => {
    setError(null);
    if (!email.trim() || !password) {
      setError("Please fill in all fields");
      return;
    }
    setBusy(true);
    try {
      const result = await signIn(email, password, accountType);
      if (result.suspended) {
        router.replace("/suspended");
        return;
      }
      // Gate: unverified email must complete OTP before the app
      if (result.needsEmailVerification) {
        router.replace("/verify-email");
        return;
      }
      router.replace("/dashboard");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Login failed");
    } finally {
      setBusy(false);
    }
  };

  const startReset = async () => {
    if (!resetEmail.trim()) {
      setError("Enter your email");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await requestPasswordReset(resetEmail);
      setResetStep("otp");
      setSecondsLeft(60);
      setCanResend(false);
      setOtp(["", "", "", ""]);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to send code");
    } finally {
      setBusy(false);
    }
  };

  const resendOtp = async () => {
    setBusy(true);
    setError(null);
    try {
      await requestPasswordReset(resetEmail);
      setOtp(["", "", "", ""]);
      setSecondsLeft(60);
      setCanResend(false);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Resend failed");
    } finally {
      setBusy(false);
    }
  };

  const verifyOtp = async () => {
    const code = otp.join("");
    if (code.length !== 4) {
      setError("Enter 4-digit code");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await verifyPasswordResetOtp(resetEmail, code);
      setResetStep("newPassword");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Invalid code");
    } finally {
      setBusy(false);
    }
  };

  const finishReset = async () => {
    if (newPassword !== confirmPassword) {
      setError("Passwords do not match");
      return;
    }
    if (newPassword.length < 8) {
      setError("Password must be 8+ characters");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await confirmPasswordReset({
        email: resetEmail,
        otp: otp.join(""),
        new_password: newPassword,
        confirm_password: confirmPassword,
      });
      setShowReset(false);
      setResetStep("email");
      setOtp(["", "", "", ""]);
      setNewPassword("");
      setConfirmPassword("");
      setError(null);
      setPassword("");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Reset failed");
    } finally {
      setBusy(false);
    }
  };

  const handleOtpChange = (idx: number, val: string) => {
    if (!/^\d?$/.test(val)) return;
    const next = [...otp];
    next[idx] = val;
    setOtp(next);
    if (val && idx < 3) otpRefs.current[idx + 1]?.focus();
  };

  return (
    <AuthShell>
      <Text style={{ color: "#fff", fontSize: 24, fontWeight: "700" }}>Log In</Text>
      <Text
        style={{
          color: "rgba(255,255,255,0.7)",
          marginTop: 4,
          marginBottom: 18,
        }}
      >
        Choose your trading journey
      </Text>

      <AccountTypeTabs value={type} onChange={setType} />
      <AccountInfoCard type={type} />

      <Input
        label="Email"
        value={email}
        onChangeText={setEmail}
        placeholder="john@example.com"
        autoCapitalize="none"
        keyboardType="email-address"
        autoComplete="email"
        editable={!busy}
      />
      <View>
        <Input
          label="Password"
          value={password}
          onChangeText={setPassword}
          placeholder="••••••••"
          secureTextEntry={!show}
          editable={!busy}
        />
        <Pressable
          onPress={() => setShow(!show)}
          style={{ position: "absolute", right: 12, top: 36 }}
        >
          {show ? (
            <EyeOff size={20} color="rgba(255,255,255,0.7)" />
          ) : (
            <Eye size={20} color="rgba(255,255,255,0.7)" />
          )}
        </Pressable>
      </View>

      <Pressable
        onPress={() => {
          setResetEmail(email);
          setShowReset(true);
          setResetStep("email");
          setError(null);
        }}
        style={{ alignSelf: "flex-end", marginBottom: 12 }}
      >
        <Text style={{ color: c.blueLight, fontWeight: "600", fontSize: 13 }}>
          Forgot password?
        </Text>
      </Pressable>

      {error && !showReset && (
        <Text style={{ color: c.roseLight, marginBottom: 10 }}>{error}</Text>
      )}

      <GradientButton
        title="Log In"
        onPress={runLogin}
        loading={busy}
        colors={[c.blue, c.blue]}
      />

      <Text
        style={{
          color: "rgba(255,255,255,0.7)",
          textAlign: "center",
          marginTop: 18,
        }}
      >
        Don't have an account?{" "}
        <Link href="/signup" style={{ color: c.blueLight, fontWeight: "600" }}>
          Sign up
        </Link>
      </Text>

      <Modal visible={showReset} animationType="slide" transparent>
        <View
          style={{
            flex: 1,
            backgroundColor: "rgba(0,0,0,0.75)",
            justifyContent: "center",
            padding: 24,
          }}
        >
          <View
            style={{
              backgroundColor: "#121214",
              borderRadius: 20,
              padding: 22,
              borderWidth: 1,
              borderColor: "rgba(255,255,255,0.1)",
            }}
          >
            <Text
              style={{
                color: "#fff",
                fontSize: 20,
                fontWeight: "700",
                marginBottom: 8,
              }}
            >
              {resetStep === "email"
                ? "Reset Password"
                : resetStep === "otp"
                  ? "Enter Code"
                  : "New Password"}
            </Text>
            <Text
              style={{
                color: "rgba(255,255,255,0.65)",
                marginBottom: 16,
                fontSize: 13,
              }}
            >
              {resetStep === "email"
                ? "We'll send a 4-digit code to your email."
                : resetStep === "otp"
                  ? `Code sent to ${resetEmail}`
                  : "Choose a new password (min 8 characters)."}
            </Text>

            {resetStep === "email" && (
              <Input
                label="Email"
                value={resetEmail}
                onChangeText={setResetEmail}
                placeholder="john@example.com"
                autoCapitalize="none"
                keyboardType="email-address"
                editable={!busy}
              />
            )}

            {resetStep === "otp" && (
              <View
                style={{
                  flexDirection: "row",
                  justifyContent: "center",
                  gap: 10,
                  marginBottom: 16,
                }}
              >
                {otp.map((d, i) => (
                  <TextInput
                    key={i}
                    ref={(el) => {
                      otpRefs.current[i] = el;
                    }}
                    value={d}
                    onChangeText={(v) => handleOtpChange(i, v)}
                    keyboardType="number-pad"
                    maxLength={1}
                    editable={!busy}
                    style={{
                      width: 48,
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
            )}

            {resetStep === "newPassword" && (
              <>
                <Input
                  label="New password"
                  value={newPassword}
                  onChangeText={setNewPassword}
                  placeholder="••••••••"
                  secureTextEntry
                  editable={!busy}
                />
                <Input
                  label="Confirm password"
                  value={confirmPassword}
                  onChangeText={setConfirmPassword}
                  placeholder="••••••••"
                  secureTextEntry
                  editable={!busy}
                />
              </>
            )}

            {error && (
              <Text style={{ color: c.roseLight, marginBottom: 10 }}>{error}</Text>
            )}

            <GradientButton
              title={
                resetStep === "email"
                  ? "Send Code"
                  : resetStep === "otp"
                    ? "Verify Code"
                    : "Update Password"
              }
              onPress={
                resetStep === "email"
                  ? startReset
                  : resetStep === "otp"
                    ? verifyOtp
                    : finishReset
              }
              loading={busy}
              colors={[c.blue, c.blue]}
            />

            {resetStep === "otp" && (
              <Text
                style={{
                  color: "rgba(255,255,255,0.7)",
                  textAlign: "center",
                  marginTop: 14,
                }}
              >
                {canResend ? (
                  <Text
                    onPress={resendOtp}
                    style={{ color: c.blueLight, fontWeight: "600" }}
                  >
                    Resend code
                  </Text>
                ) : (
                  <>Resend available in {secondsLeft}s</>
                )}
              </Text>
            )}

            <Pressable
              onPress={() => {
                setShowReset(false);
                setError(null);
                setResetStep("email");
              }}
              style={{ marginTop: 16, alignItems: "center" }}
            >
              <Text style={{ color: "rgba(255,255,255,0.55)" }}>Cancel</Text>
            </Pressable>
          </View>
        </View>
      </Modal>
    </AuthShell>
  );
}
