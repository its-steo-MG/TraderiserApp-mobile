import { useMemo } from "react";
import { useRobot } from "@/store/robot";
import { useTrades } from "@/store/trades";

/** Robot trades from the current (or most recent) robot session. */
export function useRobotSession() {
  const sessionStart = useRobot((r) => r.sessionStart);
  const trades = useTrades((s) => s.trades);
  return useMemo(
    () => (sessionStart ? trades.filter((t) => t.origin === "robot" && t.openedAt >= sessionStart) : []),
    [trades, sessionStart],
  );
}
