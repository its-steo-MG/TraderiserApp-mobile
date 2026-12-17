import { create } from "zustand";

type UIState = {
  sidebarOpen: boolean;
  robotConfigOpen: boolean;
  runPanelOpen: boolean;
  /** Robot configured and minimised to the dock, waiting for RUN. */
  robotArmed: boolean;
  topUpOpen: boolean;
  mt5Symbol: string;
  set: (p: Partial<Omit<UIState, "set">>) => void;
};

export const useUI = create<UIState>((set) => ({
  sidebarOpen: false,
  robotConfigOpen: false,
  runPanelOpen: false,
  robotArmed: false,
  topUpOpen: false,
  mt5Symbol: "EURUSD",
  set: (p) => set(p),
}));
