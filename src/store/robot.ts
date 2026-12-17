import { create } from "zustand";
import { api } from "@/lib/api";
import type { ContractType } from "@/engine/contracts";
import { useWallet } from "@/store/wallet";
import { useAccounts } from "@/store/accounts";

/* ── Backend shapes ───────────────────────────────────────────────── */

export type BackendRobot = {
  id: number;
  name: string;
  description?: string;
  image?: string | null;
  price?: string | number | null;
  is_s_digit_robot?: boolean;
  is_elite_robot?: boolean;
  is_deriv_robot?: boolean;
  is_bulk_robot?: boolean;
  win_rate?: number | null;
  available_for_demo?: boolean;
  default_digit_contract_type?: string | null;
};

export type UserRobot = {
  id: number;
  robot?: BackendRobot | null;
  is_active?: boolean;
  purchased_at?: string;
};

export type RobotLog = {
  id: string;
  at: number;
  level: "info" | "warn" | "win" | "loss";
  text: string;
};

export type RobotConfig = {
  robotId: string;
  backendRobotId: number | null;
  /** Human-readable robot name for banners */
  robotName?: string;
  marketId: string;
  /** Human-readable market e.g. "Volatility 100 Index" — never show raw id in UI */
  marketName?: string;
  contract: ContractType;
  barrier: number;
  durationTicks: number;
  baseStake: number;
  multiplier: number;
  martingale: boolean;
  targetProfit: number;
  stopLoss: number;
  maxRuns: number;
  switchOnLoss: boolean;
};

export type RobotStats = {
  runs: number;
  wins: number;
  losses: number;
  pnl: number;
  currentStake: number;
};

/** Why the robot session ended — mirrors PWA finishedReason. */
export type FinishedReason = "target" | "stoploss" | "maxruns" | "manual" | "insufficient" | "batch" | null;

type RobotState = {
  robots: BackendRobot[];
  myRobots: UserRobot[];
  loading: boolean;
  error: string | null;

  running: boolean;
  paused: boolean;
  sessionStart: number | null;
  logs: RobotLog[];
  config: RobotConfig;
  stats: RobotStats;
  finishedReason: FinishedReason;
  finishedProfit: number | null;
  finishedMarketName: string | null;
  finishedRobotName: string | null;

  fetchRobots: () => Promise<void>;
  fetchMyRobots: () => Promise<void>;
  purchase: (robotId: number, accountType?: string) => Promise<void>;

  setConfig: (patch: Partial<RobotConfig>) => void;
  setRunning: (v: boolean) => void;
  setPaused: (v: boolean) => void;
  setSessionStart: (v: number | null) => void;
  setStats: (patch: Partial<RobotStats>) => void;
  setFinished: (
    reason: FinishedReason,
    profit?: number | null,
    marketName?: string | null,
    robotName?: string | null,
  ) => void;
  log: (level: RobotLog["level"], text: string) => void;
  clearLogs: () => void;
};

const DEFAULT_CONFIG: RobotConfig = {
  robotId: "",
  backendRobotId: null,
  marketId: "",
  contract: "even",
  barrier: 5,
  durationTicks: 1,
  baseStake: 1,
  multiplier: 2,
  martingale: true,
  targetProfit: 20,
  stopLoss: 20,
  maxRuns: 50,
  switchOnLoss: false,
};

const DEFAULT_STATS: RobotStats = {
  runs: 0,
  wins: 0,
  losses: 0,
  pnl: 0,
  currentStake: 1,
};

let logSeq = 0;

export const useRobot = create<RobotState>((set, get) => ({
  robots: [],
  myRobots: [],
  loading: false,
  error: null,

  running: false,
  paused: false,
  sessionStart: null,
  logs: [],
  config: { ...DEFAULT_CONFIG },
  stats: { ...DEFAULT_STATS },
  finishedReason: null,
  finishedProfit: null,
  finishedMarketName: null,
  finishedRobotName: null,

  async fetchRobots() {
    set({ loading: true, error: null });
    try {
      const data = await api.get<BackendRobot[] | { results?: BackendRobot[]; robots?: BackendRobot[] }>(
        "/api/trading/robots/"
      );
      const list = Array.isArray(data) ? data : data?.robots ?? data?.results ?? [];
      set({ robots: list, loading: false });
    } catch (e) {
      set({
        loading: false,
        error: e instanceof Error ? e.message : "Failed to load robots",
      });
    }
  },

  async fetchMyRobots() {
    try {
      const data = await api.get<UserRobot[] | { results?: UserRobot[]; user_robots?: UserRobot[] }>(
        "/api/trading/user-robots/"
      );
      const list = Array.isArray(data) ? data : data?.user_robots ?? data?.results ?? [];
      set({ myRobots: list });
    } catch {
      // keep existing myRobots on soft failure
    }
  },

  async purchase(robotId, accountType) {
    let account_type = accountType || useAccounts.getState().accounts.find(
      (a) => a.id === useAccounts.getState().activeId
    )?.account_type || "standard";
    if (account_type === "mt5-demo" || account_type === "deriv-demo") account_type = "demo";
    if (account_type === "mt5" || account_type === "pro-fx" || account_type === "deriv") {
      account_type = "standard";
    }

    await api.post(`/api/trading/robots/${robotId}/purchase/`, { account_type });
    // Refresh catalogue ownership + balance
    await Promise.all([
      get().fetchMyRobots(),
      useWallet.getState().fetchWallets?.() ?? Promise.resolve(),
      useAccounts.getState().fetchAccounts?.() ?? Promise.resolve(),
    ]);
  },

  setConfig(patch) {
    set((s) => ({ config: { ...s.config, ...patch } }));
  },

  setRunning(v) {
    set({ running: v, paused: v ? get().paused : false });
  },

  setPaused(v) {
    set({ paused: v });
  },

  setSessionStart(v) {
    set({ sessionStart: v });
  },

  setStats(patch) {
    set((s) => ({ stats: { ...s.stats, ...patch } }));
  },

  setFinished(reason, profit = null, marketName = null, robotName = null) {
    set({
      finishedReason: reason,
      finishedProfit: profit,
      finishedMarketName: marketName,
      finishedRobotName: robotName,
    });
  },

  log(level, text) {
    const entry: RobotLog = {
      id: `log-${++logSeq}-${Date.now()}`,
      at: Date.now(),
      level,
      text,
    };
    set((s) => ({ logs: [entry, ...s.logs].slice(0, 200) }));
  },

  clearLogs() {
    // Do not clear sessionStart here — callers (RunPanel Reset) set it explicitly.
    // Bulk fire does clearLogs then setSessionStart; wiping sessionStart here broke Transactions.
    set({
      logs: [],
      stats: { ...DEFAULT_STATS },
      finishedReason: null,
      finishedProfit: null,
      finishedMarketName: null,
      finishedRobotName: null,
    });
  },
}));

/* ── UI helpers used by robots.tsx ────────────────────────────────── */

export function robotAccent(r: BackendRobot): [string, string] {
  if (r.is_s_digit_robot) return ["#EC4899", "#9333EA"];
  if (r.is_elite_robot) return ["#F59E0B", "#B45309"];
  if (r.is_deriv_robot) return ["#10B981", "#047857"];
  if (r.is_bulk_robot) return ["#6366F1", "#4338CA"];
  return ["#3B82F6", "#1D4ED8"];
}

export function formatRobotPrice(r: BackendRobot): string {
  if (r.available_for_demo === true && (r.price == null || Number(r.price) === 0)) {
    return "Free (Demo)";
  }
  const n = Number(r.price);
  if (!Number.isFinite(n) || n <= 0) return "Free";
  return `$${n.toFixed(2)}`;
}
