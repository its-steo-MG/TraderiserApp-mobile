import { useState } from "react";
import { Image, ImageBackground, Linking, Modal, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { router } from "expo-router";
import { LinearGradient } from "expo-linear-gradient";
import { SafeAreaView } from "react-native-safe-area-context";
import { ChevronRight, HelpCircle, Mail, MessageCircle, TrendingUp, Users, X } from "lucide-react-native";
import { DemoBanner, DropShine } from "@/components/ui";
import { useSettings } from "@/store/settings";

const CHANNEL = "https://whatsapp.com/channel/0029VbBh1Yr4tRrntmwk9T3i";

function BetaPill({ small }: { small?: boolean }) {
  return (
    <LinearGradient colors={["#D946EF", "#EC4899", "#3B82F6"]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={st.beta}>
      <DropShine radius={999} />
      <Text style={{ color: "#fff", fontSize: small ? 10 : 11, fontWeight: "900", letterSpacing: 1.6 }}>V4.1 BETA</Text>
    </LinearGradient>
  );
}

function PlatformCard({ title, desc, colors, logo, mt5, onPress }: { title: string; desc: string; colors: [string, string]; logo?: number; mt5?: boolean; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={title} style={({ pressed }) => ({ transform: [{ scale: pressed ? 0.98 : 1 }] })}>
      <LinearGradient colors={colors} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={st.platform}>
        <DropShine radius={24} />
        <View style={st.platformLogo}>
          {logo ? <Image source={logo} style={{ width: 52, height: 52 }} resizeMode="contain" /> : <Text style={{ color: "#1D4ED8", fontWeight: "900", fontSize: 18 }}>{mt5 ? "MT5" : ""}</Text>}
        </View>
        <View style={{ flex: 1 }}>
          <Text style={{ color: "#111827", fontSize: 20, fontWeight: "700" }}>{title}</Text>
          <Text style={{ color: "#374151", fontSize: 14, marginTop: 4, lineHeight: 19 }}>{desc}</Text>
        </View>
        <ChevronRight size={26} color="#111827" />
      </LinearGradient>
    </Pressable>
  );
}

export default function Landing() {
  const dismissed = useSettings((s) => s.communityDismissed);
  const [popup, setPopup] = useState(!dismissed);
  const joined = () => {
    useSettings.getState().set({ communityDismissed: true });
    setPopup(false);
  };

  return (
    <ImageBackground source={require("../../assets/images/background.jpg")} resizeMode="cover" style={{ flex: 1 }}>
      <View style={[StyleSheet.absoluteFill, { backgroundColor: "rgba(0,0,0,0.70)" }]} />
      <SafeAreaView style={{ flex: 1 }}>
        <DemoBanner />
        <View style={st.header}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
            <View style={{ width: 32, height: 32, backgroundColor: "#fff", borderRadius: 8, alignItems: "center", justifyContent: "center" }}>
              <TrendingUp size={20} color="#000" />
            </View>
            <Text style={{ color: "#fff", fontSize: 20, fontWeight: "700" }}>Traderiser</Text>
            <BetaPill small />
          </View>
          <Pressable onPress={() => router.push("/login")} hitSlop={10}>
            <Text style={{ color: "#fff", fontSize: 16 }}>Log in</Text>
          </Pressable>
        </View>

        <ScrollView contentContainerStyle={{ flexGrow: 1, justifyContent: "center", padding: 18, gap: 32, maxWidth: 672, width: "100%", alignSelf: "center" }}>
          <View style={{ alignItems: "center", gap: 12 }}>
            <LinearGradient colors={["#FB923C", "#F97316"]} style={{ width: 92, height: 92, borderRadius: 46, alignItems: "center", justifyContent: "center", marginBottom: 8 }}>
              <TrendingUp size={46} color="#fff" />
            </LinearGradient>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 10, flexWrap: "wrap", justifyContent: "center" }}>
              <Text style={{ color: "#fff", fontSize: 32, fontWeight: "700" }}>TraderiserApp</Text>
              <BetaPill />
            </View>
            <Text style={{ color: "rgba(255,255,255,0.8)", fontSize: 19 }}>Choose Your Trading Platform</Text>
          </View>

          <View style={st.container}>
            <PlatformCard
              title="Traderiser"
              desc="Trade on our powerful terminal with Demo & Pro-FX practice accounts."
              colors={["#FFEDD5", "#FFF7ED"]}
              logo={require("../../assets/images/logo.png")}
              onPress={() => router.push("/login")}
            />
            <PlatformCard
              title="MT5-style"
              desc="Use your Traderiser account on the MT5-style terminal (virtual money)."
              colors={["#DBEAFE", "#EFF6FF"]}
              mt5
              onPress={() => router.push({ pathname: "/login", params: { platform: "mt5" } })}
            />
          </View>
        </ScrollView>
      </SafeAreaView>

      <Modal visible={popup} transparent animationType="fade" onRequestClose={() => setPopup(false)}>
        <View style={{ flex: 1, backgroundColor: "rgba(0,0,0,0.6)", justifyContent: "center", padding: 16 }}>
          <LinearGradient colors={["#111827", "#1F2937", "#111827"]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={st.popup}>
            <ScrollView contentContainerStyle={{ padding: 22 }}>
              <Pressable onPress={() => setPopup(false)} style={{ alignSelf: "flex-end", padding: 4 }} accessibilityLabel="Close">
                <X size={22} color="rgba(255,255,255,0.6)" />
              </Pressable>
              <Text style={{ color: "#fff", fontSize: 22, fontWeight: "700", textAlign: "center" }}>Welcome to Traderiser App! 🚀</Text>
              <Text style={{ color: "rgba(255,255,255,0.7)", fontSize: 13, textAlign: "center", marginTop: 4, marginBottom: 18 }}>Your journey to smart trading starts here.</Text>

              <View style={st.guide}>
                <View style={{ flexDirection: "row", alignItems: "center", gap: 8, marginBottom: 12 }}>
                  <HelpCircle size={18} color="#FACC15" />
                  <Text style={{ color: "#fff", fontWeight: "700" }}>How to Get Started</Text>
                </View>
                {[
                  ["Create a Traderiser Account", " first. This unlocks Traderiser, the MT5-style terminal and more."],
                  ["Open the MT5-style terminal", " from the sidebar. No separate login needed."],
                  ["Switch accounts", " any time: Demo for digits, MT5-style for forex."],
                ].map(([b, t], i) => (
                  <Text key={b} style={{ color: "rgba(255,255,255,0.9)", fontSize: 13, lineHeight: 19, marginBottom: 8 }}>
                    <Text style={{ color: "#4ADE80", fontWeight: "700" }}>{i + 1}. </Text>
                    <Text style={{ fontWeight: "700" }}>{b}</Text>
                    {t}
                  </Text>
                ))}
                <View style={{ borderTopWidth: 1, borderColor: "rgba(255,255,255,0.10)", paddingTop: 12, marginTop: 6, gap: 8 }}>
                  <View style={{ flexDirection: "row", gap: 8, alignItems: "center" }}>
                    <Mail size={16} color="#F87171" />
                    <Text style={{ color: "rgba(255,255,255,0.7)", fontSize: 12 }}>
                      Report fraud: <Text style={{ color: "#4ADE80", textDecorationLine: "underline" }} onPress={() => Linking.openURL("mailto:traderiserpro@gmail.com")}>traderiserpro@gmail.com</Text>
                    </Text>
                  </View>
                  <View style={{ flexDirection: "row", gap: 8, alignItems: "center" }}>
                    <Users size={16} color="#60A5FA" />
                    <Text style={{ color: "rgba(255,255,255,0.7)", fontSize: 12 }}>For help, visit <Text style={{ fontWeight: "700" }}>Customer Care</Text> in sidebar.</Text>
                  </View>
                </View>
              </View>

              <View style={{ flexDirection: "row", alignItems: "center", gap: 10, marginTop: 18 }}>
                <View style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: "#22C55E", alignItems: "center", justifyContent: "center" }}>
                  <MessageCircle size={20} color="#fff" />
                </View>
                <Text style={{ color: "#fff", fontSize: 17, fontWeight: "700" }}>Join TRADERISER WhatsApp</Text>
              </View>
              <Text style={{ color: "rgba(255,255,255,0.9)", fontSize: 13, lineHeight: 19, marginTop: 10 }}>
                Stay connected with market updates, expert tips, and community insights.{"\n"}
                <Text style={{ fontWeight: "700" }}>10K+ traders already rising together!</Text>
              </Text>
              <View style={{ marginTop: 8, gap: 2 }}>
                {["Daily forex & crypto updates", "Synthetic indices tips", "MT5 & Robot strategy breakdowns"].map((l) => (
                  <Text key={l} style={{ color: "rgba(255,255,255,0.7)", fontSize: 12 }}>• {l}</Text>
                ))}
              </View>
              <Pressable onPress={() => Linking.openURL(CHANNEL)} style={[st.join, { backgroundColor: "#16A34A", marginTop: 14 }]}>
                <DropShine radius={12} />
                <MessageCircle size={16} color="#fff" />
                <Text style={{ color: "#fff", fontWeight: "600" }}>Join Channel Now</Text>
              </Pressable>
              <Pressable onPress={joined} style={[st.join, { borderWidth: 1, borderColor: "rgba(34,197,94,0.3)", marginTop: 10 }]}>
                <DropShine radius={12} />
                <Text style={{ color: "#4ADE80", fontWeight: "600" }}>I Have Already Joined</Text>
              </Pressable>
              <Text style={{ color: "rgba(255,255,255,0.5)", fontSize: 12, textAlign: "center", marginTop: 10 }}>No spam – just value. Unsubscribe anytime.</Text>
            </ScrollView>
          </LinearGradient>
        </View>
      </Modal>
    </ImageBackground>
  );
}

const st = StyleSheet.create({
  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 16, paddingVertical: 14, borderBottomWidth: 1, borderColor: "rgba(255,255,255,0.10)" },
  beta: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999, borderWidth: 1, borderColor: "rgba(255,255,255,0.4)", overflow: "hidden" },
  container: { borderRadius: 24, padding: 22, gap: 18, backgroundColor: "rgba(255,255,255,0.10)", borderWidth: 1, borderColor: "rgba(255,255,255,0.20)" },
  platform: { flexDirection: "row", alignItems: "center", gap: 16, padding: 20, borderRadius: 24, overflow: "hidden" },
  platformLogo: { width: 64, height: 64, borderRadius: 32, backgroundColor: "rgba(255,255,255,0.6)", alignItems: "center", justifyContent: "center", overflow: "hidden" },
  popup: { maxHeight: "95%", width: "100%", maxWidth: 448, alignSelf: "center", borderRadius: 18, borderWidth: 1, borderColor: "rgba(255,255,255,0.20)", overflow: "hidden" },
  guide: { backgroundColor: "rgba(255,255,255,0.05)", borderWidth: 1, borderColor: "rgba(255,255,255,0.10)", borderRadius: 12, padding: 16 },
  join: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, paddingVertical: 12, borderRadius: 12, overflow: "hidden" },
});
