import type { ContractType } from "./contracts";
import { useRobot } from "@/store/robot";

/**
 * Local demo presets used as default config when arming a digit robot.
 * Marketplace listing comes from the backend (/api/trading/robots/).
 */
export type RobotDef = {
  id: string;
  name: string;
  description: string;
  contract: ContractType;
  barrier: number;
  multiplier: number;
  accent: [string, string];
};

export const ROBOTS: RobotDef[] = [
  {
    id: "s-digit",
    name: "S-Digit Robot",
    description: "Digit robot with martingale stake sizing. Pick any digit contract and set your own risk limits.",
    contract: "even",
    barrier: 5,
    multiplier: 2,
    accent: ["#EC4899", "#9333EA"],
  },
  {
    id: "over-under",
    name: "Over/Under Runner",
    description: "Trades Over or Under a chosen digit and can switch side after a loss.",
    contract: "over",
    barrier: 3,
    multiplier: 1.6,
    accent: ["#2563EB", "#1E40AF"],
  },
  {
    id: "differ",
    name: "Differs Sentinel",
    description: "High-frequency Differs contracts with small payouts. Shows how fast martingale grows.",
    contract: "differs",
    barrier: 7,
    multiplier: 11,
    accent: ["#10B981", "#047857"],
  },
  {
    id: "rise-fall",
    name: "Rise/Fall Pulse",
    description: "Direction robot on short tick contracts. Good for seeing streaks in a random walk.",
    contract: "rise",
    barrier: 5,
    multiplier: 2,
    accent: ["#F59E0B", "#D97706"],
  },
];

/** Resolve display name for config modal — backend catalogue first, then local presets. */
export function robotById(id: string | null | undefined) {
  if (!id) return undefined;
  const local = ROBOTS.find((r) => r.id === id);
  if (local) return local;
  const backend = useRobot.getState().robots.find((r) => String(r.id) === String(id));
  if (backend) {
    return {
      id: String(backend.id),
      name: backend.name,
      description: backend.description || "",
      contract: (backend.default_digit_contract_type as ContractType) || "even",
      barrier: 5,
      multiplier: 2,
      accent: ["#EC4899", "#9333EA"] as [string, string],
    };
  }
  const owned = useRobot.getState().myRobots.find((ur) => String(ur.robot?.id) === String(id));
  if (owned?.robot) {
    return {
      id: String(owned.robot.id),
      name: owned.robot.name,
      description: owned.robot.description || "",
      contract: "even" as ContractType,
      barrier: 5,
      multiplier: 2,
      accent: ["#EC4899", "#9333EA"] as [string, string],
    };
  }
  return undefined;
}
