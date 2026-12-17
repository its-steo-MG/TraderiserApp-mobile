import React from "react";
import { Redirect, Stack } from "expo-router";
import { View, KeyboardAvoidingView, Platform } from "react-native";
import { useAuth } from "@/store/auth";
import { Sidebar } from "@/components/Sidebar";
import { AppHeader } from "@/components/AppHeader";
import { c } from "@/theme";
let MpesaNotificationWatcher: React.ComponentType | null = null;
try { MpesaNotificationWatcher = require("@/components/MpesaNotificationWatcher").MpesaNotificationWatcher; } catch {}

const titles: Record<string, string> = {
  dashboard: "Dashboard",
  robots: "Robots",
  "wallet/index": "Wallet",
  profile: "Profile",
  about: "About this demo",
  trading: "Trading",
  "fx-pro-trading": "Pro-FX Trading",
  "fx-pro-robots": "Pro-Robots",
  "copy-trading/index": "Copy Trading",
  "copy-trading/become-trader": "Become a Trader",
  customercare: "Customer Care",
  kyc: "KYC Verification",
  "wallet/transactions": "Transactions",
  terms: "Terms",
};

export default function AppLayout() {
  const user = useAuth((a) => a.user);
  const suspension = useAuth((a) => a.suspension);
  const needsEmailVerification = useAuth((a) => a.needsEmailVerification);
  const isFullyAuthenticated = useAuth((a) => a.isFullyAuthenticated);

  if (suspension || user?.is_suspended) return <Redirect href="/suspended" />;
  if (!user) return <Redirect href="/login" />;
  // Email OTP gate — block entire app until verified
  if (needsEmailVerification() || !isFullyAuthenticated()) {
    return <Redirect href="/verify-email" />;
  }
  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : "height"}>
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <Stack
        screenOptions={({ route }) => ({
          header: () => <AppHeader title={titles[route.name] ?? ""} />,
          contentStyle: { backgroundColor: c.bg },
          animation: "fade",
        })}
      >
        <Stack.Screen name="digits-trading" options={{ headerShown: false }} />
        <Stack.Screen name="mt5" options={{ headerShown: false }} />
      </Stack>
      <Sidebar />
      {MpesaNotificationWatcher ? <MpesaNotificationWatcher /> : null}
    </View>
    </KeyboardAvoidingView>
  );
}
