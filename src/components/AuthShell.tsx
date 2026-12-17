import { type ReactNode } from "react";
import { ImageBackground, KeyboardAvoidingView, Platform, ScrollView, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { DemoBanner } from "./ui";

/** background.jpg + black/70 overlay, centered glass card: same as the web login/signup pages. */
export function AuthShell({ children }: { children: ReactNode }) {
  return (
    <ImageBackground source={require("../../assets/images/background.jpg")} resizeMode="cover" style={{ flex: 1 }}>
      <View style={{ flex: 1, backgroundColor: "rgba(0,0,0,0.70)" }}>
        <SafeAreaView style={{ flex: 1 }}>
          <DemoBanner />
          <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : "height"} keyboardVerticalOffset={Platform.OS === "ios" ? 40 : 0}>
            <ScrollView contentContainerStyle={{ flexGrow: 1, justifyContent: "center", padding: 16 }} keyboardShouldPersistTaps="handled">
              <View
                style={{
                  backgroundColor: "rgba(255,255,255,0.05)",
                  borderColor: "rgba(255,255,255,0.20)",
                  borderWidth: 1,
                  borderRadius: 18,
                  padding: 22,
                  width: "100%",
                  maxWidth: 448,
                  alignSelf: "center",
                }}
              >
                {children}
              </View>
            </ScrollView>
          </KeyboardAvoidingView>
        </SafeAreaView>
      </View>
    </ImageBackground>
  );
}
