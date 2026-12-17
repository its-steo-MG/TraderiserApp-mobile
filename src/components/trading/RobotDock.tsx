import { tok } from "@/components/trading/tokens";
import { Pressable, Text, View } from "react-native";
import { ChevronUp, Pause, Play, Square } from "lucide-react-native";
import { useRobot } from "@/store/robot";
import { useUI } from "@/store/ui";
import { pauseRobot, startRobot, stopRobot } from "@/engine/robotRunner";
import { robotById } from "@/engine/robots";
import { useRobotSession } from "./useRobotSession";
import { c, signed } from "@/theme";

/** Minimised robot console that sits above the bottom nav while the chart stays visible. */
export function RobotDock() {
  const { running, paused } = useRobot();
  const session = useRobotSession();
  const setUI = useUI((u) => u.set);
  const armed = useUI((u) => u.robotArmed) && !running;
  const robotName = robotById(useRobot.getState().config.robotId)?.name ?? "Robot";
  if (!running && !armed && session.length === 0) return null;

  const latest = session[0];
  const open = latest?.status === "open";
  const lastSettled = session.find((t) => t.status !== "open");
  const phase = open ? "open" : lastSettled ? (lastSettled.status === "won" ? "won" : "lost") : "idle";
  // path is only present on local/demo tick-path trades; bulk/backend trades may omit it
  const pathLen = latest?.path?.length ?? 0;
  const ticks = (latest?.durationTicks ?? 1) + 1;
  const progress = open ? Math.min(100, (pathLen / ticks) * 100) : phase === "idle" ? 0 : 100;
  const text =
    armed ? `${robotName} armed · tap RUN` : !running ? "Session ended" : paused ? "Paused" : phase === "open" ? "Contract running" : phase === "won" ? `Won ${signed(lastSettled!.profit)}` : phase === "lost" ? `Lost ${signed(lastSettled!.profit)}` : "Waiting for contract";
  const color = phase === "won" ? c.emeraldLight : phase === "lost" ? c.roseLight : c.text;
  const bar = phase === "won" ? c.emerald : phase === "lost" ? c.rose : c.blue500;

  return (
    <View style={{ paddingHorizontal: 12, paddingBottom: 8 }}>
      <View style={{ borderRadius: 16, borderWidth: 1, borderColor: c.border, backgroundColor: c.bg, overflow: "hidden" }}>
        <Pressable onPress={() => setUI(armed ? { robotConfigOpen: true } : { runPanelOpen: true })} style={{ alignItems: "center", paddingVertical: 4, borderBottomWidth: 1, borderBottomColor: c.border }}>
          <ChevronUp size={16} color={tok().mutedFg} />
        </Pressable>
        <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
          {running ? (
            <Pressable onPress={() => pauseRobot(!paused)} style={{ width: 92, height: 40, backgroundColor: c.amber, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6, borderBottomLeftRadius: 16 }}>
              {paused ? <Play size={15} color="#fff" fill="#fff" /> : <Pause size={15} color="#fff" fill="#fff" />}
              <Text style={{ color: "#fff", fontWeight: "800", fontSize: 12 }}>{paused ? "Resume" : "Pause"}</Text>
            </Pressable>
          ) : (
            <Pressable
              accessibilityLabel="Run robot"
              onPress={() => {
                if (armed) {
                  setUI({ robotArmed: false, runPanelOpen: true });
                  startRobot();
                } else setUI({ robotConfigOpen: true });
              }}
              style={{ width: 92, height: 40, backgroundColor: c.emerald600, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6, borderBottomLeftRadius: 16 }}>
              <Play size={15} color="#fff" fill="#fff" />
              <Text style={{ color: "#fff", fontWeight: "800", fontSize: 12 }}>Run</Text>
            </Pressable>
          )}
          <View style={{ flex: 1, alignItems: "center", gap: 4, paddingHorizontal: 10 }}>
            <Text numberOfLines={1} style={{ color, fontSize: 11, fontWeight: "700" }}>
              {text}
            </Text>
            <View style={{ height: 6, width: "100%", maxWidth: 160, borderRadius: 3, backgroundColor: tok().muted, overflow: "hidden" }}>
              <View style={{ height: 6, width: `${progress}%`, backgroundColor: bar, borderRadius: 3 }} />
            </View>
          </View>
          <Pressable onPress={() => (armed ? setUI({ robotArmed: false }) : stopRobot())} disabled={!running && !armed} style={{ width: 92, height: 40, backgroundColor: c.rose600, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6, borderBottomRightRadius: 16, opacity: running || armed ? 1 : 0.5 }}>
            <Square size={14} color="#fff" fill="#fff" />
            <Text style={{ color: "#fff", fontWeight: "800", fontSize: 12 }}>{armed ? "Close" : "Stop"}</Text>
          </Pressable>
        </View>
      </View>
    </View>
  );
}
