import { View, Text, StyleSheet, Pressable } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { ShieldAlert } from "lucide-react-native";
import { router } from "expo-router";
import { c } from "@/theme";
import { useAuth } from "@/store/auth";

export default function SuspendedScreen() {
  const user = useAuth((a) => a.user);
  const suspension = useAuth((a) => a.suspension);
  const signOut = useAuth((a) => a.signOut);

  const reason =
    suspension?.reason ||
    user?.suspension_reason ||
    "Your account has been suspended. Contact support if you believe this is a mistake.";

  const type =
    suspension?.type ||
    (user?.suspension_type === "temporary" ? "temporary" : "permanent");

  const until = suspension?.until || user?.suspended_until;
  const appealAvailable =
    suspension?.appealAvailable ?? type === "permanent";

  return (
    <View style={styles.root}>
      <LinearGradient
        colors={["#000000", "#09090B", "#000000"]}
        style={StyleSheet.absoluteFill}
      />
      <View style={styles.card}>
        <View style={styles.iconWrap}>
          <ShieldAlert size={40} color="#F43F5E" />
        </View>
        <Text style={styles.title}>
          {type === "temporary" ? "Temporarily Suspended" : "Account Suspended"}
        </Text>
        <Text style={styles.body}>{reason}</Text>
        {type === "temporary" && until ? (
          <Text style={styles.meta}>
            Until: {new Date(until).toLocaleString()}
          </Text>
        ) : null}

        {appealAvailable ? (
          <Pressable
            style={styles.btn}
            onPress={() => router.push("/(app)/customercare")}
          >
            <Text style={styles.btnText}>Submit Appeal / Contact Support</Text>
          </Pressable>
        ) : (
          <Pressable
            style={styles.btn}
            onPress={() => router.push("/(app)/customercare")}
          >
            <Text style={styles.btnText}>Contact Support</Text>
          </Pressable>
        )}

        <Pressable
          style={[styles.btn, styles.btnOutline]}
          onPress={async () => {
            await signOut();
            router.replace("/(auth)/login");
          }}
        >
          <Text style={[styles.btnText, { color: c.text }]}>Log out</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, justifyContent: "center", padding: 24 },
  card: {
    backgroundColor: "rgba(255,255,255,0.06)",
    borderRadius: 24,
    padding: 28,
    borderWidth: 1,
    borderColor: "rgba(244,63,94,0.25)",
    alignItems: "center",
    gap: 12,
  },
  iconWrap: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: "rgba(244,63,94,0.15)",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 8,
  },
  title: { color: c.text, fontSize: 22, fontWeight: "800" },
  body: { color: c.muted, fontSize: 14, textAlign: "center", lineHeight: 21 },
  meta: { color: "#FDA4AF", fontSize: 12 },
  btn: {
    marginTop: 8,
    width: "100%",
    paddingVertical: 14,
    borderRadius: 14,
    backgroundColor: "#E11D48",
    alignItems: "center",
  },
  btnOutline: {
    backgroundColor: "transparent",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.15)",
  },
  btnText: { color: "#fff", fontWeight: "700", fontSize: 15 },
});
