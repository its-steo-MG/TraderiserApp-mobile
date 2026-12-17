import { create } from "zustand";
import { persist } from "zustand/middleware";
import { env, type TickSource } from "@/config/env";
import { jsonStorage } from "./storage";

type SettingsState = {
  tickSource: TickSource;
  notifications: boolean;
  haptics: boolean;
  defaultMarket: string;
  kyc: "none" | "review" | "approved";
  theme: "dark" | "light";
  glass: "clear" | "frosted" | "solid";
  set: (patch: Partial<Omit<SettingsState, "set">>) => void;
};

export const useSettings = create<SettingsState>()(
  persist(
    (set) => ({
      tickSource: env.defaultTickSource,
      notifications: true,
      haptics: true,
      defaultMarket: "SYN50",
      kyc: "none",
      theme: "dark",
      glass: "clear",
      set: (patch) => set(patch),
    }),
    { name: "demo.settings", storage: jsonStorage },
  ),
);
