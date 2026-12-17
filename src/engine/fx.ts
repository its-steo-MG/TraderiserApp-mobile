import { create } from "zustand";
import { persist } from "zustand/middleware";
import { jsonStorage } from "@/store/storage";
import { uid } from "@/lib/id";
import { notifyLocal } from "@/lib/notifications";
import { useWallet } from "@/store/wallet";

/**
 * Forex / crypto / metals simulator for the MT5-style terminal and Pro-FX pages.
 * Prices are an unbiased random walk, identical for every user, and never look
 * at anyone's open positions. Account balance is virtual.
 */
export type FxSymbol = { symbol: string; name: string; price: number; digits: number; spread: number; contractSize: number; vol: number };

const mk = (symbol: string, name: string, price: number, digits: number, spread = 5, contractSize = 100000, vol = 0.00008): FxSymbol => ({ symbol, name, price, digits, spread, contractSize, vol });

export const FX_SYMBOLS: FxSymbol[] = [
  mk("EURUSD", "Euro vs US Dollar", 1.085, 5),
  mk("GBPUSD", "Great Britain Pound vs US Dollar", 1.2755, 5),
  mk("USDJPY", "US Dollar vs Japanese Yen", 154.2, 3),
  mk("AUDUSD", "Australian Dollar vs US Dollar", 0.6612, 5),
  mk("USDCAD", "US Dollar vs Canadian Dollar", 1.3985, 5),
  mk("USDCHF", "US Dollar vs Swiss Franc", 0.8895, 5),
  mk("NZDUSD", "New Zealand Dollar vs US Dollar", 0.5945, 5),
  mk("EURGBP", "Euro vs Great Britain Pound", 0.8508, 5),
  mk("EURJPY", "Euro vs Japanese Yen", 167.3, 3),
  mk("GBPJPY", "Great Britain Pound vs Japanese Yen", 196.7, 3),
  mk("AUDJPY", "Australian Dollar vs Japanese Yen", 101.95, 3),
  mk("EURAUD", "Euro vs Australian Dollar", 1.641, 5),
  mk("BTCUSD", "Bitcoin vs US Dollar", 98500, 2, 2000, 1, 0.0004),
  mk("ETHUSD", "Ethereum vs US Dollar", 3450, 2, 150, 1, 0.0005),
  mk("XRPUSD", "Ripple vs US Dollar", 2.35, 4, 20, 1000, 0.0006),
  mk("LTCUSD", "Litecoin vs US Dollar", 105.4, 2, 10, 10, 0.0005),
  mk("SOLUSD", "Solana vs US Dollar", 215.6, 2, 15, 10, 0.0006),
  mk("XAUUSD", "Gold vs US Dollar", 4020.5, 2, 20, 100, 0.00012),
  mk("XAGUSD", "Silver vs US Dollar", 48.75, 3, 25, 5000, 0.00015),
];
export const fxSymbol = (s: string) => FX_SYMBOLS.find((x) => x.symbol === s) ?? FX_SYMBOLS[0];

export type Timeframe = "M1" | "M5" | "M15" | "M30" | "H1" | "H4" | "D1";
export const TIMEFRAMES: Timeframe[] = ["M1", "M5", "M15", "M30", "H1", "H4", "D1"];
export const TF_SECONDS: Record<Timeframe, number> = { M1: 60, M5: 300, M15: 900, M30: 1800, H1: 3600, H4: 14400, D1: 86400 };
export type Candle = { t: number; o: number; h: number; l: number; c: number };

export type FxPosition = { id: string; symbol: string; side: "buy" | "sell"; volume: number; openPrice: number; sl?: number; tp?: number; openedAt: number; origin: "manual" | "ea"; eaId?: string };
export type FxClosed = FxPosition & { closePrice: number; closedAt: number; profit: number; reason: "manual" | "sl" | "tp" | "stopout" | "ea" };
export type FxRobot = { id: string; name: string; description: string; symbols: string[]; riskLevel: "Low" | "Medium" | "High"; lot: number; slPips: number; tpPips: number; owned: boolean; active: boolean };
export type FxLog = { id: string; at: number; text: string; tone: "info" | "win" | "loss" };

export const START_BALANCE = 100000;
export { seedRobots };

const seedRobots = (): FxRobot[] => [
  { id: "r1", name: "Scalper Pro X", description: "M1 scalper for major FX pairs. Random entries with tight SL/TP.", symbols: ["EURUSD", "GBPUSD"], riskLevel: "High", lot: 0.1, slPips: 80, tpPips: 80, owned: true, active: false },
  { id: "r2", name: "Trend Rider", description: "Follows the last 20-tick direction with wider SL/TP.", symbols: ["XAUUSD", "USDJPY"], riskLevel: "Medium", lot: 0.05, slPips: 300, tpPips: 300, owned: true, active: false },
  { id: "r3", name: "Grid Master", description: "Opens small alternating positions in ranging pairs.", symbols: ["AUDUSD", "NZDUSD"], riskLevel: "High", lot: 0.05, slPips: 120, tpPips: 120, owned: false, active: false },
  { id: "r4", name: "Swing Sniper", description: "Low-frequency swing entries on majors.", symbols: ["EURUSD", "GBPUSD", "USDJPY"], riskLevel: "Low", lot: 0.02, slPips: 400, tpPips: 400, owned: false, active: false },
];

type FxState = {
  login: string;
  server: string;
  leverage: number;
  positions: FxPosition[];
  closed: FxClosed[];
  robots: FxRobot[];
  logs: FxLog[];
  prices: Record<string, number>;
  setPrices: (p: Record<string, number>) => void;
  open: (p: Omit<FxPosition, "id" | "openedAt" | "openPrice">) => string | null;
  close: (id: string, reason?: FxClosed["reason"]) => void;
  closeWhere: (fn: (p: FxPosition) => boolean) => number;
  setRobot: (id: string, patch: Partial<FxRobot>) => void;
  log: (text: string, tone?: FxLog["tone"]) => void;
  resetAccount: () => void;
};

export function bidAsk(s: FxSymbol, price: number) {
  const half = (s.spread * Math.pow(10, -s.digits)) / 2;
  return { bid: +(price - half).toFixed(s.digits), ask: +(price + half).toFixed(s.digits) };
}

export function positionProfit(p: FxPosition, price: number): number {
  const s = fxSymbol(p.symbol);
  const { bid, ask } = bidAsk(s, price);
  const exit = p.side === "buy" ? bid : ask;
  let profit = (exit - p.openPrice) * (p.side === "buy" ? 1 : -1) * s.contractSize * p.volume;
  if (s.symbol.endsWith("JPY")) profit = profit / price;
  return +profit.toFixed(2);
}

export function positionMargin(p: FxPosition, price: number, leverage: number) {
  const s = fxSymbol(p.symbol);
  let m = (price * s.contractSize * p.volume) / leverage;
  if (s.symbol.startsWith("USD")) m = (s.contractSize * p.volume) / leverage;
  return +m.toFixed(2);
}

export const useFx = create<FxState>()(
  persist(
    (set, get) => ({
      login: String(50000000 + Math.floor(Math.random() * 99999)),
      server: "TradeRiser-Demo",
      leverage: 500,
      positions: [],
      closed: [],
      robots: seedRobots(),
      logs: [],
      prices: Object.fromEntries(FX_SYMBOLS.map((s) => [s.symbol, s.price])),
      setPrices: (prices) => set({ prices }),
      open(p) {
        const s = fxSymbol(p.symbol);
        const price = get().prices[p.symbol] ?? s.price;
        const { bid, ask } = bidAsk(s, price);
        const pos: FxPosition = { ...p, id: uid("p_"), openedAt: Date.now(), openPrice: p.side === "buy" ? ask : bid };
        const st = get();
        const used = st.positions.reduce((a, x) => a + positionMargin(x, st.prices[x.symbol], st.leverage), 0);
        const equity = useWallet.getState().balance + st.positions.reduce((a, x) => a + positionProfit(x, st.prices[x.symbol]), 0);
        if (equity - used < positionMargin(pos, price, st.leverage)) return null;
        set({ positions: [pos, ...st.positions] });
        return pos.id;
      },
      close(id, reason = "manual") {
        const st = get();
        const p = st.positions.find((x) => x.id === id);
        if (!p) return;
        const price = st.prices[p.symbol];
        const s = fxSymbol(p.symbol);
        const { bid, ask } = bidAsk(s, price);
        const profit = positionProfit(p, price);
        useWallet.getState().adjust(profit);
        set({
          positions: st.positions.filter((x) => x.id !== id),
          closed: [{ ...p, closePrice: p.side === "buy" ? bid : ask, closedAt: Date.now(), profit, reason }, ...st.closed].slice(0, 300),
        });
      },
      closeWhere(fn) {
        const ids = get().positions.filter(fn).map((p) => p.id);
        ids.forEach((id) => get().close(id));
        return ids.length;
      },
      setRobot: (id, patch) => set((s) => ({ robots: s.robots.map((r) => (r.id === id ? { ...r, ...patch } : r)) })),
      log: (text, tone = "info") => set((s) => ({ logs: [{ id: uid("x_"), at: Date.now(), text, tone }, ...s.logs].slice(0, 200) })),
      resetAccount: () => {
        useWallet.getState().reset(START_BALANCE);
        set({ positions: [], closed: [], logs: [], robots: get().robots.map((r) => ({ ...r, active: false })) });
      },
    }),
    {
      name: "demo.fx",
      storage: jsonStorage,
      partialize: (s) => ({ login: s.login, server: s.server, leverage: s.leverage, positions: s.positions, closed: s.closed, robots: s.robots, logs: s.logs }),
    },
  ),
);

// ---------------- price + candle engine ----------------
const candles = new Map<string, Candle[]>(); // key symbol|tf
const recent = new Map<string, number[]>();
let timer: ReturnType<typeof setInterval> | null = null;
let eaTick = 0;

function gaussian() {
  let u = 0;
  let v = 0;
  while (u === 0) u = Math.random();
  while (v === 0) v = Math.random();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
}

function seed(s: FxSymbol, tf: Timeframe, price: number): Candle[] {
  const secs = TF_SECONDS[tf];
  const now = Math.floor(Date.now() / 1000 / secs) * secs;
  const n = 120;
  const stepVol = s.vol * Math.sqrt(secs);
  // walk backwards from the current price so the last candle meets it
  const closes: number[] = [price];
  for (let i = 1; i < n; i++) closes.unshift(closes[0] * (1 - stepVol * gaussian()));
  return closes.map((c, i) => {
    const o = i === 0 ? c * (1 + stepVol * gaussian() * 0.5) : closes[i - 1];
    const wick = Math.abs(stepVol * gaussian()) * c * 0.5;
    return { t: now - (n - 1 - i) * secs, o: +o.toFixed(s.digits), c: +c.toFixed(s.digits), h: +(Math.max(o, c) + wick).toFixed(s.digits), l: +(Math.min(o, c) - wick).toFixed(s.digits) };
  });
}

export function getCandles(symbol: string, tf: Timeframe): Candle[] {
  const key = `${symbol}|${tf}`;
  if (!candles.has(key)) candles.set(key, seed(fxSymbol(symbol), tf, useFx.getState().prices[symbol] ?? fxSymbol(symbol).price));
  return candles.get(key)!;
}

export function recentPrices(symbol: string) {
  return recent.get(symbol) ?? [];
}

function step() {
  const st = useFx.getState();
  const next: Record<string, number> = {};
  for (const s of FX_SYMBOLS) {
    const prev = st.prices[s.symbol] ?? s.price;
    const p = +(prev * (1 + s.vol * gaussian())).toFixed(s.digits);
    next[s.symbol] = p;
    const r = recent.get(s.symbol) ?? [];
    r.push(p);
    if (r.length > 120) r.shift();
    recent.set(s.symbol, r);
    for (const tf of TIMEFRAMES) {
      const key = `${s.symbol}|${tf}`;
      const arr = candles.get(key);
      if (!arr) continue;
      const secs = TF_SECONDS[tf];
      const bucket = Math.floor(Date.now() / 1000 / secs) * secs;
      const last = arr[arr.length - 1];
      if (bucket > last.t) {
        arr.push({ t: bucket, o: last.c, h: Math.max(last.c, p), l: Math.min(last.c, p), c: p });
        if (arr.length > 300) arr.shift();
      } else {
        last.c = p;
        last.h = Math.max(last.h, p);
        last.l = Math.min(last.l, p);
      }
    }
  }
  st.setPrices(next);
  checkStops();
  if (++eaTick % 5 === 0) runRobots();
}

function checkStops() {
  const st = useFx.getState();
  for (const p of st.positions) {
    const s = fxSymbol(p.symbol);
    const { bid, ask } = bidAsk(s, st.prices[p.symbol]);
    const exit = p.side === "buy" ? bid : ask;
    const hitSl = p.sl !== undefined && (p.side === "buy" ? exit <= p.sl : exit >= p.sl);
    const hitTp = p.tp !== undefined && (p.side === "buy" ? exit >= p.tp : exit <= p.tp);
    if (hitSl || hitTp) {
      const profit = positionProfit(p, st.prices[p.symbol]);
      useFx.getState().close(p.id, hitTp ? "tp" : "sl");
      if (p.origin === "ea") useFx.getState().log(`${p.symbol} ${p.side.toUpperCase()} closed by ${hitTp ? "TP" : "SL"}: ${profit >= 0 ? "+" : ""}${profit.toFixed(2)}`, profit >= 0 ? "win" : "loss");
      else notifyLocal(`Demo ${p.symbol} closed`, `${hitTp ? "Take profit" : "Stop loss"} hit: ${profit >= 0 ? "+" : ""}${profit.toFixed(2)} virtual`);
    }
  }
  // Stop-out at 50% margin level
  const s2 = useFx.getState();
  const margin = s2.positions.reduce((a, x) => a + positionMargin(x, s2.prices[x.symbol], s2.leverage), 0);
  const equity = useWallet.getState().balance + s2.positions.reduce((a, x) => a + positionProfit(x, s2.prices[x.symbol]), 0);
  if (margin > 0 && (equity / margin) * 100 < 50) {
    const worst = [...s2.positions].sort((a, b) => positionProfit(a, s2.prices[a.symbol]) - positionProfit(b, s2.prices[b.symbol]))[0];
    s2.close(worst.id, "stopout");
    s2.log(`Stop out: closed ${worst.symbol}`, "loss");
  }
}

/** EA robots: honest, simple strategies on the same fair prices. */
function runRobots() {
  const st = useFx.getState();
  for (const r of st.robots.filter((x) => x.active && x.owned)) {
    for (const sym of r.symbols) {
      if (st.positions.some((p) => p.eaId === r.id && p.symbol === sym)) continue;
      const s = fxSymbol(sym);
      const hist = recent.get(sym) ?? [];
      let side: "buy" | "sell" = Math.random() < 0.5 ? "buy" : "sell";
      if (r.id === "r2" && hist.length > 20) side = hist[hist.length - 1] >= hist[hist.length - 21] ? "buy" : "sell";
      const price = st.prices[sym];
      const pip = Math.pow(10, -s.digits) * (s.digits === 3 || s.digits === 5 ? 10 : 1);
      const { bid, ask } = bidAsk(s, price);
      const entry = side === "buy" ? ask : bid;
      const sl = +(entry + (side === "buy" ? -1 : 1) * r.slPips * pip).toFixed(s.digits);
      const tp = +(entry + (side === "buy" ? 1 : -1) * r.tpPips * pip).toFixed(s.digits);
      const id = st.open({ symbol: sym, side, volume: r.lot, sl, tp, origin: "ea", eaId: r.id });
      st.log(id ? `${r.name}: ${side.toUpperCase()} ${r.lot} ${sym} @ ${entry}` : `${r.name}: not enough free margin for ${sym}`, "info");
    }
  }
}

export function startFxEngine() {
  if (timer) return;
  timer = setInterval(step, 1000);
}
