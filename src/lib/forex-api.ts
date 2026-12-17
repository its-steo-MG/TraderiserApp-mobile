import { api } from "./api";

export type ForexPair = { id: number; name: string; quote_currency?: string; base_currency?: string };
export type ForexRobot = {
  id: number;
  name: string;
  image_url?: string;
  image?: string;
  description: string;
  price: number;
  discounted_price?: number;
  effective_price: number;
  win_rate_normal: number;
  win_rate_sashi: number;
  is_ea?: boolean;
  max_open_positions?: number;
};
export type UserRobot = {
  id: number;
  robot: ForexRobot;
  is_running: boolean;
  purchased_at: string;
  last_trade_time?: string;
  is_ea?: boolean;
  max_open_positions?: number;
};
export type Position = {
  id: number;
  pair: { id: number; name: string };
  direction: "buy" | "sell";
  volume_lots: number;
  entry_price: number;
  floating_p_l?: number;
  time_frame?: string;
  account_platform?: string;
  account_type?: string;
};
export type ClosedTrade = {
  id: number;
  position: { pair: { name: string }; direction: string; volume_lots: number; time_frame: string; entry_price: number };
  close_price: number;
  realized_p_l: number;
  close_reason: string;
  close_time: string;
};

/** Exact endpoints from forex/urls.py */
export const forexApi = {
  getPairs: () => api.get<{ pairs: ForexPair[] }>("/api/forex/pairs/"),
  getCurrentPrice: (pairId: number) => api.get<{ current_price: number }>(`/api/forex/current-price/${pairId}/`),
  getCurrentPrices: (ids: number[]) => api.get<{ prices: Record<string, number> }>(`/api/forex/current-prices/?ids=${ids.join(",")}`),
  getRobots: (eaOnly = false) => api.get<{ robots: ForexRobot[] }>(`/api/forex/robots/${eaOnly ? "?ea_only=1" : ""}`),
  getMyRobots: () => api.get<{ user_robots: UserRobot[] }>("/api/forex/my-robots/"),
  purchaseRobot: (robotId: number, accountType?: string) =>
    api.post(`/api/forex/robots/${robotId}/purchase/`, { account_type: accountType }),
  toggleRobot: (userRobotId: number, payload?: { stake?: number; pair_id?: number; timeframe?: string }) =>
    api.post<{ is_running?: boolean; message?: string }>(`/api/forex/robots/${userRobotId}/toggle/`, payload),
  getLogs: (userRobotId: number) => api.get(`/api/forex/robot-logs/user-robot/${userRobotId}/`),
  getPositions: () => api.get<{ positions: Position[] }>("/api/forex/positions/"),
  placeOrder: (body: { pair_id: number; direction: "buy" | "sell"; volume_lots: number; sl?: number; tp?: number; time_frame?: string }) =>
    api.post("/api/forex/orders/place/", body),
  closePosition: (id: number) => api.post(`/api/forex/positions/${id}/close/`),
  closeAll: () => api.post("/api/forex/positions/close-all/"),
  closeEAPositions: (userRobotId: number) => api.post(`/api/forex/positions/close-ea/${userRobotId}/`),
  getHistory: () => api.get<{ results?: ClosedTrade[]; trades?: ClosedTrade[] }>("/api/forex/history/"),
  createProFx: () => api.post("/api/accounts/additional/", { account_type: "pro-fx" }),
};
