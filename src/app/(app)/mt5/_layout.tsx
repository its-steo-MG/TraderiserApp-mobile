import { Stack } from "expo-router";
import { View } from "react-native";
import { Mt5BottomNav } from "@/components/mt5/Mt5BottomNav";

export default function Mt5Layout() {
  return (
    <View style={{ flex: 1, backgroundColor: "#000" }}>
      <Stack screenOptions={{ headerShown: false, animation: "none", contentStyle: { backgroundColor: "#000" } }} />
      <Mt5BottomNav />
    </View>
  );
}
