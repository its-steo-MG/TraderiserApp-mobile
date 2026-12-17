import { create } from "zustand";
import { api } from "@/lib/api";

export type AccountType = "standard" | "pro-fx" | "mt5" | "demo" | "mt5-demo" | "deriv" | "deriv-demo";
export type LoginType = "real" | "demo";

export type Account = {
  id: number;
  account_type: AccountType;
  platform: string;
  balance?: string | number;
};

type AccountsState = {
  accounts: Account[];
  activeId: number | null;
  loginType: LoginType;
  loading: boolean;
  fetchAccounts: () => Promise<void>;
  setActive: (id: number) => void;
  switchTo: (id: number) => string | null;
  setup: (loginType: LoginType) => void;
};

export const isDemoType = (t?: string) => t === "demo" || t === "mt5-demo" || t === "deriv-demo";

export const startBalanceFor = (t?: string) => (t === "pro-fx" || t === "mt5" || t === "mt5-demo" ? 10000 : 10000);

export const LOGIN_ACCOUNTS: Record<LoginType, AccountType[]> = {
  real: ["standard", "pro-fx", "mt5"],
  demo: ["demo", "mt5-demo"],
};

export function accountLabel(a: Pick<Account, "platform" | "account_type">) {
  const t = a.account_type.charAt(0).toUpperCase() + a.account_type.slice(1);
  return `${a.platform === "mt5" ? "MT5" : "Traderiser"} - ${t}`;
}

/**
 * Picks the account that should be active for this login. A demo login must always
 * trade on a demo account (never the real balance), and a real login on a real one.
 * Keeps the current choice when it already fits the login type.
 */
export function pickActiveId(accounts: Account[], loginType: LoginType, currentId?: number | null): number | null {
  const fits = (a: Account) => (loginType === "demo" ? isDemoType(a.account_type) : !isDemoType(a.account_type));
  const current = accounts.find((a) => a.id === currentId);
  if (current && fits(current)) return current.id;
  const preferred = loginType === "demo" ? "demo" : "standard";
  return (accounts.find((a) => a.account_type === preferred) ?? accounts.find(fits) ?? accounts[0])?.id ?? null;
}

export function useDisplayedAccounts() {
  const accounts = useAccounts((s) => s.accounts);
  const loginType = useAccounts((s) => s.loginType);
  const allowed = LOGIN_ACCOUNTS[loginType] || [];
  return accounts.filter((a) => allowed.includes(a.account_type as AccountType));
}

export function useAccountBalance() {
  return useAccounts((s) => {
    const active = s.accounts.find((a) => a.id === s.activeId);
    return Number(active?.balance) || 0;
  });
}

/** Non-hook balance of the currently active account (safe to call from engines). */
export function activeBalance(): number {
  const s = useAccounts.getState();
  const active = s.accounts.find((a) => a.id === s.activeId);
  return Number(active?.balance) || 0;
}

export const useAccounts = create<AccountsState>((set, get) => ({
  accounts: [],
  activeId: null,
  loginType: "real",
  loading: false,

  setup(loginType) {
    const { accounts, activeId } = get();
    set({ loginType, activeId: accounts.length ? pickActiveId(accounts, loginType, activeId) : activeId });
  },

  async fetchAccounts() {
    set({ loading: true });
    try {
      const data = await api.get<{ user?: { accounts?: Account[] }; accounts?: Account[] }>("/api/accounts/account/");
      const accounts = data.user?.accounts || data.accounts || [];
      const activeId = pickActiveId(accounts, get().loginType, get().activeId);
      set({ accounts, activeId, loading: false });
    } catch {
      set({ loading: false });
    }
  },

  setActive(id) {
    set({ activeId: id });
    try { require("./wallet").useWallet.getState().fetchWallets?.(); } catch {}
  },

  switchTo(id: number) {
    const exists = get().accounts.some((a) => a.id === id);
    if (!exists) return "Account not found";
    set({ activeId: id });
    // re-pick the wallet balance for the newly active account
    try { require("./wallet").useWallet.getState().fetchWallets?.(); } catch {}
    return null;
  },
}));

export function useActiveAccount() {
  return useAccounts((s) => s.accounts.find((a) => a.id === s.activeId) ?? null);
}

/** Balance of a specific account by id (reads the real backend balance for that account). */
export function useBalanceFor(id: number) {
  return useAccounts((s) => {
    const acc = s.accounts.find((a) => a.id === id);
    return Number(acc?.balance) || 0;
  });
}
