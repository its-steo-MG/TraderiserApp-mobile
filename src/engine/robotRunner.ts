import { notifyLocal } from "@/lib/notifications";
import { contractLabel, needsBarrier, opposite, type ContractType } from "./contracts";
import { marketById } from "./markets";
import { robotById } from "./robots";

/**
 * S-Digit robot runner. Places real backend digit contracts (place-digit)
 * with the configured stake / martingale. Session P/L is tracked locally
 * for target / stop / max-runs.
 *
 * Stores are loaded lazily via require() so Metro circular imports cannot
 * leave useRobot / useWallet undefined (which caused getState crashes).
 */
let runId = 0;

const r2 = (n: number) => Math.round(n * 100) / 100;
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

function useRobot() {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  return require("@/store/robot").useRobot;
}
function useWallet() {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  return require("@/store/wallet").useWallet;
}
function useAccounts() {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  return require("@/store/accounts").useAccounts;
}
function useUI() {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  return require("@/store/ui").useUI;
}
async function placeContract(params: any) {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { placeContract: pc } = require("./tradeEngine");
  return pc(params);
}

function availableBalance(): number {
  try {
    const st = useAccounts().getState();
    const active = st.accounts.find((a: any) => a.id === st.activeId);
    const fromAccount = Number(active?.balance) || 0;
    if (Number.isFinite(fromAccount) && fromAccount > 0) return fromAccount;
  } catch {}
  try {
    const w = useWallet().getState().balance;
    if (Number.isFinite(w) && w > 0) return w;
  } catch {}
  return 0;
}

export function stopRobot(reason = "Stopped by user") {
  try {
    const s = useRobot().getState();
    if (!s?.running) return;
    runId++;
    s.setRunning(false);
    s.log("warn", reason);
    const m =
      s.finishedMarketName ||
      s.config?.marketName ||
      (s.config?.marketId && !/^\d+$/.test(String(s.config.marketId)) ? s.config.marketId : null) ||
      "Volatility Market";
    const r = s.finishedRobotName || s.config?.robotName || null;
    s.setFinished("manual", s.stats?.pnl ?? null, m, r);
  } catch {
    runId++;
  }
}

export function pauseRobot(paused: boolean) {
  try {
    const s = useRobot().getState();
    if (!s?.running) return;
    s.setPaused(paused);
    s.log("info", paused ? "Paused" : "Resumed");
  } catch {}
}

export async function startRobot() {
  const storeApi = useRobot();
  if (!storeApi?.getState) {
    console.warn("[robotRunner] useRobot store not ready");
    return;
  }
  const store = storeApi.getState();
  if (store.running) return;
  const cfg = { ...store.config };

  if (!cfg.marketId) {
    store.log("warn", "Select a volatility market before starting the robot");
    return;
  }

  try {
    await Promise.all([
      useWallet().getState().fetchWallets?.() ?? Promise.resolve(),
      useAccounts().getState().fetchAccounts?.() ?? Promise.resolve(),
    ]);
  } catch {}

  const myRun = ++runId;
  store.setRunning(true);
  store.setSessionStart(Date.now());
  store.setStats({ runs: 0, wins: 0, losses: 0, pnl: 0, currentStake: cfg.baseStake });
  try {
    useUI().getState().set({ runPanelOpen: true, robotConfigOpen: false, robotArmed: false });
  } catch {}

  const robotName =
    cfg.robotName ||
    robotById(cfg.robotId)?.name ||
    (cfg.backendRobotId ? `Robot #${cfg.backendRobotId}` : null) ||
    "Robot";
  // Prefer stored display name; never show bare numeric market id in user-facing messages
  const rawMarket = cfg.marketName || marketById(cfg.marketId)?.name || "";
  const marketLabel =
    rawMarket && !/^\d+$/.test(String(rawMarket))
      ? rawMarket
      : cfg.marketName || "Volatility Market";

  store.log(
    "info",
    `${robotName} started on ${marketLabel}: ${contractLabel(cfg.contract)}${
      needsBarrier(cfg.contract) ? ` ${cfg.barrier}` : ""
    }, stake ${cfg.baseStake}, ${cfg.martingale ? `martingale x${cfg.multiplier}` : "flat stake"}`,
  );

  let stake = cfg.baseStake;
  let type: ContractType = cfg.contract;
  let barrier = cfg.barrier;
  let runs = 0;
  let wins = 0;
  let losses = 0;
  let pnl = 0;

  const end = (
    msg: string,
    level: "info" | "warn" = "info",
    reason: "target" | "stoploss" | "maxruns" | "manual" | "insufficient" | "batch" | null = null,
  ) => {
    if (myRun !== runId) return;
    runId++;
    try {
      const s = useRobot().getState();
      s.setRunning(false);
      s.log(level, msg);
      if (reason) s.setFinished(reason, pnl, marketLabel, robotName);
    } catch {}
    try {
      notifyLocal("Robot stopped", `${msg}. Session P/L: ${pnl >= 0 ? "+" : ""}${pnl.toFixed(2)}`);
    } catch {}
  };

  try {
    useRobot().getState().setFinished(null, null, null, null);
  } catch {}

  while (myRun === runId) {
    try {
      if (useRobot().getState().paused) {
        await sleep(300);
        continue;
      }
    } catch {
      await sleep(300);
      continue;
    }
    if (runs >= cfg.maxRuns) return end(`Max runs (${cfg.maxRuns}) reached`, "info", "maxruns");
    if (pnl >= cfg.targetProfit) return end(`${marketLabel} reached Target Profit! Final Profit: +$${pnl.toFixed(2)}`, "info", "target");
    if (-pnl >= cfg.stopLoss) return end(`Maximum Stop Loss Reached: -$${Math.abs(pnl).toFixed(2)}`, "warn", "stoploss");

    const room = r2(cfg.stopLoss + pnl);
    if (stake > room) {
      if (room < 0.5) return end("Next stake would exceed stop loss", "warn", "stoploss");
      stake = room;
    }

    let bal = availableBalance();
    if (bal < stake) {
      try {
        await useAccounts().getState().fetchAccounts?.();
      } catch {}
      bal = availableBalance();
      if (bal < stake) {
        return end(`Not enough balance (need $${stake.toFixed(2)}, have $${bal.toFixed(2)})`, "warn", "insufficient");
      }
    }

    try {
      useRobot().getState().setStats({ currentStake: stake });
    } catch {}

    try {
      const backendMarketId = /^\d+$/.test(String(cfg.marketId)) ? Number(cfg.marketId) : undefined;
      const t = await placeContract({
        marketId: cfg.marketId,
        type,
        barrier,
        stake,
        durationTicks: cfg.durationTicks || 1,
        origin: "robot",
        backendMarketId,
        robotId: cfg.backendRobotId ?? undefined,
      });
      if (myRun !== runId && t.status === "open") break;
      runs++;
      pnl = r2(pnl + (Number(t.profit) || 0));
      const label = `${contractLabel(type)}${needsBarrier(type) ? ` ${barrier}` : ""}`;
      if (t.status === "won") {
        wins++;
        useRobot().getState().log(
          "win",
          `#${runs} ${label} WON  ${t.entryQuote ?? "—"} → ${t.exitQuote ?? "—"}  digit ${t.exitDigit ?? "—"}  +${Number(t.profit).toFixed(2)}  (P/L ${pnl.toFixed(2)})`,
        );
        stake = cfg.baseStake;
        type = cfg.contract;
        barrier = cfg.barrier;
      } else if (t.status === "lost") {
        losses++;
        useRobot().getState().log(
          "loss",
          `#${runs} ${label} lost  ${t.entryQuote ?? "—"} → ${t.exitQuote ?? "—"}  digit ${t.exitDigit ?? "—"}  ${Number(t.profit).toFixed(2)}  (P/L ${pnl.toFixed(2)})`,
        );
        if (cfg.martingale) stake = r2(stake * cfg.multiplier);
        if (cfg.switchOnLoss) ({ type, barrier } = opposite(type, barrier));
      } else {
        useRobot().getState().log("warn", `#${runs} refunded / void (${t.status})`);
      }
      useRobot().getState().setStats({ runs, wins, losses, pnl, currentStake: stake });
      try {
        await Promise.all([
          useWallet().getState().fetchWallets?.() ?? Promise.resolve(),
          useAccounts().getState().fetchAccounts?.() ?? Promise.resolve(),
        ]);
      } catch {}
      if (pnl >= cfg.targetProfit)
        return end(`${marketLabel} reached Target Profit! Final Profit: +$${pnl.toFixed(2)}`, "info", "target");
      if (-pnl >= cfg.stopLoss)
        return end(`Maximum Stop Loss Reached: -$${Math.abs(pnl).toFixed(2)}`, "warn", "stoploss");
    } catch (e) {
      const msg = e instanceof Error ? e.message : "Trade failed";
      try {
        useRobot().getState().log("warn", `Trade error: ${msg}`);
      } catch {}
      const fatal = /insufficient|not enough|not found|not available|forbidden|401|403/i.test(msg);
      if (fatal) return end(msg, "warn", "insufficient");
      await sleep(1200);
      continue;
    }
    await sleep(400);
  }
}
