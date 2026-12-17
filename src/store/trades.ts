import { create } from "zustand";
import { api } from "@/lib/api";
import { useWallet } from "@/store/wallet";
import { useAccounts } from "@/store/accounts";

/** Backend trade shape (from /api/trading/trades/...) */
export type BackendTrade = {
  id: number;
  market: string | { id: number; name: string };
  trade_type: string;
  stake?: string;
  amount?: string;
  is_win: boolean;
  profit: string;
  created_at: string;
  is_digit_trade?: boolean;
  digit_contract_type?: string;
  digit_barrier?: number;
  last_digit_outcome?: number;
  contract_type?: string;
};

/** Local UI trade shape used by digits engine / panels */
export type Trade = {
  id: string | number;
  symbol?: string;
  market?: string;
  type?: string;
  trade_type?: string;
  barrier?: number;
  stake: number;
  payoutMultiplier?: number;
  durationTicks?: number;
  origin?: "manual" | "robot";
  status: "open" | "won" | "lost" | "void";
  openedAt?: number;
  closedAt?: number;
  entryQuote?: number;
  exitQuote?: number;
  exitDigit?: number;
  payout?: number;
  profit: number;
  path?: number[];
  is_win?: boolean;
  created_at?: string;
  // backend fields
  last_digit?: number;
  multiplier?: number;
};

type PlaceDigitPayload = {
  market_id: number | string;
  digit_contract_type: string;
  digit_barrier?: number;
  amount: number;
  account_type?: string;
  robot_id?: number;
  use_martingale?: boolean;
  martingale_level?: number;
};

type TradeState = {
  trades: Trade[];
  history: BackendTrade[];
  loading: boolean;
  /** Local-only helpers still used by demo path / UI */
  add: (t: Trade) => void;
  update: (id: string | number, patch: Partial<Trade>) => void;
  fetchTrades: () => Promise<void>;
  /** Real backend digit trade – deducts balance on server and returns settled result */
  placeDigitTrade: (payload: PlaceDigitPayload) => Promise<Trade>;
};

function mapBackendToUi(t: BackendTrade): Trade {
  const stake = Number(t.amount ?? t.stake ?? 0);
  const profit = Number(t.profit ?? 0);
  const entryQuote = Number((t as any).entry_spot ?? (t as any).entrySpot ?? 0) || undefined;
  const exitQuote = Number((t as any).exit_spot ?? (t as any).exitSpot ?? 0) || undefined;
  const path: number[] = [];
  if (entryQuote && exitQuote) {
    for (let i = 0; i <= 6; i++) path.push(entryQuote + ((exitQuote - entryQuote) * i) / 6);
  } else if (exitQuote) {
    path.push(exitQuote, exitQuote);
  } else if (entryQuote) {
    path.push(entryQuote, entryQuote);
  }
  const marketName = typeof t.market === "object" ? t.market?.name : t.market;
  return {
    id: t.id,
    market: marketName,
    marketName,
    symbol: marketName || String(t.market),
    type: t.digit_contract_type || t.contract_type || t.trade_type,
    trade_type: t.trade_type,
    barrier: t.digit_barrier,
    stake,
    status: t.is_win ? "won" : "lost",
    profit,
    payout: t.is_win ? stake + profit : 0,
    is_win: t.is_win,
    created_at: (t as any).timestamp || t.created_at,
    openedAt: ((t as any).timestamp || t.created_at) ? new Date((t as any).timestamp || t.created_at).getTime() : Date.now(),
    closedAt: ((t as any).timestamp || t.created_at) ? new Date((t as any).timestamp || t.created_at).getTime() : Date.now(),
    exitDigit: t.last_digit_outcome,
    last_digit: t.last_digit_outcome,
    entryQuote,
    exitQuote,
    path,
    origin: "manual",
  } as Trade;
}

export const useTrades = create<TradeState>((set, get) => ({
  trades: [],
  history: [],
  loading: false,

  add(t) {
    set((s) => ({ trades: [t, ...s.trades] }));
  },

  update(id, patch) {
    set((s) => ({
      trades: s.trades.map((t) => (t.id === id ? { ...t, ...patch } : t)),
    }));
  },

  async fetchTrades() {
    set({ loading: true });
    try {
      const data = await api.get<BackendTrade[] | { results?: BackendTrade[]; trades?: BackendTrade[] }>(
        "/api/trading/trades/history/"
      );
      const list = Array.isArray(data) ? data : (data?.trades ?? data?.results ?? []);
      const mapped = list.map(mapBackendToUi);
      set({ history: list, trades: mapped, loading: false });
    } catch {
      set({ loading: false });
    }
  },

  async placeDigitTrade(payload) {
    // Resolve account_type from active account if not provided.
    // Backend PlaceDigitTradeView looks up Account by account_type only
    // (standard | demo). Map mt5-demo / deriv-demo → demo.
    const active = useAccounts.getState().accounts.find(
      (a) => a.id === useAccounts.getState().activeId
    );
    let account_type =
      payload.account_type ||
      (active?.account_type as string) ||
      "standard";
    if (account_type === "mt5-demo" || account_type === "deriv-demo") account_type = "demo";
    if (account_type === "mt5" || account_type === "pro-fx" || account_type === "deriv") account_type = "standard";

    const body = {
      market_id: payload.market_id,
      digit_contract_type: payload.digit_contract_type,
      digit_barrier: payload.digit_barrier,
      amount: payload.amount,
      account_type,
      robot_id: payload.robot_id,
      use_martingale: payload.use_martingale ?? false,
      martingale_level: payload.martingale_level ?? 0,
    };

    const res = await api.post<{
      trades?: BackendTrade[];
      total_profit?: string | number;
      last_digit?: number;
      multiplier?: number;
      message?: string;
      is_demo?: boolean;
      error?: string;
    }>("/api/trading/trades/place-digit/", body);

    if ((res as any).error) {
      throw new Error((res as any).error);
    }

    const backendTrade = res.trades?.[0];
    const profit = Number(res.total_profit ?? backendTrade?.profit ?? 0);
    const lastDigit = res.last_digit ?? backendTrade?.last_digit_outcome;
    const isWin = backendTrade ? backendTrade.is_win : profit > 0;

    const trade: Trade = {
      id: backendTrade?.id ?? Date.now(),
      symbol: String(payload.market_id),
      type: payload.digit_contract_type,
      barrier: payload.digit_barrier,
      stake: payload.amount,
      status: isWin ? "won" : "lost",
      profit,
      payout: isWin ? payload.amount + profit : 0,
      exitDigit: lastDigit,
      last_digit: lastDigit,
      multiplier: res.multiplier,
      openedAt: Date.now(),
      closedAt: Date.now(),
      origin: "manual",
      is_win: isWin,
    };

    // Do NOT add here — placeContract already added the open trade and will update it.
    // Just return the settled result so the caller can patch the existing trade.

    // Refresh balances in the background so the result shows at once
    Promise.all([
      useWallet.getState().fetchWallets(),
      useWallet.getState().fetchTransactions(),
      useAccounts.getState().fetchAccounts(),
    ]).catch(() => {});

    // Attach entry/exit if backend sent them
    const raw = backendTrade as any;
    const resAny = res as any;
    trade.entryQuote = Number(raw?.entry_spot ?? raw?.entrySpot ?? raw?.entry_quote ?? resAny.entry_spot ?? resAny.entry_price ?? 0) || undefined;
    trade.exitQuote = Number(raw?.exit_spot ?? raw?.exitSpot ?? raw?.exit_quote ?? resAny.exit_spot ?? resAny.exit_price ?? resAny.price ?? 0) || undefined;
    (trade as any).exitTimestamp = Number(resAny.exit_timestamp) || undefined;
    (trade as any).entryTimestamp = Number(resAny.entry_timestamp) || undefined;
    // Exit price must end with the decided last digit
    if (trade.exitQuote != null && lastDigit != null && Number.isFinite(lastDigit)) {
      const cents = Math.round(trade.exitQuote * 100);
      trade.exitQuote = Math.round(((Math.floor(cents / 10) * 10 + (lastDigit % 10))) ) / 100;
    }

    return trade;
  },
}));
