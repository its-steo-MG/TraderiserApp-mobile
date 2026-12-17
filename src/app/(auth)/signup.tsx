import { useState } from "react";
import { Pressable, Text, View } from "react-native";
import { Link, router } from "expo-router";
import { Eye, EyeOff } from "lucide-react-native";
import { AuthShell } from "@/components/AuthShell";
import { AccountInfoCard, AccountTypeTabs } from "@/components/AccountInfoCard";
import { useAccounts, type LoginType } from "@/store/accounts";
import { GradientButton, Input } from "@/components/ui";
import { useAuth } from "@/store/auth";
import { c } from "@/theme";

export default function Signup() {
  const signUp = useAuth((a) => a.signUp);
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [showPass, setShowPass] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [type, setType] = useState<LoginType>("real");

  const accountType = type === "demo" ? "demo" : "standard";

  const submit = async () => {
    setError(null);
    if (!username.trim()) return setError("Choose a username");
    if (username.includes(" ") || username.trim().split(/\s+/).length > 1) {
      return setError("Username should only be 1 unique name (no spaces)");
    }
    if (!email.trim()) return setError("Email is required");
    if (!password) return setError("Password is required");
    if (password.length < 8) return setError("Password must be at least 8 characters");
    if (password !== confirm) return setError("Passwords do not match");

    setBusy(true);
    try {
      const result = await signUp({
        email,
        password,
        username,
        phone: phone.trim() || undefined,
        account_type: accountType,
        platform: "traderiser",
      });
      useAccounts.getState().setup(type);

      // Gate: never enter app until email OTP is verified
      if (result.needsEmailVerification) {
        router.replace("/verify-email");
      } else {
        router.replace("/dashboard");
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "Sign up failed");
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthShell>
      <Text style={{ color: "#fff", fontSize: 24, fontWeight: "700" }}>Sign Up</Text>
      <Text
        style={{
          color: "rgba(255,255,255,0.7)",
          marginTop: 4,
          marginBottom: 18,
        }}
      >
        {type === "real"
          ? "Open a Standard (live) account set"
          : "Open your free demo account"}
      </Text>

      <AccountTypeTabs value={type} onChange={setType} />
      <AccountInfoCard type={type} />

      <Input
        label="Username"
        value={username}
        onChangeText={setUsername}
        placeholder="johndoe"
        autoCapitalize="none"
        editable={!busy}
      />
      <Input
        label="Email"
        value={email}
        onChangeText={setEmail}
        placeholder="john@example.com"
        autoCapitalize="none"
        keyboardType="email-address"
        editable={!busy}
      />
      <Input
        label="Phone (optional)"
        value={phone}
        onChangeText={setPhone}
        placeholder="+2547..."
        keyboardType="phone-pad"
        editable={!busy}
      />
      <View>
        <Input
          label="Password"
          value={password}
          onChangeText={setPassword}
          placeholder="••••••••"
          secureTextEntry={!showPass}
          editable={!busy}
        />
        <Pressable
          onPress={() => setShowPass(!showPass)}
          style={{ position: "absolute", right: 12, top: 36 }}
        >
          {showPass ? (
            <EyeOff size={20} color="rgba(255,255,255,0.7)" />
          ) : (
            <Eye size={20} color="rgba(255,255,255,0.7)" />
          )}
        </Pressable>
      </View>
      <Input
        label="Confirm password"
        value={confirm}
        onChangeText={setConfirm}
        placeholder="••••••••"
        secureTextEntry
        editable={!busy}
      />

      {error && (
        <Text style={{ color: c.roseLight, marginBottom: 10 }}>{error}</Text>
      )}

      <GradientButton
        title={type === "real" ? "Create Standard Account" : "Create Demo Account"}
        onPress={submit}
        loading={busy}
        colors={[c.pink, c.purple]}
      />

      <Text
        style={{
          color: "rgba(255,255,255,0.55)",
          textAlign: "center",
          marginTop: 12,
          fontSize: 12,
        }}
      >
        You will verify this email with a 6-digit code before using the app.
      </Text>

      <Text
        style={{
          color: "rgba(255,255,255,0.7)",
          textAlign: "center",
          marginTop: 18,
        }}
      >
        Already have an account?{" "}
        <Link href="/login" style={{ color: c.blueLight, fontWeight: "600" }}>
          Log in
        </Link>
      </Text>
    </AuthShell>
  );
}
