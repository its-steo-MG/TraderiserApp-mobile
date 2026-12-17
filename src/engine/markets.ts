/**
 * Markets come from the backend (/api/trading/markets/).
 * This file only keeps a thin helper for places that still need a display name.
 */
export type Market = {
  id: string;
  name: string;
  decimals: number;
  startPrice?: number;
  volatility?: number;
  publicSymbol?: string;
};

/** @deprecated Use backend markets from /api/trading/markets/ */
export const MARKETS: Market[] = [];

/** Display helper. Prefer the name stored on the trade or from the backend list. */
export const marketById = (id: string): Market => ({
  id,
  name: id,
  decimals: 2,
});

type MarketLike = { name?: string; display_name?: string | null; market_type?: unknown };

function marketText(m: MarketLike) {
  const t = m.market_type as any;
  const typeName = typeof t === "string" ? t : t?.name ?? "";
  return `${m.name || ""} ${m.display_name || ""} ${typeName}`.toLowerCase();
}

const SYNTHETIC = /volatility|synthetic|boom|crash|jump|range|step/;

/** Digit Trading: Volatility, Crash, Boom, Jump, Range Break (and Step) indices only. */
export function isSyntheticMarket(m: MarketLike): boolean {
  return SYNTHETIC.test(marketText(m));
}

const QUOTE = "(usdt|usdc|usd|eur|gbp|jpy|chf|cad|aud|nzd|btc|eth)";
const PAIR = new RegExp(`^[a-z]{2,6}[\\/_\\- ]?${QUOTE}$`);
const COINS = /\b(btc|eth|xrp|sol|bnb|ada|doge|ltc|dot|trx|usdt|bitcoin|ethereum|crypto)\b/;

/** Trading page: Forex and Crypto only (EURUSD, GBPJPY, BTCUSDT, ETH/USD ...). */
export function isForexOrCryptoMarket(m: MarketLike): boolean {
  if (isSyntheticMarket(m)) return false;
  const text = marketText(m);
  if (/forex|\bfx\b|currenc|crypto/.test(text)) return true;
  const names = [m.name, m.display_name].filter(Boolean).map((n) => String(n).trim().toLowerCase());
  return names.some((n) => PAIR.test(n) || COINS.test(n));
}

export const marketByPublicSymbol = (_s: string) => undefined;
