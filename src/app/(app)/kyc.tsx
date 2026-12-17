import { useEffect, useState } from "react";
import { Pressable, ScrollView, Text, View } from "react-native";
import { CheckCircle2, Clock, FileCheck2, ShieldCheck, Upload } from "lucide-react-native";
import { Backdrop, GradientButton } from "@/components/ui";
import { useSettings } from "@/store/settings";
import { c } from "@/theme";

const DOCS = ["Government ID (front)", "Government ID (back)", "Selfie holding ID"];

/** Mock KYC: shows the flow only. Nothing is picked, uploaded or stored. */
export default function Kyc() {
  const kyc = useSettings((s) => s.kyc);
  const set = useSettings((s) => s.set);
  const [picked, setPicked] = useState<boolean[]>(DOCS.map(() => false));
  useEffect(() => {
    if (kyc !== "review") return;
    const t = setTimeout(() => set({ kyc: "approved" }), 4000);
    return () => clearTimeout(t);
  }, [kyc, set]);

  const card = { borderRadius: 24, padding: 20, backgroundColor: c.bg, borderWidth: 1, borderColor: c.border } as const;
  return (
    <Backdrop>
      <ScrollView contentContainerStyle={{ padding: 16, gap: 16, paddingBottom: 40 }}>
        <View style={{ flexDirection: "row", gap: 10, backgroundColor: "rgba(245,158,11,0.1)", borderColor: "rgba(245,158,11,0.35)", borderWidth: 1, borderRadius: 14, padding: 12 }}>
          <ShieldCheck size={18} color={c.amber} />
          <Text style={{ color: c.amberLight, flex: 1, fontSize: 13 }}>Demo KYC: this only shows the steps. No photos or personal details are collected, uploaded or stored.</Text>
        </View>
        {kyc === "approved" ? (
          <View style={[card, { alignItems: "center", gap: 10 }]}>
            <CheckCircle2 size={56} color={c.emeraldLight} />
            <Text style={{ color: c.text, fontSize: 22, fontWeight: "800" }}>KYC Approved</Text>
            <Text style={{ color: c.muted, textAlign: "center" }}>Your identity has been verified. You now have full access. (Demo)</Text>
            <Pressable onPress={() => set({ kyc: "none" })}>
              <Text style={{ color: c.blueLight, marginTop: 6 }}>Restart demo flow</Text>
            </Pressable>
          </View>
        ) : kyc === "review" ? (
          <View style={[card, { alignItems: "center", gap: 10 }]}>
            <Clock size={56} color={c.amber} />
            <Text style={{ color: c.text, fontSize: 22, fontWeight: "800" }}>KYC Under Review</Text>
            <Text style={{ color: c.muted, textAlign: "center" }}>In the demo this finishes in a few seconds.</Text>
          </View>
        ) : (
          <View style={[card, { gap: 14 }]}>
            <Text style={{ color: c.text, fontSize: 24, fontWeight: "800" }}>Complete Your KYC</Text>
            <Text style={{ color: c.muted }}>Upload Required Documents</Text>
            {DOCS.map((d, i) => (
              <Pressable
                key={d}
                onPress={() => setPicked((p) => p.map((x, j) => (j === i ? !x : x)))}
                style={{ flexDirection: "row", alignItems: "center", gap: 12, borderWidth: 1, borderStyle: "dashed", borderColor: picked[i] ? c.emerald : c.border700, borderRadius: 16, padding: 16 }}
              >
                {picked[i] ? <FileCheck2 size={22} color={c.emeraldLight} /> : <Upload size={22} color={c.muted} />}
                <View style={{ flex: 1 }}>
                  <Text style={{ color: c.text, fontWeight: "600" }}>{d}</Text>
                  <Text style={{ color: c.faint, fontSize: 12 }}>{picked[i] ? "Sample file selected (nothing uploaded)" : "Tap to use a sample file"}</Text>
                </View>
              </Pressable>
            ))}
            <GradientButton title="Submit for Review" disabled={!picked.every(Boolean)} onPress={() => set({ kyc: "review" })} />
          </View>
        )}
      </ScrollView>
    </Backdrop>
  );
}
