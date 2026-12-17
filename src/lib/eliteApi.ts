import { api } from "@/lib/api";

/** Paths match the PWA (`/api` + `/trading/elite/...`). */

export type EliteRobotConfig = {
  id: number;
  robot: number;
  robot_name?: string;
  timeframe: string;
  stake: string | number;
  target_profit: string | number;
  target_market: string;
  config_code?: string;
  code_used?: boolean;
  is_running?: boolean;
  is_paused?: boolean;
  is_pro?: boolean;
  pro_upgraded_at?: string | null;
  current_profit?: string | number;
  status_message?: string;
  last_entry?: string;
  run_started_at?: string | null;
  expected_duration_hours?: number;
};

export type EliteRunStatus = {
  is_running: boolean;
  is_paused?: boolean;
  is_pro?: boolean;
  current_profit: string | number;
  target_profit: string | number;
  status_message: string;
  last_entry: string;
  progress_percent: number;
  time_remaining_seconds: number;
  target_reached: boolean;
  stake?: string | number;
  market?: string;
  timeframe?: string;
};

export type EliteProSTKResponse = {
  message: string;
  payment_id: number;
  checkout_request_id: string;
  amount_usd: string;
  amount_kes: number;
  exchange_rate: string;
  phone_number: string;
};

export type EliteProPaymentStatus = {
  payment_id: number;
  status: "pending" | "processing" | "success" | "failed" | "cancelled";
  amount_kes: number;
  amount_usd: string;
  mpesa_receipt: string;
  result_desc: string;
  is_pro: boolean;
};

export const validateEliteCode = (config_code: string) =>
  api.post<{ valid: boolean; config: EliteRobotConfig }>("/api/trading/elite/validate-code/", {
    config_code,
  });

export const startEliteRun = (account_type = "standard") =>
  api.post<{
    message: string;
    config: EliteRobotConfig;
    expected_duration_seconds: number;
    is_running?: boolean;
  }>("/api/trading/elite/start/", { account_type });

export const getEliteStatus = (account_type = "standard") =>
  api.get<EliteRunStatus>(`/api/trading/elite/status/?account_type=${encodeURIComponent(account_type)}`);

export const resetEliteRun = () =>
  api.post<{ message: string; config: EliteRobotConfig }>("/api/trading/elite/reset/", {});

export const stopEliteRun = () =>
  api.post<{ message: string; current_profit: string | number }>("/api/trading/elite/stop/", {});

export const initiateEliteProMpesa = (phone_number: string) =>
  api.post<EliteProSTKResponse>("/api/trading/elite/upgrade-pro/", { phone_number });

export const getEliteProPaymentStatus = (paymentId: number) =>
  api.get<EliteProPaymentStatus>(`/api/trading/elite/pro-payment/${paymentId}/`);

export const activateElitePro = (paymentId: number) =>
  api.post<{
    message: string;
    is_pro: boolean;
    is_paused: boolean;
    is_running: boolean;
  }>(`/api/trading/elite/pro-payment/${paymentId}/activate/`, {});

export const getEliteConfig = () =>
  api.get<{ config: EliteRobotConfig | null }>("/api/trading/elite/config/");

export const saveEliteConfig = (data: {
  timeframe: string;
  stake: number;
  target_profit: number;
  target_market: string;
}) =>
  api.post<{
    config: EliteRobotConfig;
    config_code?: string;
    email_sent?: boolean;
    message?: string;
  }>("/api/trading/elite/config/", data);
