import { Redirect } from "expo-router";
import { useAuth } from "@/store/auth";

/**
 * Root redirect with email-verification gate.
 */
export default function Index() {
  const user = useAuth((a) => a.user);
  const suspension = useAuth((a) => a.suspension);
  const needsEmailVerification = useAuth((a) => a.needsEmailVerification);
  const isFullyAuthenticated = useAuth((a) => a.isFullyAuthenticated);

  if (suspension || user?.is_suspended) {
    return <Redirect href="/suspended" />;
  }

  if (needsEmailVerification()) {
    return <Redirect href="/verify-email" />;
  }

  if (isFullyAuthenticated()) {
    return <Redirect href="/dashboard" />;
  }

  return <Redirect href="/login" />;
}
