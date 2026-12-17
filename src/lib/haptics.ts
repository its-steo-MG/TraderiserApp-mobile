import * as Haptics from "expo-haptics";
import { Platform } from "react-native";
import { useSettings } from "@/store/settings";

export function tap(kind: "light" | "success" | "error" = "light") {
  if (Platform.OS === "web" || !useSettings.getState().haptics) return;
  if (kind === "light") Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
  else
    Haptics.notificationAsync(
      kind === "success" ? Haptics.NotificationFeedbackType.Success : Haptics.NotificationFeedbackType.Error,
    ).catch(() => {});
}
