/**
 * Technical indicators for the digit-trading Rise/Fall candle chart.
 * Standard formulas (same as TradingView / MT5), computed on the candle closes.
 * Values are NaN while an indicator is still warming up (not enough candles yet).
 */

export type Candle = { open: number; high: number; low: number; close: number; forming: boolean };

export type IndicatorId = "sma" | "ema" | "bb" | "traderSmart" | "stochRsi" | "rsi" | "macd";

export type IndicatorDef = {
  id: IndicatorId;
  name: string;
  params: string;
  kind: "overlay" | "oscillator";
  color: string;
  description: string;
};

export const INDICATORS: IndicatorDef[] = [
  { id: "sma", name: "Moving Average", params: "SMA 20", kind: "overlay", color: "#F59E0B", description: "Average close of the last 20 candles" },
  { id: "ema", name: "Exponential MA", params: "EMA 9", kind: "overlay", color: "#06B6D4", description: "Fast trend line weighted to recent candles" },
  { id: "bb", name: "Bollinger Bands", params: "20, 2", kind: "overlay", color: "#A855F7", description: "Volatility bands 2 std-devs around SMA 20" },
  { id: "traderSmart", name: "TraderSmart Mind", params: "SR / SF", kind: "overlay", color: "#22C55E", description: "Arrows on strong rise (SR) and strong fall (SF) candles" },
  { id: "stochRsi", name: "Stochastic RSI", params: "14, 14, 3, 3", kind: "oscillator", color: "#3B82F6", description: "Overbought above 80, oversold below 20" },
  { id: "rsi", name: "RSI", params: "14", kind: "oscillator", color: "#E879F9", description: "Relative strength, 70 / 30 levels" },
  { id: "macd", name: "MACD", params: "12, 26, 9", kind: "oscillator", color: "#2563EB", description: "Momentum line, signal line and histogram" },
];

export const OSCILLATOR_ORDER: IndicatorId[] = ["stochRsi", "rsi", "macd"];

const nanArr = (n: number) => new Array<number>(n).fill(NaN);

/** Simple moving average; a window containing NaN gives NaN. */
export function sma(v: number[], n: number): number[] {
  const out = nanArr(v.length);
  for (let i = n - 1; i < v.length; i++) {
    let s = 0;
    let ok = true;
    for (let j = i - n + 1; j <= i; j++) {
      if (!Number.isFinite(v[j])) { ok = false; break; }
      s += v[j];
    }
    if (ok) out[i] = s / n;
  }
  return out;
}

/** Exponential moving average seeded with the SMA of the first n valid values. */
export function ema(v: number[], n: number): number[] {
  const out = nanArr(v.length);
  const k = 2 / (n + 1);
  let start = v.findIndex(Number.isFinite);
  if (start < 0) return out;
  let seedEnd = start + n - 1;
  if (seedEnd >= v.length) return out;
  let s = 0;
  for (let j = start; j <= seedEnd; j++) {
    if (!Number.isFinite(v[j])) return out;
    s += v[j];
  }
  let prev = s / n;
  out[seedEnd] = prev;
  for (let i = seedEnd + 1; i < v.length; i++) {
    if (!Number.isFinite(v[i])) continue;
    prev = v[i] * k + prev * (1 - k);
    out[i] = prev;
  }
  return out;
}

export function bollinger(closes: number[], n = 20, mult = 2) {
  const mid = sma(closes, n);
  const upper = nanArr(closes.length);
  const lower = nanArr(closes.length);
  for (let i = n - 1; i < closes.length; i++) {
    if (!Number.isFinite(mid[i])) continue;
    let s = 0;
    for (let j = i - n + 1; j <= i; j++) s += (closes[j] - mid[i]) ** 2;
    const sd = Math.sqrt(s / n);
    upper[i] = mid[i] + mult * sd;
    lower[i] = mid[i] - mult * sd;
  }
  return { mid, upper, lower };
}

/** Wilder's RSI. */
export function rsi(closes: number[], n = 14): number[] {
  const out = nanArr(closes.length);
  if (closes.length <= n) return out;
  let g = 0;
  let l = 0;
  for (let i = 1; i <= n; i++) {
    const d = closes[i] - closes[i - 1];
    if (d >= 0) g += d; else l -= d;
  }
  let avgG = g / n;
  let avgL = l / n;
  const val = () => (avgL === 0 ? (avgG === 0 ? 50 : 100) : 100 - 100 / (1 + avgG / avgL));
  out[n] = val();
  for (let i = n + 1; i < closes.length; i++) {
    const d = closes[i] - closes[i - 1];
    avgG = (avgG * (n - 1) + Math.max(d, 0)) / n;
    avgL = (avgL * (n - 1) + Math.max(-d, 0)) / n;
    out[i] = val();
  }
  return out;
}

/** Stochastic RSI: %K = SMA3 of ((RSI - min RSI) / (max RSI - min RSI) * 100), %D = SMA3 of %K. */
export function stochRsi(closes: number[], rsiN = 14, stochN = 14, kN = 3, dN = 3) {
  const r = rsi(closes, rsiN);
  const raw = nanArr(closes.length);
  for (let i = stochN - 1; i < r.length; i++) {
    const w = r.slice(i - stochN + 1, i + 1);
    if (w.some((x) => !Number.isFinite(x))) continue;
    const mn = Math.min(...w);
    const mx = Math.max(...w);
    raw[i] = mx === mn ? 50 : ((r[i] - mn) / (mx - mn)) * 100;
  }
  const k = sma(raw, kN);
  const d = sma(k, dN);
  return { k, d };
}

export function macd(closes: number[], fast = 12, slow = 26, sig = 9) {
  const f = ema(closes, fast);
  const s = ema(closes, slow);
  const line = closes.map((_, i) => (Number.isFinite(f[i]) && Number.isFinite(s[i]) ? f[i] - s[i] : NaN));
  const signal = ema(line, sig);
  const hist = line.map((m, i) => (Number.isFinite(m) && Number.isFinite(signal[i]) ? m - signal[i] : NaN));
  return { line, signal, hist };
}

export type SmartSignal = "SR" | "SF" | null;

/**
 * TraderSmart Mind: flags a closed candle as a Strong Rise (SR) or Strong Fall (SF) when
 * its body is much larger than recent candles, it closes near its extreme and it agrees
 * with the short trend (EMA 5 vs EMA 13). Signals only print on closed candles (no repaint).
 */
export function traderSmart(candles: Candle[]): SmartSignal[] {
  const closes = candles.map((k) => k.close);
  const fast = ema(closes, 5);
  const slow = ema(closes, 13);
  const out: SmartSignal[] = candles.map(() => null);
  let lastSignalAt = -10;
  let lastSignal: SmartSignal = null;
  for (let i = 10; i < candles.length; i++) {
    const k = candles[i];
    if (k.forming || !Number.isFinite(fast[i]) || !Number.isFinite(slow[i])) continue;
    let avgBody = 0;
    for (let j = i - 10; j < i; j++) avgBody += Math.abs(candles[j].close - candles[j].open);
    avgBody /= 10;
    const body = Math.abs(k.close - k.open);
    const range = k.high - k.low;
    if (range <= 0 || avgBody <= 0) continue;
    const strong = body >= avgBody * 1.4 && body / range >= 0.55;
    if (!strong) continue;
    const sig: SmartSignal =
      k.close > k.open && k.close > fast[i] && fast[i] > slow[i] ? "SR" :
      k.close < k.open && k.close < fast[i] && fast[i] < slow[i] ? "SF" : null;
    if (!sig) continue;
    if (sig === lastSignal && i - lastSignalAt < 3) continue; // avoid stacked repeats
    out[i] = sig;
    lastSignal = sig;
    lastSignalAt = i;
  }
  return out;
}
