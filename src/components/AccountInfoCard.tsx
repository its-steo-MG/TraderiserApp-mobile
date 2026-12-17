import { DropShine } from "@/components/ui";
import { Image, Pressable, Text, View } from "react-native";
import { AlertCircle } from "lucide-react-native";
import { money } from "@/theme";
import { env } from "@/config/env";
import type { LoginType } from "@/store/accounts";

/** Login / sign-up account type tabs, as on the web app. "Standard" replaces "Real": every account is virtual. */
export function AccountTypeTabs({ value, onChange }: { value: LoginType; onChange: (t: LoginType) => void }) {
  return (
    <View style={{ flexDirection: "row", gap: 6, padding: 6, borderRadius: 16, backgroundColor: "rgba(255,255,255,0.05)", borderColor: "rgba(255,255,255,0.10)", borderWidth: 1, marginBottom: 18 }}>
      {(["real", "demo"] as const).map((t) => {
        const on = value === t;
        return (
          <Pressable key={t} onPress={() => onChange(t)} style={{ flex: 1, backgroundColor: on ? "#fff" : "transparent", borderRadius: 12, paddingVertical: 10, alignItems: "center", overflow: "hidden" }}>
            {on && <DropShine radius={12} />}
            <Text style={{ color: on ? "#000" : "rgba(255,255,255,0.7)", fontWeight: "600" }}>{t === "real" ? "Standard" : "Demo"}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export function AccountInfoCard({ type = "demo" }: { type?: LoginType }) {
  const standard = type === "real";
  return (
    <>
      {standard && (
        <View style={{ flexDirection: "row", gap: 10, backgroundColor: "rgba(16,185,129,0.10)", borderColor: "rgba(16,185,129,0.30)", borderWidth: 1, borderRadius: 12, padding: 12, marginBottom: 14 }}>
          <AlertCircle size={18} color="#34D399" />
          <Text style={{ color: "#A7F3D0", fontSize: 12, flex: 1, lineHeight: 17 }}>
            Standard unlocks your live account set (Standard, Pro-FX and MT5). Fund via M-Pesa from Wallet. KYC may be required for withdrawals.
          </Text>
        </View>
      )}
      <View style={{ flexDirection: "row", alignItems: "center", gap: 14, backgroundColor: "rgba(255,255,255,0.05)", borderColor: "rgba(255,255,255,0.10)", borderWidth: 1, borderRadius: 12, padding: 14, marginBottom: 18 }}>
        <View style={{ width: 56, height: 56, borderRadius: 28, overflow: "hidden", alignItems: "center", justifyContent: "center", backgroundColor: "#fff" }}>
          <Image source={standard ? require("../../assets/images/real-account-icon.png") : require("../../assets/images/demo-account-icon.png")} style={{ width: 48, height: 48, borderRadius: 24 }} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={{ color: "#fff", fontSize: 20, fontWeight: "800" }}>{standard ? "Standard Account" : "Demo Account"}</Text>
          <Text style={{ color: "rgba(255,255,255,0.7)", fontSize: 13, marginTop: 2 }}>
            {standard ? "Live funds · Standard, Pro-FX and MT5 accounts." : `Practice trading with virtual balance (no real money).`}
          </Text>
        </View>
      </View>

    </>
  );
}
