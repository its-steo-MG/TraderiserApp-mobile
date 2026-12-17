import { Alert, Platform } from "react-native";

export function confirm(title: string, msg: string, onOk: () => void, okText = "OK") {
  if (Platform.OS === "web") {
    if (globalThis.confirm?.(`${title}\n\n${msg}`)) onOk();
    return;
  }
  Alert.alert(title, msg, [
    { text: "Cancel", style: "cancel" },
    { text: okText, style: "destructive", onPress: onOk },
  ]);
}
