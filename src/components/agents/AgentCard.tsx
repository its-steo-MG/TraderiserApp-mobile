import { useState } from "react";
import { View, Text, Pressable, Image, StyleSheet } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { Star, MapPin, Clock, ShieldCheck, ArrowDownCircle, ArrowUpCircle, MessageCircle } from "lucide-react-native";
import { GlassView } from "@/components/ui";
import { c } from "@/theme";
import { router } from "expo-router";

export type Agent = {
  id: number;
  name: string;
  method: string;
  location?: string;
  rating?: number;
  reviews?: number;
  deposit_rate_kes_to_usd?: number;
  withdrawal_rate_usd_to_kes?: number;
  min_amount?: number;
  max_amount?: number;
  response_time?: string;
  verified?: boolean;
  profile_picture?: string | null;
  image?: string | null;
  instructions?: string;
  mpesa_phone?: string;
  paypal_email?: string;
  paypal_link?: string;
  bank_name?: string;
  bank_account_name?: string;
  bank_account_number?: string;
  binance_address?: string;
};

const METHOD_STYLE: Record<string, { label: string; color: string; bg: string }> = {
  mpesa: { label: "M-Pesa", color: "#93C5FD", bg: "rgba(59,130,246,0.15)" },
  paypal: { label: "PayPal", color: "#A5B4FC", bg: "rgba(99,102,241,0.15)" },
  bank_transfer: { label: "Bank", color: "#6EE7B7", bg: "rgba(16,185,129,0.15)" },
  bank: { label: "Bank", color: "#6EE7B7", bg: "rgba(16,185,129,0.15)" },
  binance: { label: "Binance", color: "#FCD34D", bg: "rgba(245,158,11,0.15)" },
};

type Props = {
  agent: Agent;
  onDeposit: (agent: Agent) => void;
  onWithdraw: (agent: Agent) => void;
};

export function AgentCard({ agent, onDeposit, onWithdraw }: Props) {
  const [imgError, setImgError] = useState(false);
  const methodKey = (agent.method || "mpesa").toLowerCase();
  const badge = METHOD_STYLE[methodKey] || { label: agent.method, color: c.text, bg: "rgba(255,255,255,0.08)" };
  const rating = agent.rating ?? 0;
  const reviews = agent.reviews ?? 0;
  const imageSrc = !imgError && (agent.profile_picture || agent.image) ? { uri: agent.profile_picture || agent.image! } : null;

  return (
    <GlassView radius={20} style={styles.card}>
      <View style={styles.row}>
        <View style={styles.avatarWrap}>
          {imageSrc ? (
            <Image source={imageSrc} style={styles.avatar} onError={() => setImgError(true)} />
          ) : (
            <LinearGradient colors={["#9333EA", "#EC4899"]} style={styles.avatar}>
              <Text style={styles.avatarLetter}>{agent.name?.charAt(0)?.toUpperCase() || "A"}</Text>
            </LinearGradient>
          )}
          {agent.verified && (
            <View style={styles.verifiedBadge}>
              <ShieldCheck size={12} color="#fff" />
            </View>
          )}
        </View>

        <View style={{ flex: 1, minWidth: 0 }}>
          <View style={styles.nameRow}>
            <Text style={styles.name} numberOfLines={1}>{agent.name}</Text>
            <View style={[styles.methodBadge, { backgroundColor: badge.bg }]}>
              <Text style={[styles.methodText, { color: badge.color }]}>{badge.label}</Text>
            </View>
          </View>

          <View style={styles.metaRow}>
            {agent.location ? (
              <View style={styles.metaItem}>
                <MapPin size={12} color={c.muted} />
                <Text style={styles.metaText}>{agent.location}</Text>
              </View>
            ) : null}
            {agent.response_time ? (
              <View style={styles.metaItem}>
                <Clock size={12} color={c.muted} />
                <Text style={styles.metaText}>{agent.response_time}</Text>
              </View>
            ) : null}
          </View>

          <View style={styles.ratingRow}>
            <Star size={13} color="#F59E0B" fill="#F59E0B" />
            <Text style={styles.ratingText}>{rating.toFixed(1)}</Text>
            <Text style={styles.reviewsText}>({reviews} reviews)</Text>
          </View>
        </View>
      </View>

      {/* Rates */}
      <View style={styles.rates}>
        <View style={styles.rateBox}>
          <Text style={styles.rateLabel}>Deposit rate</Text>
          <Text style={styles.rateValue}>
            {agent.deposit_rate_kes_to_usd ? `${agent.deposit_rate_kes_to_usd} KES/$` : "—"}
          </Text>
        </View>
        <View style={styles.rateDivider} />
        <View style={styles.rateBox}>
          <Text style={styles.rateLabel}>Withdrawal rate</Text>
          <Text style={styles.rateValue}>
            {agent.withdrawal_rate_usd_to_kes ? `${agent.withdrawal_rate_usd_to_kes} KES/$` : "—"}
          </Text>
        </View>
      </View>

      {(agent.min_amount || agent.max_amount) && (
        <Text style={styles.limits}>
          Limits: {agent.min_amount ? `KES ${agent.min_amount}` : "—"} – {agent.max_amount ? `KES ${agent.max_amount}` : "—"}
        </Text>
      )}

      {/* Actions – same as PWA: Deposit / Withdraw / Chat */}
      <View style={styles.actions}>
        <Pressable onPress={() => onDeposit(agent)} style={({ pressed }) => [styles.actionBtn, styles.depositBtn, pressed && { opacity: 0.85 }]}>
          <ArrowDownCircle size={16} color="#fff" />
          <Text style={styles.actionText}>Deposit</Text>
        </Pressable>
        <Pressable onPress={() => onWithdraw(agent)} style={({ pressed }) => [styles.actionBtn, styles.withdrawBtn, pressed && { opacity: 0.85 }]}>
          <ArrowUpCircle size={16} color="#fff" />
          <Text style={styles.actionText}>Withdraw</Text>
        </Pressable>
        <Pressable
          onPress={() => router.push({ pathname: "/(app)/customercare", params: { agent_id: String(agent.id), agent_name: agent.name } })}
          style={({ pressed }) => [styles.actionBtn, styles.chatBtn, pressed && { opacity: 0.85 }]}
        >
          <MessageCircle size={16} color={c.text} />
        </Pressable>
      </View>
    </GlassView>
  );
}

const styles = StyleSheet.create({
  card: { padding: 16, gap: 14 },
  row: { flexDirection: "row", gap: 12, alignItems: "flex-start" },
  avatarWrap: { position: "relative" },
  avatar: { width: 52, height: 52, borderRadius: 26, alignItems: "center", justifyContent: "center" },
  avatarLetter: { color: "#fff", fontSize: 20, fontWeight: "800" },
  verifiedBadge: {
    position: "absolute", bottom: -2, right: -2,
    width: 18, height: 18, borderRadius: 9,
    backgroundColor: "#10B981", alignItems: "center", justifyContent: "center",
    borderWidth: 2, borderColor: "#09090B",
  },
  nameRow: { flexDirection: "row", alignItems: "center", gap: 8, marginBottom: 4 },
  name: { color: c.text, fontSize: 16, fontWeight: "700", flexShrink: 1 },
  methodBadge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 999 },
  methodText: { fontSize: 11, fontWeight: "700" },
  metaRow: { flexDirection: "row", flexWrap: "wrap", gap: 10, marginBottom: 4 },
  metaItem: { flexDirection: "row", alignItems: "center", gap: 4 },
  metaText: { color: c.muted, fontSize: 12 },
  ratingRow: { flexDirection: "row", alignItems: "center", gap: 4 },
  ratingText: { color: c.text, fontSize: 13, fontWeight: "600" },
  reviewsText: { color: c.muted, fontSize: 12 },
  rates: {
    flexDirection: "row",
    backgroundColor: "rgba(255,255,255,0.05)",
    borderRadius: 14,
    padding: 12,
  },
  rateBox: { flex: 1, alignItems: "center" },
  rateDivider: { width: 1, backgroundColor: "rgba(255,255,255,0.1)" },
  rateLabel: { color: c.muted, fontSize: 11, marginBottom: 2 },
  rateValue: { color: c.emerald, fontSize: 14, fontWeight: "700" },
  limits: { color: c.muted, fontSize: 12, textAlign: "center" },
  actions: { flexDirection: "row", gap: 8 },
  actionBtn: {
    flex: 1, flexDirection: "row", alignItems: "center", justifyContent: "center",
    gap: 6, paddingVertical: 11, borderRadius: 14,
  },
  depositBtn: { backgroundColor: "#9333EA" },
  withdrawBtn: { backgroundColor: "#DB2777" },
  chatBtn: { flex: 0, width: 44, backgroundColor: "rgba(255,255,255,0.08)", borderWidth: 1, borderColor: "rgba(255,255,255,0.12)" },
  actionText: { color: "#fff", fontSize: 13, fontWeight: "700" },
});
