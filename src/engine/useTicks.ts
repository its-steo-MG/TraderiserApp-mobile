import { useEffect, useState } from "react";
import { tickHub, type Tick } from "./tickHub";

/** Live tick history for a market (re-renders on every tick). */
export function useTicks(marketId: string, limit = 120): Tick[] {
  const [ticks, setTicks] = useState<Tick[]>(() => tickHub.getHistory(marketId).slice(-limit));
  useEffect(() => {
    setTicks(tickHub.getHistory(marketId).slice(-limit));
    return tickHub.subscribe(marketId, () => setTicks(tickHub.getHistory(marketId).slice(-limit)));
  }, [marketId, limit]);
  return ticks;
}
