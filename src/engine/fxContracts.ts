import { uid } from "@/lib/id";
import { useTrades, type Trade } from "@/store/trades";
import { useWallet } from "@/store/wallet";
import { payoutMultiplier } from "./contracts";
import { fxSymbol, useFx } from "./fx";
import { sfx } from "@/lib/sound";

/**
 * Timed Rise/Fall contract on the demo FX/crypto price feed (an unbiased random walk).
 * Entry = price when bought, exit = price `seconds` later. Exit above entry wins
 * Rise/Buy, below wins Fall/Sell, equal loses (same rule for every user).
 */
export type FxContractParams = { symbol: string; direction: "rise" | "fall"; stake: number; seconds?: number; onTick?: (left: number, price: number) => void };

export function placeFxContract(p: FxContractParams): Promise<Trade> {
  const stake = Math.round(p.stake * 100) / 100;
  const seconds = p.seconds ?? 5;
  if (!(stake >= 1)) return Promise.reject(new Error("Minimum amount is V$1.00"));
  if (!useWallet.getState().debit(stake)) return Promise.reject(new Error("Insufficient balance"));
  const mult = payoutMultiplier(p.direction);
  const price = () => useFx.getState().prices[p.symbol] ?? fxSymbol(p.symbol).price;
  const entry = price();
  const trade: Trade = {
    id: uid("t_"),
    symbol: p.symbol,
    type: p.direction,
    stake,
    payoutMultiplier: mult,
    durationTicks: seconds,
    origin: "manual",
    status: "open",
    openedAt: Date.now(),
    entryQuote: entry,
    payout: 0,
    profit: 0,
    path: [entry],
  };
  useTrades.getState().add(trade);
  sfx.buy();
  return new Promise((resolve) => {
    let left = seconds;
    const path = [entry];
    p.onTick?.(left, entry);
    const iv = setInterval(() => {
      left -= 1;
      const now = price();
      path.push(now);
      p.onTick?.(left, now);
      if (left > 0) return;
      clearInterval(iv);
      const won = p.direction === "rise" ? now > entry : now < entry;
      const payout = won ? Math.round(stake * mult * 100) / 100 : 0;
      if (payout) useWallet.getState().credit(payout);
      const patch: Partial<Trade> = { status: won ? "won" : "lost", closedAt: Date.now(), exitQuote: now, payout, profit: Math.round((payout - stake) * 100) / 100, path };
      useTrades.getState().update(trade.id, patch);
      if (won) sfx.win();
      else sfx.lose();
      resolve({ ...trade, ...patch } as Trade);
    }, 1000);
  });
}
