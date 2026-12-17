import { useQuery } from "@tanstack/react-query";
import { env } from "@/config/env";
import { MARKETS } from "@/engine/markets";
import { apiGet } from "./api";

/** Market catalogue. Local today; swap the queryFn for your own demo API later. */
export function useMarkets() {
  return useQuery({ queryKey: ["markets"], queryFn: async () => MARKETS, staleTime: Infinity });
}

/** Optional health check against EXPO_PUBLIC_API_BASE_URL. */
export function useApiHealth() {
  return useQuery({
    queryKey: ["api-health", env.apiBaseUrl],
    queryFn: () => apiGet<unknown>("/health"),
    enabled: !!env.apiBaseUrl,
    retry: 0,
  });
}
