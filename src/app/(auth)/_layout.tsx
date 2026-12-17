import { Redirect, Stack } from "expo-router";
import { useAuth } from "@/store/auth";

/**
 * Auth stack gate:
 * - Fully authenticated (email verified, not suspended) → app dashboard
 * - Has session but email not verified → stay on auth stack (verify-email)
 * - Suspended → suspended screen
 * - No user → show login/signup/verify
 */
export default function AuthLayout() {
  const user = useAuth((a) => a.user);
  const suspension = useAuth((a) => a.suspension);
  const isFullyAuthenticated = useAuth((a) => a.isFullyAuthenticated);

  if (suspension || user?.is_suspended) {
    return <Redirect href="/suspended" />;
  }

  // Only leave auth stack when email is verified
  if (isFullyAuthenticated()) {
    return <Redirect href="/dashboard" />;
  }

  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: "#000" },
      }}
    />
  );
}
