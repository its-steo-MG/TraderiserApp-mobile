import { backendTickFeed, type BackendTick } from "@/engine/backendTicks";
import { api } from "@/lib/api";
import { payoutMultiplier, winProbability, type ContractType } from "@/engine/contracts";

export type ScanRestriction = { kinds?: ContractType[]; barrier?: number };
export type MarketScanResult = {
  marketId: string;
  marketName: string;
  kind: ContractType;
  barrier?: number;
  probability: number;
  fair: number;
  payout: number;
  advantage: number;
  score: number;
  confidence: number;
  pct: number[];
  sampleSize: number;
};
export type MarketScanReport = { marketId: string; marketName: string; best: MarketScanResult; all: MarketScanResult[] };

export const MIN_CONFIDENCE = 55;
export const MIN_ADVANTAGE = 0.02;
export const SCAN_PHRASES = [
  "Connecting to market feeds...",
  "Sampling ticks across all markets...",
  "Building last-digit distributions...",
  "Measuring deviation from uniform...",
  "Weighting hit rate against payout...",
  "Comparing every market...",
  "Ranking the best contract...",
];

export function contractName(r: { kind: ContractType; barrier?: number }) {
  const n = r.kind.charAt(0).toUpperCase() + r.kind.slice(1);
  return r.barrier === undefined ? n : `${n} ${r.barrier}`;
}

type BackendMarket = { id: number; name: string; display_name?: string };

async function loadMarkets(): Promise<BackendMarket[]> {
  try {
    const data = await api.get<any>("/api/trading/markets/?page_size=100");
    let list: BackendMarket[] = Array.isArray(data) ? data : data?.results ?? [];
    let next = !Array.isArray(data) ? data?.next : null;
    while (next) {
      try {
        const more = await api.get<any>(next);
        list = list.concat(Array.isArray(more) ? more : more?.results ?? []);
        next = more?.next;
      } catch { break; }
    }
    return list;
  } catch {
    return [];
  }
}

function analyze(m: BackendMarket, ticks: BackendTick[], restrict?: ScanRestriction): MarketScanReport | null {
  const digits = ticks.map((t) => t.lastDigit).filter((d) => Number.isFinite(d) && d >= 0 && d <= 9);
  if (digits.length < 8) return null;
  const counts = new Array(10).fill(0);
  digits.forEach((d) => counts[d]++);
  const pct = counts.map((x) => (x / digits.length) * 100);
  let ups = 0;
  for (let i = 1; i < ticks.length; i++) if (ticks[i].price > ticks[i - 1].price) ups++;
  const upRate = ups / Math.max(1, ticks.length - 1);

  const out: MarketScanResult[] = [];
  const push = (kind: ContractType, barrier: number | undefined, probability: number) => {
    if (restrict?.kinds?.length && !restrict.kinds.includes(kind)) return;
    if (restrict?.barrier != null && barrier != null && restrict.barrier !== barrier) return;
    const fair = winProbability(kind, barrier ?? 5);
    const payout = payoutMultiplier(kind, barrier ?? 5);
    const advantage = probability - fair;
    const score = advantage * (1 + Math.min(payout, 12) / 12) * (0.5 + probability);
    out.push({
      marketId: String(m.id),
      marketName: m.display_name || m.name,
      kind, barrier, probability, fair, payout, advantage, score,
      confidence: +(probability * 100).toFixed(2),
      pct, sampleSize: digits.length,
    });
  };
  const share = (fn: (d: number) => boolean) => digits.filter(fn).length / digits.length;
  push("even", undefined, share((d) => d % 2 === 0));
  push("odd", undefined, share((d) => d % 2 === 1));
  for (let b = 0; b <= 9; b++) {
    if (b <= 8) push("over", b, share((d) => d > b));
    if (b >= 1) push("under", b, share((d) => d < b));
    push("matches", b, share((d) => d === b));
    push("differs", b, share((d) => d !== b));
  }
  push("rise", undefined, upRate);
  push("fall", undefined, 1 - upRate);
  if (!out.length) return null;
  out.sort((a, b) => b.score - a.score);
  return { marketId: String(m.id), marketName: m.display_name || m.name, best: out[0], all: out };
}

export async function scanAllMarkets(opts: {
  sampleSize?: number;
  delayMs?: number;
  restrict?: ScanRestriction;
  signal?: { cancelled: boolean };
  onProgress?: (r: MarketScanReport, i: number, total: number) => void;
}) {
  const { sampleSize = 120, delayMs = 180, restrict, signal, onProgress } = opts;
  const markets = await loadMarkets();
  if (!markets.length) return [];
  // Pull history for every market without changing the chart
  backendTickFeed.collectAll(markets.map((m) => m.name));
  await new Promise((r) => setTimeout(r, 600));
  const reports: MarketScanReport[] = [];
  for (let i = 0; i < markets.length; i++) {
    if (signal?.cancelled) break;
    const m = markets[i];
    const ticks = backendTickFeed.getMarketHistory(m.name).slice(-sampleSize);
    const rep = analyze(m, ticks, restrict);
    if (rep) {
      reports.push(rep);
      onProgress?.(rep, i, markets.length);
    }
    if (delayMs) await new Promise((r) => setTimeout(r, delayMs));
  }
  return reports.sort((a, b) => b.best.score - a.best.score);
}

export function pickWinner(reports: MarketScanReport[]): MarketScanResult | null {
  const top = reports.map((r) => r.best).sort((a, b) => b.score - a.score)[0];
  return top || null;
}
