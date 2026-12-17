/**
 * Contract rules. Outcomes depend ONLY on the tick prices, which are identical
 * for every user. There are no per-account adjustments of any kind.
 *
 * Payout = stake x (RETURN_FACTOR / probability). The same published table applies to everyone.
 */
export type ContractType = "rise" | "fall" | "even" | "odd" | "over" | "under" | "matches" | "differs";

export const RETURN_FACTOR = 0.95;

export const CONTRACTS: { type: ContractType; label: string; needsBarrier: boolean; group: "direction" | "digit" }[] = [
  { type: "rise", label: "Rise", needsBarrier: false, group: "direction" },
  { type: "fall", label: "Fall", needsBarrier: false, group: "direction" },
  { type: "even", label: "Even", needsBarrier: false, group: "digit" },
  { type: "odd", label: "Odd", needsBarrier: false, group: "digit" },
  { type: "over", label: "Over", needsBarrier: true, group: "digit" },
  { type: "under", label: "Under", needsBarrier: true, group: "digit" },
  { type: "matches", label: "Matches", needsBarrier: true, group: "digit" },
  { type: "differs", label: "Differs", needsBarrier: true, group: "digit" },
];

export const contractLabel = (t: ContractType) => CONTRACTS.find((c) => c.type === t)?.label ?? t;
export const needsBarrier = (t: ContractType) => !!CONTRACTS.find((c) => c.type === t)?.needsBarrier;

/** Valid barrier range per contract (over 9 / under 0 can never win, so they're excluded). */
export function barrierRange(t: ContractType): [number, number] {
  if (t === "over") return [0, 8];
  if (t === "under") return [1, 9];
  return [0, 9];
}

/** Theoretical win probability assuming uniformly distributed last digits / symmetric moves. */
export function winProbability(t: ContractType, barrier = 5): number {
  switch (t) {
    case "rise":
    case "fall":
    case "even":
    case "odd":
      return 0.5;
    case "over":
      return (9 - barrier) / 10;
    case "under":
      return barrier / 10;
    case "matches":
      return 0.1;
    case "differs":
      return 0.9;
  }
}

export function payoutMultiplier(t: ContractType, barrier = 5): number {
  const p = winProbability(t, barrier);
  return p > 0 ? Math.round((RETURN_FACTOR / p) * 10000) / 10000 : 0;
}

export function lastDigit(quote: number, decimals: number): number {
  const s = quote.toFixed(decimals);
  return Number(s[s.length - 1]);
}

/** Decide a contract from its entry and exit ticks. */
export function isWin(t: ContractType, entry: number, exit: number, exitDigit: number, barrier = 5): boolean {
  switch (t) {
    case "rise":
      return exit > entry;
    case "fall":
      return exit < entry;
    case "even":
      return exitDigit % 2 === 0;
    case "odd":
      return exitDigit % 2 === 1;
    case "over":
      return exitDigit > barrier;
    case "under":
      return exitDigit < barrier;
    case "matches":
      return exitDigit === barrier;
    case "differs":
      return exitDigit !== barrier;
  }
}

/** The opposite side, used by the robot's optional "switch after loss" mode. */
export function opposite(t: ContractType, barrier: number): { type: ContractType; barrier: number } {
  switch (t) {
    case "rise":
      return { type: "fall", barrier };
    case "fall":
      return { type: "rise", barrier };
    case "even":
      return { type: "odd", barrier };
    case "odd":
      return { type: "even", barrier };
    case "over":
      return { type: "under", barrier: Math.min(9, barrier + 1) };
    case "under":
      return { type: "over", barrier: Math.max(0, barrier - 1) };
    case "matches":
      return { type: "differs", barrier };
    case "differs":
      return { type: "matches", barrier };
  }
}
