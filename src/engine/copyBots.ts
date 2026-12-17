import { create } from "zustand";
import { persist } from "zustand/middleware";
import { jsonStorage } from "@/store/storage";
import { isWin, payoutMultiplier, winProbability, type ContractType } from "./contracts";
import { tickHub } from "./tickHub";
import { placeContract } from "./tradeEngine";

/**
 * Copy trading with SAMPLE traders. Each "trader" is a simulated strategy bot that
 * trades the same fair tick stream as everyone else. Their stats are computed from
 * those simulated trades (seeded with fair random draws on first run), not invented.
 */
export type SampleTrader = { id: string; username: string; bio: string; risk: "low" | "medium" | "high"; market: string; contract: ContractType; barrier: number; every: number; stake: number; minAllocation: number };

export const SAMPLE_TRADERS: SampleTrader[] = [
  { id: "t1", username: "EvenFlow (sample)", bio: "Simulated bot: Even contracts every few ticks on Synthetic 50.", risk: "medium", market: "SYN50", contract: "even", barrier: 5, every: 6, stake: 10, minAllocation: 50 },
  { id: "t2", username: "OverThree (sample)", bio: "Simulated bot: Over 3 on Synthetic 25. Higher hit rate, smaller payout.", risk: "low", market: "SYN25", contract: "over", barrier: 3, every: 7, stake: 10, minAllocation: 50 },
  { id: "t3", username: "DiffMaster (sample)", bio: "Simulated bot: Differs 7 on Synthetic 10. Wins often, loses big.", risk: "high", market: "SYN10", contract: "differs", barrier: 7, every: 5, stake: 20, minAllocation: 100 },
  { id: "t4", username: "RiseRunner (sample)", bio: "Simulated bot: Rise contracts on Synthetic 100.", risk: "medium", market: "SYN100", contract: "rise", barrier: 5, every: 8, stake: 10, minAllocation: 50 },
  { id: "t5", username: "MatchSniper (sample)", bio: "Simulated bot: Matches 4 on Synthetic 75. Rare wins, big payouts.", risk: "high", market: "SYN75", contract: "matches", barrier: 4, every: 9, stake: 5, minAllocation: 100 },
  { id: "t6", username: "UnderSix (sample)", bio: "Simulated bot: Under 6 on Synthetic 50.", risk: "low", market: "SYN50", contract: "under", barrier: 6, every: 7, stake: 10, minAllocation: 50 },
];

export type Sub = { traderId: string; allocation: number; stake: number; status: "active" | "paused"; pnl: number; copied: number; startedAt: number };

type CopyState = {
  results: Record<string, number[]>; // profit per trade, newest first
  subs: Sub[];
  addResult: (id: string, profit: number) => void;
  subscribe: (s: Omit<Sub, "pnl" | "copied" | "startedAt" | "status">) => void;
  setSub: (id: string, patch: Partial<Sub>) => void;
  unsubscribe: (id: string) => void;
};

function seedResults(t: SampleTrader): number[] {
  const p = winProbability(t.contract, t.barrier);
  const m = payoutMultiplier(t.contract, t.barrier);
  return Array.from({ length: 60 }, () => (Math.random() < p ? +(t.stake * (m - 1)).toFixed(2) : -t.stake));
}

export const useCopy = create<CopyState>()(
  persist(
    (set) => ({
      results: Object.fromEntries(SAMPLE_TRADERS.map((t) => [t.id, seedResults(t)])),
      subs: [],
      addResult: (id, profit) => set((s) => ({ results: { ...s.results, [id]: [profit, ...(s.results[id] ?? [])].slice(0, 200) } })),
      subscribe: (sub) => set((s) => ({ subs: [...s.subs.filter((x) => x.traderId !== sub.traderId), { ...sub, status: "active", pnl: 0, copied: 0, startedAt: Date.now() }] })),
      setSub: (id, patch) => set((s) => ({ subs: s.subs.map((x) => (x.traderId === id ? { ...x, ...patch } : x)) })),
      unsubscribe: (id) => set((s) => ({ subs: s.subs.filter((x) => x.traderId !== id) })),
    }),
    { name: "demo.copy", storage: jsonStorage },
  ),
);

export function traderStats(t: SampleTrader, results: number[]) {
  const wins = results.filter((r) => r > 0).length;
  const staked = results.length * t.stake;
  const pnl = results.reduce((a, r) => a + r, 0);
  return { trades: results.length, winRate: results.length ? Math.round((wins / results.length) * 100) : 0, avgReturn: staked ? Math.round((pnl / staked) * 1000) / 10 : 0, pnl };
}

let started = false;

export function startCopyEngine() {
  if (started) return;
  started = true;
  for (const t of SAMPLE_TRADERS) {
    let count = 0;
    let open: { entry?: number; ticks: number } | null = null;
    tickHub.subscribe(t.market, (tick) => {
      if (open) {
        if (open.entry === undefined) open.entry = tick.quote;
        else if (++open.ticks >= 1) {
          const won = isWin(t.contract, open.entry, tick.quote, tick.digit, t.barrier);
          const profit = won ? +(t.stake * (payoutMultiplier(t.contract, t.barrier) - 1)).toFixed(2) : -t.stake;
          useCopy.getState().addResult(t.id, profit);
          open = null;
        }
        return;
      }
      if (++count % t.every !== 0) return;
      open = { ticks: 0 };
      const sub = useCopy.getState().subs.find((s) => s.traderId === t.id && s.status === "active");
      if (sub) {
        placeContract({ marketId: t.market, type: t.contract, barrier: t.barrier, stake: sub.stake, durationTicks: 1, origin: "robot" })
          .then((tr) => {
            const cur = useCopy.getState().subs.find((s) => s.traderId === t.id);
            if (!cur) return;
            const pnl = +(cur.pnl + tr.profit).toFixed(2);
            useCopy.getState().setSub(t.id, { pnl, copied: cur.copied + 1, status: -pnl >= cur.allocation ? "paused" : cur.status });
          })
          .catch(() => useCopy.getState().setSub(t.id, { status: "paused" }));
      }
    });
  }
}
