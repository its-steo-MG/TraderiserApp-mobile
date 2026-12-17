import { create } from "zustand";
import { env, type TickSource } from "@/config/env";
import { lastDigit } from "./contracts";
import { MARKETS, marketById, marketByPublicSymbol, type Market } from "./markets";

/**
 * Single source of ticks for the whole app (charts, manual trades, robot).
 *
 * - "simulator": an unbiased Gaussian random walk, one tick per second per market.
 *   It never looks at who is trading or what they bet on.
 * - "public": a read-only public tick WebSocket. We only subscribe to prices.
 *   If it fails, we fall back to the simulator.
 */
export type Tick = { marketId: string; quote: number; epoch: number; digit: number };
type Listener = (t: Tick) => void;

type FeedStatus = { source: TickSource; state: "idle" | "connecting" | "live" | "fallback"; message?: string };
export const useFeedStatus = create<FeedStatus>(() => ({ source: "simulator", state: "idle" }));

const HISTORY = 1000;

function gaussian() {
  let u = 0;
  let v = 0;
  while (u === 0) u = Math.random();
  while (v === 0) v = Math.random();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
}

class TickHub {
  private source: TickSource = "simulator";
  private listeners = new Map<string, Set<Listener>>();
  private history = new Map<string, Tick[]>();
  private lastPrice = new Map<string, number>();
  private timers = new Map<string, ReturnType<typeof setInterval>>();
  private ws: WebSocket | null = null;
  private wsSubs = new Set<string>();
  private reconnectTimer: ReturnType<typeof setTimeout> | null = null;

  getSource() {
    return this.source;
  }

  setSource(source: TickSource) {
    if (source === this.source && useFeedStatus.getState().state !== "idle") return;
    const active = [...this.listeners.keys()].filter((k) => (this.listeners.get(k)?.size ?? 0) > 0);
    active.forEach((id) => this.stopStream(id));
    this.closeWs();
    this.source = source;
    useFeedStatus.setState({ source, state: source === "simulator" ? "live" : "connecting", message: undefined });
    active.forEach((id) => this.startStream(id));
  }

  getHistory(marketId: string): Tick[] {
    return this.history.get(marketId)?.slice() ?? [];
  }

  last(marketId: string): Tick | undefined {
    const h = this.history.get(marketId);
    return h?.[h.length - 1];
  }

  subscribe(marketId: string, fn: Listener): () => void {
    let set = this.listeners.get(marketId);
    if (!set) this.listeners.set(marketId, (set = new Set()));
    set.add(fn);
    if (set.size === 1) this.startStream(marketId);
    return () => {
      set!.delete(fn);
      if (set!.size === 0) this.stopStream(marketId);
    };
  }

  private emit(tick: Tick) {
    const h = this.history.get(tick.marketId) ?? [];
    const prev = h[h.length - 1];
    if (prev && prev.epoch === tick.epoch && prev.quote === tick.quote) return;
    h.push(tick);
    if (h.length > HISTORY) h.splice(0, h.length - HISTORY);
    this.history.set(tick.marketId, h);
    this.lastPrice.set(tick.marketId, tick.quote);
    this.listeners.get(tick.marketId)?.forEach((fn) => fn(tick));
  }

  // ---------- simulator ----------
  private simStep(m: Market) {
    const prev = this.lastPrice.get(m.id) ?? m.startPrice;
    const next = Math.max(prev * 0.5, prev * (1 + m.volatility * gaussian()));
    const quote = Number(next.toFixed(m.decimals));
    this.emit({ marketId: m.id, quote, epoch: Date.now(), digit: lastDigit(quote, m.decimals) });
  }

  private startSim(marketId: string) {
    if (this.timers.has(marketId)) return;
    const m = marketById(marketId);
    if (!this.history.get(marketId)?.length) {
      // Backfill so charts aren't empty on first open.
      const now = Date.now();
      let p = this.lastPrice.get(m.id) ?? m.startPrice;
      const backfill: Tick[] = [];
      for (let i = 300; i > 0; i--) {
        p = Number(Math.max(p * 0.5, p * (1 + m.volatility * gaussian())).toFixed(m.decimals));
        backfill.push({ marketId: m.id, quote: p, epoch: now - i * 1000, digit: lastDigit(p, m.decimals) });
      }
      this.history.set(m.id, backfill);
      this.lastPrice.set(m.id, p);
    }
    this.timers.set(marketId, setInterval(() => this.simStep(m), 1000));
  }

  private stopSim(marketId: string) {
    const t = this.timers.get(marketId);
    if (t) clearInterval(t);
    this.timers.delete(marketId);
  }

  // ---------- public read-only feed ----------
  private ensureWs() {
    if (this.ws && (this.ws.readyState === WebSocket.OPEN || this.ws.readyState === WebSocket.CONNECTING)) return;
    useFeedStatus.setState({ state: "connecting" });
    let ws: WebSocket;
    try {
      ws = new WebSocket(env.publicTicksWs);
    } catch {
      return this.fallback("Could not open the public tick stream");
    }
    this.ws = ws;
    ws.onopen = () => {
      useFeedStatus.setState({ state: "live", message: undefined });
      this.wsSubs.forEach((id) => this.wsSubscribe(id));
    };
    ws.onmessage = (ev) => {
      try {
        const msg = JSON.parse(String(ev.data));
        if (msg.error) return;
        if (msg.msg_type === "tick" && msg.tick) {
          const m = marketByPublicSymbol(msg.tick.symbol);
          if (!m) return;
          const quote = Number(msg.tick.quote);
          const dec = typeof msg.tick.pip_size === "number" ? msg.tick.pip_size : m.decimals;
          this.emit({ marketId: m.id, quote, epoch: msg.tick.epoch * 1000, digit: lastDigit(quote, dec) });
        } else if (msg.msg_type === "history" && msg.history) {
          const m = marketByPublicSymbol(msg.echo_req?.ticks_history);
          if (!m) return;
          const prices: number[] = msg.history.prices ?? [];
          const times: number[] = msg.history.times ?? [];
          const ticks = prices.map((q, i) => ({
            marketId: m.id,
            quote: Number(q),
            epoch: (times[i] ?? 0) * 1000,
            digit: lastDigit(Number(q), msg.pip_size ?? m.decimals),
          }));
          this.history.set(m.id, ticks.slice(-HISTORY));
        }
      } catch {
        /* ignore malformed */
      }
    };
    ws.onerror = () => this.fallback("Public tick stream unavailable, using simulator");
    ws.onclose = () => {
      if (this.ws === ws && this.source === "public" && this.wsSubs.size > 0) {
        this.reconnectTimer = setTimeout(() => this.ensureWs(), 3000);
      }
    };
  }

  private wsSubscribe(marketId: string) {
    const sym = marketById(marketId).publicSymbol;
    if (!sym || this.ws?.readyState !== WebSocket.OPEN) return;
    this.ws.send(JSON.stringify({ ticks_history: sym, count: 300, end: "latest", style: "ticks" }));
    this.ws.send(JSON.stringify({ ticks: sym, subscribe: 1 }));
  }

  private closeWs() {
    if (this.reconnectTimer) clearTimeout(this.reconnectTimer);
    this.reconnectTimer = null;
    const ws = this.ws;
    this.ws = null;
    this.wsSubs.clear();
    try {
      ws?.close();
    } catch {
      /* noop */
    }
  }

  private fallback(message: string) {
    const active = [...this.wsSubs];
    this.closeWs();
    this.source = "simulator";
    useFeedStatus.setState({ source: "simulator", state: "fallback", message });
    active.forEach((id) => this.startSim(id));
  }

  // ---------- routing ----------
  private startStream(marketId: string) {
    if (this.source === "public" && marketById(marketId).publicSymbol) {
      this.wsSubs.add(marketId);
      this.ensureWs();
      this.wsSubscribe(marketId);
    } else {
      this.startSim(marketId);
      if (useFeedStatus.getState().state === "idle") useFeedStatus.setState({ state: "live" });
    }
  }

  private stopStream(marketId: string) {
    this.stopSim(marketId);
    if (this.wsSubs.delete(marketId)) {
      const sym = marketById(marketId).publicSymbol;
      // Simplest correct unsubscribe: forget all and resubscribe the rest.
      if (this.ws?.readyState === WebSocket.OPEN && sym) {
        this.ws.send(JSON.stringify({ forget_all: "ticks" }));
        this.wsSubs.forEach((id) => this.ws?.send(JSON.stringify({ ticks: marketById(id).publicSymbol, subscribe: 1 })));
      }
      if (this.wsSubs.size === 0) this.closeWs();
    }
  }
}

export const tickHub = new TickHub();
export const allMarkets = MARKETS;
