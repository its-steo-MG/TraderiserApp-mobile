import { useState } from "react";
import { Image, Modal, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { router } from "expo-router";
import { LinearGradient } from "expo-linear-gradient";
import { SafeAreaView } from "react-native-safe-area-context";
import { Check, ChevronRight, Cpu, DollarSign, Shield, Sparkles, X, Zap, type LucideIcon } from "lucide-react-native";
import { DemoBanner, DropShine } from "@/components/ui";
import { useSettings } from "@/store/settings";

const FEATURES: { Icon: LucideIcon; title: string; desc: string; bg: [string, string]; iconBg: string; iconBorder: string; iconColor: string }[] = [
  { Icon: Cpu, title: "Unified Interface", desc: "TradeRiser & MT5-style terminal in one platform", bg: ["rgba(51,65,85,0.9)", "rgba(30,41,59,0.95)"], iconBg: "rgba(255,255,255,0.10)", iconBorder: "rgba(255,255,255,0.20)", iconColor: "#E2E8F0" },
  { Icon: Zap, title: "Lightning Fast", desc: "Instant execution on live simulated ticks", bg: ["rgba(17,94,89,0.85)", "rgba(19,78,74,0.95)"], iconBg: "rgba(45,212,191,0.15)", iconBorder: "rgba(45,212,191,0.25)", iconColor: "#99F6E4" },
  { Icon: Shield, title: "Safe Practice", desc: "Virtual money only, nothing real at risk", bg: ["rgba(55,48,163,0.85)", "rgba(30,27,75,0.95)"], iconBg: "rgba(129,140,248,0.15)", iconBorder: "rgba(129,140,248,0.25)", iconColor: "#C7D2FE" },
  { Icon: DollarSign, title: "Flexible Trading", desc: "From V$1 • Digits • Forex • Robots • 24/7", bg: ["rgba(146,64,14,0.8)", "rgba(28,25,23,0.95)"], iconBg: "rgba(251,191,36,0.15)", iconBorder: "rgba(251,191,36,0.25)", iconColor: "#FDE68A" },
];

const TERMS = [
  { title: "● Practice Environment", color: "#34D399", text: "TradeRiser Demo uses virtual money only. There are no deposits, withdrawals or payments, and balances have no cash value." },
  { title: "● Unified Ecosystem", color: "#34D399", text: "Digits trading, Pro-FX, an MT5-style terminal, robots and copy trading in one app, all running on fair random simulated prices." },
  { title: "● Responsible Trading", color: "#FBBF24", text: "Real trading carries significant risk. Use this demo to learn: stop loss, take profit and how leverage magnifies both gains and losses." },
];

export default function Welcome() {
  const [showTerms, setShowTerms] = useState(false);
  const [agreed, setAgreed] = useState(false);
  const accept = () => {
    if (!agreed) return;
    useSettings.getState().set({ welcomeSeen: true });
    router.replace("/landing");
  };

  return (
    <View style={{ flex: 1, backgroundColor: "#000" }}>
      <LinearGradient colors={["#000000", "#09090B", "#000000"]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} />
      <LinearGradient colors={["transparent", "rgba(59,7,100,0.30)", "rgba(80,7,36,0.20)"]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} />
      <View style={[st.orb, { top: "20%", left: -160, backgroundColor: "rgba(147,51,234,0.12)" }]} />
      <View style={[st.orb, { bottom: "20%", right: -160, backgroundColor: "rgba(219,39,119,0.10)" }]} />
      <SafeAreaView style={{ flex: 1 }}>
        <DemoBanner />
        <ScrollView contentContainerStyle={{ padding: 20, paddingVertical: 32, gap: 28, maxWidth: 1024, width: "100%", alignSelf: "center" }}>
          <View style={{ alignItems: "center" }}>
            <Image source={require("../../assets/images/logo.png")} style={{ width: 88, height: 88 }} resizeMode="contain" />
          </View>

          <View style={{ alignItems: "center", gap: 14 }}>
            <View style={st.badge}>
              <DropShine radius={999} />
              <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: "#E879F9" }} />
              <Text style={{ color: "rgba(255,255,255,0.9)", fontSize: 11, fontWeight: "600", letterSpacing: 2.5 }}>V4.1 • DEMO EDITION</Text>
              <LinearGradient colors={["#D946EF", "#EC4899", "#3B82F6"]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={st.beta}>
                <DropShine radius={999} />
                <Text style={{ color: "#fff", fontSize: 10, fontWeight: "900", letterSpacing: 2 }}>BETA</Text>
              </LinearGradient>
            </View>
            <Text style={{ color: "#fff", fontSize: 46, fontWeight: "900", letterSpacing: -2, textAlign: "center" }}>
              TRADE<Text style={{ color: "#34D399" }}>RISER</Text> V4.1
            </Text>
            <Text style={{ color: "rgba(255,255,255,0.7)", fontSize: 18, fontWeight: "300", textAlign: "center" }}>TradeRiser • MT5-style • Robots — Seamlessly Integrated</Text>
          </View>

          <View style={{ gap: 16 }}>
            {FEATURES.map(({ Icon, ...f }) => (
              <LinearGradient key={f.title} colors={f.bg} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={st.feature}>
                <DropShine radius={32} />
                <View style={[st.featureIcon, { backgroundColor: f.iconBg, borderColor: f.iconBorder }]}>
                  <Icon size={28} color={f.iconColor} />
                </View>
                <Text style={{ color: "#fff", fontSize: 18, fontWeight: "600", marginBottom: 6 }}>{f.title}</Text>
                <Text style={{ color: "rgba(255,255,255,0.7)", fontSize: 14, lineHeight: 20 }}>{f.desc}</Text>
              </LinearGradient>
            ))}
          </View>

          <View style={{ gap: 14 }}>
            <Pressable onPress={() => setShowTerms(true)} style={({ pressed }) => ({ transform: [{ scale: pressed ? 0.97 : 1 }] })}>
              <LinearGradient colors={["rgba(16,185,129,0.9)", "rgba(34,197,94,0.9)"]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={st.cta}>
                <DropShine radius={999} />
                <Text style={{ color: "#fff", fontSize: 18, fontWeight: "700" }}>Continue to Trading</Text>
                <ChevronRight size={20} color="#fff" />
              </LinearGradient>
            </Pressable>
            <Pressable onPress={() => setShowTerms(true)} style={({ pressed }) => [st.cta, st.ghost, { transform: [{ scale: pressed ? 0.97 : 1 }] }]}>
              <DropShine radius={999} />
              <Text style={{ color: "#fff", fontSize: 18, fontWeight: "600" }}>Review Terms</Text>
            </Pressable>
          </View>
          <Text style={{ color: "rgba(255,255,255,0.4)", textAlign: "center", fontSize: 13 }}>V4.1 Beta • TradeRiser Demo • Virtual money only</Text>
        </ScrollView>
      </SafeAreaView>

      <Modal visible={showTerms} transparent animationType="fade" onRequestClose={() => setShowTerms(false)}>
        <View style={{ flex: 1, backgroundColor: "rgba(0,0,0,0.75)", justifyContent: "center", padding: 16 }}>
          <View style={st.sheet}>
            <View style={st.sheetHead}>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 14, flex: 1 }}>
                <View style={[st.featureIcon, { width: 44, height: 44, marginBottom: 0, backgroundColor: "rgba(16,185,129,0.15)", borderColor: "rgba(16,185,129,0.25)" }]}>
                  <Sparkles size={20} color="#34D399" />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={{ color: "#fff", fontSize: 21, fontWeight: "700" }}>Terms & Risk Disclosure</Text>
                  <Text style={{ color: "rgba(110,231,183,0.8)", fontSize: 13 }}>TradeRiser V4 • Demo Edition</Text>
                </View>
              </View>
              <Pressable onPress={() => setShowTerms(false)} style={st.close}><X size={20} color="rgba(255,255,255,0.7)" /></Pressable>
            </View>
            <ScrollView contentContainerStyle={{ padding: 22, gap: 16 }}>
              <Text style={{ color: "rgba(255,255,255,0.9)", fontWeight: "500" }}>Please read carefully before proceeding:</Text>
              {TERMS.map((t) => (
                <View key={t.title} style={st.term}>
                  <Text style={{ color: t.color, fontWeight: "600", marginBottom: 6 }}>{t.title}</Text>
                  <Text style={{ color: "rgba(255,255,255,0.75)", fontSize: 14, lineHeight: 20 }}>{t.text}</Text>
                </View>
              ))}
            </ScrollView>
            <View style={{ padding: 22, borderTopWidth: 1, borderColor: "rgba(255,255,255,0.10)", backgroundColor: "rgba(255,255,255,0.03)", gap: 18 }}>
              <Pressable onPress={() => setAgreed(!agreed)} style={{ flexDirection: "row", gap: 12 }} accessibilityRole="checkbox" accessibilityState={{ checked: agreed }}>
                <View style={[st.box, agreed && { backgroundColor: "#10B981", borderColor: "#10B981" }]}>{agreed && <Check size={14} color="#fff" />}</View>
                <Text style={{ color: "rgba(255,255,255,0.8)", fontSize: 14, lineHeight: 20, flex: 1 }}>I have read, understood, and agree to the Terms & Conditions and Risk Disclosure Statement.</Text>
              </Pressable>
              <View style={{ flexDirection: "row", gap: 12 }}>
                <Pressable onPress={() => setShowTerms(false)} style={[st.modalBtn, { backgroundColor: "rgba(255,255,255,0.05)", borderWidth: 1, borderColor: "rgba(255,255,255,0.15)" }]}>
                  <DropShine radius={28} />
                  <Text style={{ color: "#fff", fontWeight: "500" }}>Go Back</Text>
                </Pressable>
                <Pressable onPress={accept} disabled={!agreed} style={{ flex: 1 }}>
                  <LinearGradient colors={agreed ? ["#10B981", "#22C55E"] : ["rgba(255,255,255,0.05)", "rgba(255,255,255,0.05)"]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={[st.modalBtn, { flex: 0 }]}>
                    <DropShine radius={28} />
                    <Text style={{ color: agreed ? "#fff" : "rgba(255,255,255,0.3)", fontWeight: "700" }}>Accept & Continue</Text>
                  </LinearGradient>
                </Pressable>
              </View>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const st = StyleSheet.create({
  orb: { position: "absolute", width: 384, height: 384, borderRadius: 192 },
  badge: { flexDirection: "row", alignItems: "center", gap: 10, paddingHorizontal: 16, paddingVertical: 10, borderRadius: 999, backgroundColor: "rgba(255,255,255,0.05)", borderWidth: 1, borderColor: "rgba(255,255,255,0.15)", overflow: "hidden", shadowColor: "#A855F7", shadowOpacity: 0.25, shadowRadius: 30 },
  beta: { paddingHorizontal: 12, paddingVertical: 5, borderRadius: 999, borderWidth: 1, borderColor: "rgba(255,255,255,0.4)", overflow: "hidden" },
  feature: { borderRadius: 32, padding: 24, borderWidth: 1, borderColor: "rgba(255,255,255,0.12)", overflow: "hidden", shadowColor: "#000", shadowOpacity: 0.35, shadowRadius: 32, shadowOffset: { width: 0, height: 8 } },
  featureIcon: { width: 56, height: 56, borderRadius: 28, alignItems: "center", justifyContent: "center", borderWidth: 1, marginBottom: 18 },
  cta: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, paddingVertical: 20, borderRadius: 999, borderWidth: 1, borderColor: "rgba(255,255,255,0.2)", overflow: "hidden" },
  ghost: { backgroundColor: "rgba(255,255,255,0.05)", borderColor: "rgba(255,255,255,0.15)" },
  sheet: { maxHeight: "92%", width: "100%", maxWidth: 672, alignSelf: "center", borderRadius: 32, backgroundColor: "#121214", borderWidth: 1, borderColor: "rgba(255,255,255,0.15)", overflow: "hidden" },
  sheetHead: { flexDirection: "row", alignItems: "center", padding: 22, borderBottomWidth: 1, borderColor: "rgba(255,255,255,0.10)" },
  close: { width: 40, height: 40, borderRadius: 20, backgroundColor: "rgba(255,255,255,0.05)", borderWidth: 1, borderColor: "rgba(255,255,255,0.10)", alignItems: "center", justifyContent: "center" },
  term: { backgroundColor: "rgba(255,255,255,0.03)", borderWidth: 1, borderColor: "rgba(255,255,255,0.10)", borderRadius: 28, padding: 18 },
  box: { width: 22, height: 22, borderRadius: 6, borderWidth: 1.5, borderColor: "rgba(255,255,255,0.4)", alignItems: "center", justifyContent: "center", marginTop: 1 },
  modalBtn: { flex: 1, paddingVertical: 16, borderRadius: 28, alignItems: "center", overflow: "hidden" },
});
