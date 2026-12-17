import { uid } from "@/lib/id";
import { notifyLocal } from "@/lib/notifications";
import { useTrades, type Trade } from "@/store/trades";
import { useWallet } from "@/store/wallet";
import { useAccounts } from "@/store/accounts";
import { contractLabel, isWin, needsBarrier, payoutMultiplier, type ContractType } from "./contracts";
import { marketById } from "./markets";
import { tickHub } from "./tickHub";
import { sfx } from "@/lib/sound";

export type PlaceParams = {
  marketId: string;
  type: ContractType;
  barrier?: number;
  stake: number;
  durationTicks: number;
  origin: "manual" | "robot";
  /** Backend market primary key. If provided (or resolvable), trade goes to real backend. */
  backendMarketId?: number;
  /** Purchased robot id – passed through so backend records used_robot / win-rate. */
  robotId?: number;
  accountType?: string;
};

const STALL_MS = 30_000;

/**
 * Map frontend synthetic market ids (SYN10 etc) to backend Market names / ids.
 * Backend Market.name is typically "Volatility 10 Index" style or similar.
 * We try common patterns; the digits page can also pass backendMarketId explicitly.
 */
const FRONTEND_TO_BACKEND_MARKET: Record<string, string[]> = {
  SYN10: ["Volatility 10 Index", "R_10", "Volatility 10", "SYN10", "10"],
  SYN25: ["Volatility 25 Index", "R_25", "Volatility 25", "SYN25", "25"],
  SYN50: ["Volatility 50 Index", "R_50", "Volatility 50", "SYN50", "50"],
  SYN75: ["Volatility 75 Index", "R_75", "Volatility 75", "SYN75", "75"],
  SYN100: ["Volatility 100 Index", "R_100", "Volatility 100", "SYN100", "100"],
};

// Cached markets from backend so we can resolve string id -> numeric pk
let cachedMarkets: { id: number; name: string }[] | null = null;

async function resolveBackendMarketId(frontendId: string, explicit?: number): Promise<number | null> {
  if (explicit && Number.isFinite(explicit)) return explicit;
  if (/^\d+$/.test(frontendId)) return Number(frontendId);

  try {
    if (!cachedMarkets) {
      const { api } = await import("@/lib/api");
      const data = await api.get<{ id: number; name: string }[] | { results?: { id: number; name: string }[] }>(
        "/api/trading/markets/"
      );
      cachedMarkets = Array.isArray(data) ? data : data?.results ?? [];
    }
    const candidates = FRONTEND_TO_BACKEND_MARKET[frontendId] || [frontendId];
    for (const c of candidates) {
      const found = cachedMarkets.find(
        (m) =>
          m.name.toLowerCase() === c.toLowerCase() ||
          m.name.toLowerCase().includes(c.toLowerCase()) ||
          String(m.id) === c
      );
      if (found) return found.id;
    }
    // Fallback: first market
    if (cachedMarkets.length > 0) return cachedMarkets[0].id;
  } catch {
    // ignore
  }
  return null;
}

/** Resolve once the live feed shows the exit tick (by timestamp), or after maxMs. */
function waitForExitTick(exitTs?: number, _exitDigit?: number, maxMs = 1500): Promise<void> {
  if (!exitTs) return Promise.resolve();
  let feed: any;
  try {
    feed = require("@/engine/backendTicks").backendTickFeed;
  } catch {
    return Promise.resolve();
  }
  const seen = () => {
    const hist = feed.getHistory?.() || [];
    const tip = hist[hist.length - 1];
    return !!tip && Number(tip.timestamp) >= exitTs;
  };
  if (seen()) return Promise.resolve();
  return new Promise((resolve) => {
    let done = false;
    const finish = () => {
      if (done) return;
      done = true;
      clearTimeout(timer);
      unsub?.();
      resolve();
    };
    const timer = setTimeout(finish, maxMs);
    const unsub = feed.subscribe?.(() => {
      if (seen()) finish();
    });
  });
}

/**
 * Place a digit / rise-fall contract.
 * - Always prefers the real backend API so balance is deducted server-side.
 * - Falls back to pure local simulation only if backend market cannot be resolved
 *   (keeps the UI usable offline / misconfigured).
 */
export async function placeContract(p: PlaceParams): Promise<Trade> {
  const stake = Math.round(p.stake * 100) / 100;
  if (!(stake >= 0.35)) return Promise.reject(new Error("Minimum stake is 0.35"));
  if (p.durationTicks < 1 || p.durationTicks > 10) {
    return Promise.reject(new Error("Duration must be 1 to 10 ticks"));
  }
  const barrier = needsBarrier(p.type) ? (p.barrier ?? 5) : undefined;

  // --- Prefer real backend ---
  const backendMarketId = await resolveBackendMarketId(p.marketId, p.backendMarketId);
  if (backendMarketId != null) {
    // Show as open immediately and play buy sound
    const openId = uid("t_");
    const openTrade: Trade = {
      id: openId,
      symbol: String(backendMarketId),
      type: p.type,
      barrier,
      stake,
      payoutMultiplier: payoutMultiplier(p.type, barrier),
      durationTicks: p.durationTicks,
      origin: p.origin,
      status: "open",
      openedAt: Date.now(),
      payout: 0,
      profit: 0,
      path: [],
    };
    useTrades.getState().add(openTrade);
    sfx.buy();

    try {
      const settled = await useTrades.getState().placeDigitTrade({
        market_id: backendMarketId,
        digit_contract_type: p.type,
        digit_barrier: barrier,
        amount: stake,
        robot_id: p.robotId,
        account_type: p.accountType,
      });
      // Backend settled on the exit tick. Reveal the result when that tick reaches the screen,
      // so the LIVE cursor lands on the winning/losing digit at the same moment.
      await waitForExitTick((settled as any).exitTimestamp, settled.exitDigit);
      let entry = Number(settled.entryQuote ?? settled.entry_spot ?? settled.entrySpot ?? 0);
      let exit = Number(settled.exitQuote ?? settled.exit_spot ?? settled.exitSpot ?? 0);
      if (!entry || !exit) {
        try {
          const { backendTickFeed } = require("@/engine/backendTicks");
          const hist = backendTickFeed.getHistory();
          const last = hist[hist.length - 1];
          const prev = hist[hist.length - 2];
          if (!entry && prev) entry = Number(prev.price) || 0;
          if (!exit && last) exit = Number(last.price) || 0;
        } catch {}
      }
      // Build a path so the Positions detail chart never shows "Waiting for ticks"
      const path: number[] = [];
      if (entry > 0 && exit > 0) {
        const steps = Math.max(2, p.durationTicks || 2);
        for (let i = 0; i <= steps; i++) path.push(entry + ((exit - entry) * i) / steps);
      } else if (exit > 0) {
        path.push(exit, exit);
      } else if (entry > 0) {
        path.push(entry, entry);
      }

      useTrades.getState().update(openId, {
        status: settled.status,
        profit: settled.profit,
        payout: settled.payout,
        exitDigit: settled.exitDigit,
        entryQuote: entry || undefined,
        exitQuote: exit || undefined,
        path,
        closedAt: Date.now(),
        market: openTrade.market || openTrade.symbol,
      });
      // Balance is updated by the backend. placeDigitTrade already refreshes wallets.
      if (settled.status === "won") sfx.win();
      else if (settled.status === "lost") sfx.lose();

      if (p.origin === "manual") {
        const name = `${contractLabel(p.type)}${barrier !== undefined ? ` ${barrier}` : ""}`;
        notifyLocal(
          settled.status === "won" ? "Trade won" : "Trade lost",
          `${name}: ${settled.profit >= 0 ? "+" : ""}${Number(settled.profit).toFixed(2)}`
        );
      }
      return { ...openTrade, ...settled, id: openId, path, entryQuote: entry || undefined, exitQuote: exit || undefined };
    } catch (e) {
      useTrades.getState().update(openId, { status: "void", closedAt: Date.now() });
      throw e instanceof Error ? e : new Error(String(e));
    }
  }

  // --- Local fallback (demo / offline) ---
  return placeContractLocal(p, barrier, stake);
}

function placeContractLocal(
  p: PlaceParams,
  barrier: number | undefined,
  stake: number
): Promise<Trade> {
  const mult = payoutMultiplier(p.type, barrier);

  // Local debit – only for pure offline mode
  const wallet = useWallet.getState();
  if (typeof (wallet as any).debit === "function") {
    if (!(wallet as any).debit(stake)) {
      return Promise.reject(new Error("Not enough virtual balance"));
    }
  } else if (wallet.balance < stake) {
    return Promise.reject(new Error("Not enough virtual balance"));
  } else {
    // Optimistic local adjust when no debit helper exists
    useWallet.getState().adjust(-stake);
  }

  const trade: Trade = {
    id: uid("t_"),
    symbol: p.marketId,
    type: p.type,
    barrier,
    stake,
    payoutMultiplier: mult,
    durationTicks: p.durationTicks,
    origin: p.origin,
    status: "open",
    openedAt: Date.now(),
    payout: 0,
    profit: 0,
    path: [],
  };
  useTrades.getState().add(trade);
  sfx.buy();

  return new Promise((resolve) => {
    const path: number[] = [];
    let stall: ReturnType<typeof setTimeout>;
    const armStall = () => {
      clearTimeout(stall);
      stall = setTimeout(() => finish(null), STALL_MS);
    };

    const finish = (exit: { quote: number; digit: number } | null) => {
      clearTimeout(stall);
      unsubscribe();
      let patch: Partial<Trade>;
      if (!exit || path.length === 0) {
        useWallet.getState().adjust(stake); // refund
        patch = { status: "void", closedAt: Date.now(), payout: stake, profit: 0, path };
      } else {
        const won = isWin(p.type, path[0], exit.quote, exit.digit, barrier);
        const payout = won ? Math.round(stake * mult * 100) / 100 : 0;
        if (payout) useWallet.getState().adjust(payout);
        patch = {
          status: won ? "won" : "lost",
          closedAt: Date.now(),
          entryQuote: path[0],
          exitQuote: exit.quote,
          exitDigit: exit.digit,
          payout,
          profit: Math.round((payout - stake) * 100) / 100,
          path,
        };
      }
      useTrades.getState().update(trade.id, patch);
      if (patch.status === "won") sfx.win();
      else if (patch.status === "lost") sfx.lose();
      const settled = { ...trade, ...patch } as Trade;
      if (p.origin === "manual") {
        const name = `${contractLabel(p.type)}${barrier !== undefined ? ` ${barrier}` : ""}`;
        notifyLocal(
          settled.status === "won" ? "Demo trade won" : settled.status === "lost" ? "Demo trade lost" : "Demo trade refunded",
          `${name} on ${marketById(p.marketId).name}: ${settled.profit >= 0 ? "+" : ""}${settled.profit.toFixed(2)} virtual`
        );
      }
      resolve(settled);
    };

    const unsubscribe = tickHub.subscribe(p.marketId, (tick) => {
      armStall();
      path.push(tick.quote);
      useTrades.getState().update(trade.id, { entryQuote: path[0], path: path.slice() });
      if (path.length > p.durationTicks) {
        finish({ quote: tick.quote, digit: tick.digit });
      }
    });
    armStall();
  });
}

/** After an app restart, open contracts can't be settled: refund and mark them void. */
export function recoverOpenTrades() {
  const open = useTrades.getState().trades.filter((t) => t.status === "open");
  open.forEach((t) => {
    useWallet.getState().adjust(t.stake);
    useTrades.getState().update(t.id, {
      status: "void",
      closedAt: Date.now(),
      payout: t.stake,
      profit: 0,
    });
  });
}
