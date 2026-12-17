import { create } from "zustand";
import { api } from "@/lib/api";
import { secureStorage } from "@/lib/secureStorage";

export type SuspensionDetails = {
  type: "temporary" | "permanent";
  reason: string;
  until?: string | null;
  evidenceStatus?: string;
  appealAvailable?: boolean;
};

export type User = {
  id: number;
  username: string;
  email: string;
  phone?: string;
  is_sashi?: boolean;
  is_email_verified?: boolean;
  kyc_status?: string;
  referral_code?: string;
  is_suspended?: boolean;
  suspension_type?: string;
  suspension_reason?: string;
  suspended_until?: string | null;
  accounts?: any[];
};

type SignInResult = {
  suspended: boolean;
  needsEmailVerification: boolean;
};

type AuthState = {
  hydrated: boolean;
  user: User | null;
  suspension: SuspensionDetails | null;
  /** Pending email waiting for OTP (signup/login gate) */
  pendingEmail: string | null;
  hydrate: () => Promise<void>;
  signIn: (
    email: string,
    password: string,
    accountType?: string
  ) => Promise<SignInResult>;
  signUp: (data: {
    email: string;
    password: string;
    username: string;
    phone?: string;
    referral_code?: string;
    account_type?: string;
    platform?: string;
  }) => Promise<{ needsEmailVerification: boolean }>;
  verifyEmailOtp: (email: string, otp: string) => Promise<void>;
  resendEmailOtp: (email: string) => Promise<void>;
  requestPasswordReset: (email: string) => Promise<void>;
  verifyPasswordResetOtp: (email: string, otp: string) => Promise<void>;
  confirmPasswordReset: (data: {
    email: string;
    otp: string;
    new_password: string;
    confirm_password: string;
  }) => Promise<void>;
  signOut: () => Promise<void>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
  setSuspension: (s: SuspensionDetails | null) => void;
  /** True only when session exists AND email is verified AND not suspended */
  isFullyAuthenticated: () => boolean;
  needsEmailVerification: () => boolean;
};

function applySession(
  data: {
    access: string;
    refresh?: string;
    user: User;
    active_account?: { id?: number; account_type?: string };
  },
  preferredAccountType?: string
) {
  return (async () => {
    await secureStorage.setAccess(data.access);
    if (data.refresh) await secureStorage.setRefresh(data.refresh);

    const { useAccounts, pickActiveId } = require("./accounts");
    // The account type the user picked on the login screen wins; the backend's
    // active_account is only used when no choice was made.
    const returnedType =
      preferredAccountType || data.active_account?.account_type || "standard";
    const isDemo =
      returnedType === "demo" ||
      returnedType === "mt5-demo" ||
      returnedType === "deriv-demo";

    useAccounts.getState().setup(isDemo ? "demo" : "real");

    if (data.user?.accounts?.length) {
      useAccounts.setState({
        accounts: data.user.accounts,
        activeId: pickActiveId(
          data.user.accounts,
          isDemo ? "demo" : "real",
          data.active_account?.id ?? null
        ),
        loginType: isDemo ? "demo" : "real",
      });
    } else {
      await useAccounts.getState().fetchAccounts();
    }

    try {
      const { useWallet } = require("./wallet");
      await useWallet.getState().fetchWallets?.();
    } catch {
      /* optional */
    }
  })();
}

export const useAuth = create<AuthState>((set, get) => ({
  hydrated: false,
  user: null,
  suspension: null,
  pendingEmail: null,

  setSuspension(s) {
    set({ suspension: s });
  },

  isFullyAuthenticated() {
    const { user, suspension } = get();
    if (!user) return false;
    if (suspension) return false;
    if (user.is_suspended) return false;
    // Gate: email must be verified
    if (!user.is_email_verified) return false;
    return true;
  },

  needsEmailVerification() {
    const { user, pendingEmail } = get();
    if (pendingEmail) return true;
    if (user && !user.is_email_verified) return true;
    return false;
  },

  async hydrate() {
    const token = await secureStorage.getAccess();
    if (!token) {
      set({ hydrated: true, user: null, pendingEmail: null });
      return;
    }
    try {
      const data = await api.get<{ user: User; active_account?: any }>(
        "/api/accounts/account/"
      );
      const user = data.user;
      const pendingEmail =
        user && !user.is_email_verified ? user.email : null;

      let suspension: SuspensionDetails | null = null;
      if (user?.is_suspended) {
        suspension = {
          type:
            user.suspension_type === "temporary" ? "temporary" : "permanent",
          reason: user.suspension_reason || "Account suspended",
          until: user.suspended_until,
        };
      }

      set({ user, hydrated: true, pendingEmail, suspension });
    } catch {
      await secureStorage.clear();
      set({
        user: null,
        hydrated: true,
        suspension: null,
        pendingEmail: null,
      });
    }
  },

  async signIn(email, password, accountType = "standard") {
    const data = await api.post<{
      access: string;
      refresh: string;
      user: User;
      active_account?: { id?: number; account_type?: string };
      suspension?: {
        code: string;
        details: {
          reason?: string;
          until?: string | null;
          evidence_status?: string;
          appeal_available?: boolean;
        };
      };
    }>("/api/accounts/login/", {
      email: email.trim().toLowerCase(),
      password,
      account_type: accountType === "deriv" ? "standard" : accountType,
      platform: "traderiser",
    });

    if (data.suspension) {
      const details: SuspensionDetails = {
        type: data.suspension.code?.includes("temporary")
          ? "temporary"
          : "permanent",
        reason:
          data.suspension.details?.reason || "Your account has been suspended",
        until: data.suspension.details?.until,
        evidenceStatus:
          data.suspension.details?.evidence_status || "no_evidence",
        appealAvailable: !!data.suspension.details?.appeal_available,
      };
      await secureStorage.setAccess(data.access);
      if (data.refresh) await secureStorage.setRefresh(data.refresh);
      set({ user: data.user, suspension: details, pendingEmail: null });
      return { suspended: true, needsEmailVerification: false };
    }

    await applySession(data, accountType);

    const needsVerify = !data.user?.is_email_verified;
    set({
      user: data.user,
      suspension: null,
      pendingEmail: needsVerify
        ? data.user.email || email.trim().toLowerCase()
        : null,
    });

    // Auto-send OTP when logging into an unverified account
    if (needsVerify) {
      try {
        await api.post("/api/accounts/resend-otp/", {
          email: (data.user.email || email).trim().toLowerCase(),
        });
      } catch {
        /* user can resend on verify screen */
      }
    }

    return {
      suspended: false,
      needsEmailVerification: needsVerify,
    };
  },

  async signUp(payload) {
    const accountType = payload.account_type || "standard";
    const email = payload.email.trim().toLowerCase();

    const data = await api.post<{
      access: string;
      refresh: string;
      user: User;
      active_account?: { id?: number; account_type?: string };
    }>("/api/accounts/signup/", {
      email,
      username: payload.username.trim(),
      password: payload.password,
      phone: payload.phone || "",
      referral_code: payload.referral_code || "",
      account_type: accountType === "deriv" ? "standard" : accountType,
      platform: payload.platform || "traderiser",
    });

    // Store session so verify-email / account APIs work, but mark pending OTP
    await applySession(data, accountType);

    const needsVerify = !data.user?.is_email_verified;
    set({
      user: data.user,
      suspension: null,
      pendingEmail: needsVerify ? email : null,
    });

    // Always send OTP after signup (gate)
    try {
      await api.post("/api/accounts/resend-otp/", { email });
    } catch {
      /* verify screen can resend */
    }

    return { needsEmailVerification: needsVerify };
  },

  async verifyEmailOtp(email, otp) {
    await api.post("/api/accounts/verify-email/", {
      email: email.trim().toLowerCase(),
      otp: String(otp).trim(),
    });

    // Refresh user — is_email_verified should now be true
    try {
      const data = await api.get<{ user: User }>("/api/accounts/account/");
      set({
        user: { ...data.user, is_email_verified: true },
        pendingEmail: null,
      });
    } catch {
      // Optimistic mark if account endpoint fails
      const user = get().user;
      if (user) {
        set({
          user: { ...user, is_email_verified: true },
          pendingEmail: null,
        });
      } else {
        set({ pendingEmail: null });
      }
    }
  },

  async resendEmailOtp(email) {
    await api.post("/api/accounts/resend-otp/", {
      email: email.trim().toLowerCase(),
    });
  },

  async requestPasswordReset(email) {
    await api.post("/api/accounts/password-reset/", {
      email: email.trim().toLowerCase(),
    });
  },

  async verifyPasswordResetOtp(email, otp) {
    await api.post("/api/accounts/password-reset/verify/", {
      email: email.trim().toLowerCase(),
      otp: String(otp).trim(),
    });
  },

  async confirmPasswordReset(data) {
    await api.post("/api/accounts/password-reset/confirm/", {
      email: data.email.trim().toLowerCase(),
      otp: String(data.otp).trim(),
      new_password: data.new_password,
      confirm_password: data.confirm_password,
    });
  },

  async signOut() {
    await secureStorage.clear();
    set({ user: null, suspension: null, pendingEmail: null });
    try {
      const { useAccounts } = require("./accounts");
      useAccounts.setState({ accounts: [], activeId: null });
    } catch {}
  },

  async logout() {
    await get().signOut();
  },

  async refreshUser() {
    try {
      const data = await api.get<{ user: User }>("/api/accounts/account/");
      const user = data.user;
      set({
        user,
        pendingEmail: user && !user.is_email_verified ? user.email : null,
      });
    } catch {}
  },
}));
