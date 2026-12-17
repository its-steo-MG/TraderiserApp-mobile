import { ScrollView, Text, View } from "react-native";
import { Shield, AlertTriangle, Bot, Wallet, UserCheck, Ban, Scale } from "lucide-react-native";
import { Backdrop } from "@/components/ui";
import { c } from "@/theme";

const SECTIONS = [
  {
    Icon: UserCheck,
    title: "1. Account Creation",
    body: "To use TradeRiser you must first create a TradeRiser account. A TradeRiser account is required before you can access any other platform.\n\n• After creating your TradeRiser account you may open or connect Pro-FX, MT5, and Deriv accounts.\n• You must be at least 18 years old and legally allowed to trade in your country.\n• One person may hold one primary TradeRiser account. Multiple accounts to evade limits are not allowed.\n• You are responsible for keeping your login details private.\n• You must provide accurate information during registration.",
  },
  {
    Icon: Shield,
    title: "2. Email Verification",
    body: "Email verification through a one-time password (OTP) sent to your email during registration is mandatory.\n\n• Without email verification, withdrawals are limited.\n• Manual verification of an unverified email requires an agent fee.\n• You must use an email address you control and can access.\n• TradeRiser may send important notices to your verified email.",
  },
  {
    Icon: UserCheck,
    title: "3. KYC Verification",
    body: "Know Your Customer (KYC) verification is required for full access to deposits and withdrawals.\n\n• If your KYC is not verified, you cannot deposit or withdraw more than $999 USD in total.\n• Once KYC is approved, the $999 limit is removed.\n• Rejected KYC submissions must be corrected and resubmitted.\n• Providing fake or altered documents can result in permanent suspension.",
  },
  {
    Icon: Wallet,
    title: "4. Deposits & Withdrawals",
    body: "For smooth withdrawals, both your email and KYC must be verified.\n\nWallet Deposit: min $5 USD · max $1,500 USD per transaction\nWallet Withdrawal: min $5 USD · max $2,000 USD per transaction\n\n• Amounts outside these limits will be rejected.\n• Agent services may apply their own fees.\n• TradeRiser may delay a withdrawal for security review.\n• You are responsible for entering the correct payment details.",
  },
  {
    Icon: Bot,
    title: "5. Denari AI — Operating Rules",
    body: "• Do not interrupt Denari AI while it is running.\n• Do not initiate transactions during an active Denari trade.\n• Reset Denari AI before making a new transaction.\n• Do not reset before the target-profit email is sent.",
  },
  {
    Icon: Ban,
    title: "6. Suspensions",
    body: "Accounts may be temporarily or permanently suspended for violations of these terms, suspected fraud, or security concerns. Suspended accounts cannot withdraw or transfer funds.",
  },
  {
    Icon: Ban,
    title: "7. Transfers",
    body: "• Transferring funds from a suspended account is strictly prohibited.\n• Only transfer between accounts you own and that are in good standing.\n• TradeRiser may reverse or freeze transfers that appear suspicious.",
  },
  {
    Icon: AlertTriangle,
    title: "8. Devices & Sessions",
    body: "• Trading or running robots on two devices at the same time can cause interruption.\n• Use one active session at a time.\n• If you suspect unauthorized access, change your password immediately.",
  },
  {
    Icon: Scale,
    title: "9. General Trading Rules",
    body: "• Trading involves risk. You can lose some or all of the money you deposit.\n• Past performance does not guarantee future results.\n• Demo accounts are for practice only. Virtual balances have no cash value.\n• You must not use the platform for illegal activity.\n• TradeRiser may update these terms. Continued use means you accept the new terms.",
  },
  {
    Icon: Shield,
    title: "10. Support & Contact",
    body: "For support, contact us through the Customer Care section in the app or email steomustadd@gmail.com.",
  },
];

export default function Terms() {
  return (
    <Backdrop>
      <ScrollView contentContainerStyle={{ padding: 16, gap: 14, paddingBottom: 40 }}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 10, marginBottom: 4 }}>
          <Shield size={28} color={c.pink} />
          <Text style={{ color: c.text, fontSize: 28, fontWeight: "800" }}>Terms & Conditions</Text>
        </View>
        <Text style={{ color: c.muted, marginBottom: 8 }}>Last updated: October 13, 2026. By creating an account or using TradeRiser, you agree to these rules.</Text>
        {SECTIONS.map(({ Icon, title, body }) => (
          <View key={title} style={{ borderRadius: 16, borderWidth: 1, borderColor: c.border, backgroundColor: c.card, padding: 16, gap: 8 }}>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
              <View style={{ width: 34, height: 34, borderRadius: 10, backgroundColor: "rgba(236,72,153,0.15)", alignItems: "center", justifyContent: "center" }}>
                <Icon size={18} color={c.pink} />
              </View>
              <Text style={{ color: c.text, fontSize: 17, fontWeight: "700", flex: 1 }}>{title}</Text>
            </View>
            <Text style={{ color: c.muted, lineHeight: 20 }}>{body}</Text>
          </View>
        ))}
      </ScrollView>
    </Backdrop>
  );
}
