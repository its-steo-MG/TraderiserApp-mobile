// Backend-authoritative tick feed for digits trading.
// Connects to the Django Channels WebSocket at /ws/ticks/

import { env } from "@/config/env";

export type BackendTick = {
  market: string;
  price: number;
  lastDigit: number;
  timestamp: number;
};

type Listener = (tick: BackendTick) => void;

/** Smooth seed so a market never opens as a one-point zig-zag. */
function seedHistory(market: string, count = 80): BackendTick[] {
  const name = market.toLowerCase();
  let price = 1000;
  if (name.includes("boom") || name.includes("crash")) price = 5000 + Math.random() * 2000;
  else if (name.includes("100")) price = 1500;
  else if (name.includes("75")) price = 12000;
  else if (name.includes("50")) price = 250;
  else if (name.includes("25")) price = 2800;
  else if (name.includes("10")) price = 6200;
  else if (name.includes("jump")) price = 800;
  else if (name.includes("range")) price = 400;
  const now = Date.now();
  const out: BackendTick[] = [];
  const base = price;
  const amp = base * 0.004; // 0.4% waves, visible like the PWA
  for (let i = 0; i < count; i++) {
    const wave = Math.sin(i / 6) * amp + Math.sin(i / 2.5) * amp * 0.4;
    const noise = (Math.random() - 0.5) * amp * 0.3;
    const p = Math.max(1, base + wave + noise);
    const lastDigit = Math.abs(Math.round(p * 100)) % 10;
    out.push({ market, price: Math.round(p * 100) / 100, lastDigit, timestamp: now - (count - i) * 1000 });
  }
  return out;
}

function wsUrl() {
  const base = env.apiBaseUrl || "http://192.168.1.68:8000";
  const http = base.replace(/\/$/, "");
  const ws = http.startsWith("https") ? http.replace("https", "wss") : http.replace("http", "ws");
  return `${ws}/ws/ticks/`;
}

class BackendTickFeed {
  private ws: WebSocket | null = null;
  private listeners = new Set<Listener>();
  private history: BackendTick[] = [];
  private byMarket = new Map<string, BackendTick[]>();
  private currentMarket: string | null = null;
  private reconnectTimer: ReturnType<typeof setTimeout> | null = null;
  private intentionalClose = false;

  start() {
    if (this.ws && (this.ws.readyState === WebSocket.OPEN || this.ws.readyState === WebSocket.CONNECTING)) return;
    this.intentionalClose = false;
    this.connect();
  }

  stop() {
    this.intentionalClose = true;
    if (this.reconnectTimer) clearTimeout(this.reconnectTimer);
    this.ws?.close();
    this.ws = null;
  }

  setMarket(market: string) {
    if (this.currentMarket && this.currentMarket !== market) {
      this.send({ action: "unsubscribe", market: this.currentMarket });
    }
    this.currentMarket = market;
    this.history = (this.byMarket.get(market) || []).filter((t) => t.market === market && Number.isFinite(t.price) && t.price > 1);
    this.send({ action: "subscribe", market });
    const last = this.history[this.history.length - 1];
    if (last) this.listeners.forEach((fn) => fn(last));
  }

  /** Ask the server for history of every market without changing the chart. */
  collectAll(markets: string[]) {
    this.send({ action: "subscribe_all", markets });
  }

  subscribe(fn: Listener) {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  getHistory(): BackendTick[] {
    return this.history.slice();
  }

  getMarketHistory(name: string): BackendTick[] {
    return (this.byMarket.get(name) || []).slice();
  }

  private connect() {
    try {
      this.ws = new WebSocket(wsUrl());
    } catch {
      this.scheduleReconnect();
      return;
    }
    this.ws.onopen = () => {
      if (this.currentMarket) this.send({ action: "subscribe", market: this.currentMarket });
    };
    this.ws.onmessage = (ev) => {
      try {
        const msg = JSON.parse(String(ev.data));
        if (msg.type === "history" && Array.isArray(msg.ticks)) {
          const ticks: BackendTick[] = msg.ticks.map((raw: any) => ({
            market: raw.market,
            price: Number(raw.price),
            lastDigit: Number(raw.last_digit),
            timestamp: Number(raw.timestamp),
          }));
          const incoming = ticks.filter((t) => Number.isFinite(t.price) && t.price > 1).slice(-300);
          if (incoming.length && incoming[0]?.market) {
            this.byMarket.set(incoming[0].market, incoming);
            if (incoming[0].market === this.currentMarket) {
              this.history = incoming;
              const tip = this.history[this.history.length - 1];
              if (tip) this.listeners.forEach((fn) => fn(tip));
            }
          }
        } else if (msg.type === "tick" && msg.tick) {
          const raw = msg.tick;
          const tick: BackendTick = {
            market: raw.market,
            price: Number(raw.price),
            lastDigit: Number(raw.last_digit),
            timestamp: Number(raw.timestamp),
          };
          if (!Number.isFinite(tick.price) || tick.price <= 1) return;
          if (tick.market && tick.market !== this.currentMarket) {
            const prev = this.byMarket.get(tick.market) || [];
            this.byMarket.set(tick.market, [...prev, tick].slice(-300));
            return;
          }
          this.history = [...this.history, tick].slice(-300);
          if (tick.market) this.byMarket.set(tick.market, this.history.slice());
          this.listeners.forEach((fn) => fn(tick));
        }
      } catch {}
    };
    this.ws.onclose = () => {
      this.ws = null;
      if (!this.intentionalClose) this.scheduleReconnect();
    };
    this.ws.onerror = () => this.ws?.close();
  }

  private send(data: object) {
    if (this.ws?.readyState === WebSocket.OPEN) this.ws.send(JSON.stringify(data));
  }

  private scheduleReconnect() {
    if (this.reconnectTimer) clearTimeout(this.reconnectTimer);
    this.reconnectTimer = setTimeout(() => this.connect(), 2000);
  }
}

export const backendTickFeed = new BackendTickFeed();
