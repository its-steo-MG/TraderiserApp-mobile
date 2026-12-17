import { create } from "zustand";
import { api } from "@/lib/api";

export type Wallet = {
  id: number;
  balance: string;
  currency: string;
  account_type?: string;
  account?: number;
};

export type Transaction = {
  id: number;
  transaction_type: string;
  amount: string;
  currency: string;
  status: string;
  description?: string;
  created_at: string;
  reference_id?: string;
  checkout_request_id?: string | null;
  converted_amount?: string | number;
};

export type LedgerEntry = {
  id: string;
  type: string;
  amount: number;
  description: string;
  at: number;
};

type WalletState = {
  wallets: Wallet[];
  transactions: Transaction[];
  loading: boolean;
  /** Primary display balance – always kept in sync with backend when possible */
  balance: number;
  ledger: LedgerEntry[];
  fetchWallets: () => Promise<void>;
  fetchTransactions: () => Promise<void>;
  /** Force refresh wallets + transactions (call after every trade) */
  refresh: () => Promise<void>;
  deposit: (amount: number, phone: string, accountType?: string) => Promise<{ message: string; checkout_request_id?: string }>;
  requestWithdrawalOtp: (amount: number, accountType?: string) => Promise<void>;
  confirmWithdrawal: (code: string, transactionId: string | number) => Promise<void>;
  saveMpesaNumber: (phone: string) => Promise<void>;
  getMpesaNumber: () => Promise<string>;
  initiateTransfer: (sender: string, recipient: string, amount: number) => Promise<{ transaction_id?: string; message?: string }>;
  verifyTransfer: (transactionId: string, otp: string) => Promise<void>;
  // Local-only helpers for pure offline / FX demo simulator
  reset: (amount?: number) => void;
  topUp: (amount: number) => void;
  adjust: (amount: number) => void;
};

const isDemoWallet = (t?: string) => t === "demo" || t === "mt5-demo" || t === "deriv-demo";

function syncCompat(wallets: Wallet[], transactions: Transaction[]) {
  // The top-level balance follows the active account: a demo login shows the demo
  // wallet, a real login the real one. Never fall back to a wallet of the other kind.
  let active: { id?: number; account_type?: string } | undefined;
  let demoLogin = false;
  try {
    const { useAccounts } = require("./accounts");
    const st = useAccounts.getState();
    active = st.accounts.find((a: { id: number }) => a.id === st.activeId);
    demoLogin = st.loginType === "demo";
  } catch {}
  const wantDemo = active ? isDemoWallet(active.account_type) : demoLogin;
  const primary =
    (active && wallets.find((w) => w.account === active!.id)) ||
    (active && wallets.find((w) => w.account_type === active!.account_type)) ||
    wallets.find((w) => (wantDemo ? w.account_type === "demo" : w.account_type === "standard")) ||
    wallets.find((w) => isDemoWallet(w.account_type) === wantDemo);
  const balance = Number(primary?.balance) || 0;
  const ledger: LedgerEntry[] = transactions.map((t) => ({
    id: String(t.id),
    type: t.transaction_type,
    amount: Number(t.amount) || 0,
    description: t.description || t.transaction_type,
    at: new Date(t.created_at).getTime(),
  }));
  return { balance, ledger };
}

export const useWallet = create<WalletState>((set, get) => ({
  wallets: [],
  transactions: [],
  loading: false,
  balance: 0,
  ledger: [],

  async fetchWallets() {
    set({ loading: true });
    try {
      const data = await api.get<{ wallets?: Wallet[]; results?: Wallet[] } | Wallet[]>(
        "/api/wallet/wallets/"
      );
      let list: Wallet[] = [];
      if (Array.isArray(data)) list = data;
      else if (data && typeof data === "object") {
        list = data.wallets || data.results || [];
      }
      const compat = syncCompat(list, get().transactions);
      set({ wallets: list, loading: false, ...compat });
    } catch {
      set({ wallets: [], loading: false });
    }
  },

  async fetchTransactions() {
    try {
      const data = await api.get<Transaction[] | { results?: Transaction[] }>(
        "/api/wallet/transactions/"
      );
      const list = Array.isArray(data) ? data : data?.results ?? [];
      const compat = syncCompat(get().wallets, list);
      set({ transactions: list, ...compat });
    } catch {
      set({ transactions: [], ledger: [] });
    }
  },

  async refresh() {
    await Promise.all([get().fetchWallets(), get().fetchTransactions()]);
  },

  async deposit(amount, phone, accountType = "standard") {
    const res = await api.post<{ message: string; checkout_request_id?: string }>(
      "/api/wallet/deposit/",
      {
        amount,
        mpesa_phone: phone,
        account_type: accountType,
        wallet_type: "main",
        currency: "KSH",
      }
    );
    await get().refresh();
    return res;
  },

  async requestWithdrawalOtp(amount: number, accountType = "standard") {
    return api.post<{ transaction_id?: string }>("/api/wallet/withdraw/otp/", {
      amount,
      wallet_type: "main",
      account_type: accountType,
    });
  },

  async saveMpesaNumber(phone: string) {
    await api.post("/api/wallet/mpesa-number/", { phone_number: phone });
  },

  async getMpesaNumber() {
    try {
      const data = await api.get<{ phone_number?: string }>("/api/wallet/mpesa-number/");
      return data.phone_number || "";
    } catch {
      return "";
    }
  },

  async confirmWithdrawal(code, transactionId) {
    await api.post("/api/wallet/withdraw/verify/", {
      code,
      transaction_id: Number(transactionId),
    });
    await get().refresh();
  },

  async initiateTransfer(sender, recipient, amount) {
    const res = await api.post<{ transaction_id?: string; message?: string }>("/api/wallet/transfer/", {
      sender_account_type: sender,
      recipient_account_type: recipient,
      amount,
    });
    return res;
  },
  async verifyTransfer(transactionId, otp) {
    await api.post("/api/wallet/transfer/verify/", { transaction_id: transactionId, otp });
  },

  reset(amount = 0) {
    // Pure local demo only
    set({ balance: amount });
  },
  topUp(amount: number) {
    set((s) => ({ balance: s.balance + amount }));
  },
  adjust(amount: number) {
    // Local-only adjustment (FX demo / offline path)
    set((s) => ({ balance: Math.max(0, s.balance + amount) }));
  },
}));
