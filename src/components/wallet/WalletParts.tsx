import { useMemo, useState } from "react";
import { Image, Modal, Pressable, Text, TextInput, View } from "react-native";
import { router } from "expo-router";
import { Info, X } from "lucide-react-native";
import { LinearGradient } from "expo-linear-gradient";
import { DropShine, GlassView } from "@/components/ui";
import { useWallet } from "@/store/wallet";
import { useTrades } from "@/store/trades";
import { useFx } from "@/engine/fx";
import { accountLabel, useAccounts, useActiveAccount } from "@/store/accounts";
import { contractLabel } from "@/engine/contracts";
import { marketById } from "@/engine/markets";
import { c, money } from "@/theme";


/** Deterministic M-Pesa receipt matching PWA + backend generate_mpesa_id (EAT-aware enough for display). */
function generateFakeMpesaReceipt(tx: { at: number; reference_id?: string; id: string }): string {
  const d = new Date(tx.at);
  const yearOffset = d.getFullYear() - 2005;
  const yearChar = yearOffset >= 1 && yearOffset <= 26 ? String.fromCharCode(64 + yearOffset) : "Z";
  const monthChar = String.fromCharCode(64 + d.getMonth() + 1);
  const dayNum = d.getDate();
  const dayChar = dayNum >= 1 && dayNum <= 9 ? String(dayNum) : dayNum >= 10 && dayNum <= 31 ? String.fromCharCode(64 + dayNum - 9) : "A";
  const prefix = yearChar + monthChar + dayChar;
  const seed = tx.reference_id || tx.id || "default";
  let hash = 0;
  for (let i = 0; i < seed.length; i++) hash = (hash * 31 + seed.charCodeAt(i)) >>> 0;
  const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
  let suffix = "";
  for (let i = 0; i < 7; i++) {
    hash = (hash * 31 + i) >>> 0;
    suffix += chars[hash % chars.length];
  }
  return prefix + suffix;
}

/** Same as the web app's wallet <BalanceCard>: purple gradient, "{TradeR|MT5|ProFX} Balance", account status. */
export function WalletBalanceCard() {
  const wallets = useWallet((w) => w.wallets) ?? [];
  const account = useActiveAccount();
  const t = account?.account_type;
  const matched = wallets.find((w) => w.account_type === t) || wallets.find((w) => w.account_type !== "demo" && w.account_type !== "mt5-demo") || wallets[0];
  const balance = Number(matched?.balance) || 0;
  const label = t === "mt5" || t === "mt5-demo" ? "MT5" : t === "pro-fx" ? "ProFX" : "TradeR";
  return (
    <LinearGradient colors={["#9333EA", "#7E22CE"]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ borderRadius: 24, padding: 24, shadowColor: "#000", shadowOpacity: 0.3, shadowRadius: 12, elevation: 4 }}>
      <Text style={{ color: "#F3E8FF", fontSize: 13, fontWeight: "500", marginBottom: 8 }}>{label} Balance</Text>
      <Text style={{ color: "#fff", fontSize: 32, fontWeight: "800", marginBottom: 24 }}>{money(balance)}</Text>
      <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingTop: 16, borderTopWidth: 1, borderTopColor: "rgba(168,85,247,0.3)" }}>
        <View>
          <Text style={{ color: "#F3E8FF", fontSize: 12, marginBottom: 2 }}>Account Status</Text>
          <Text style={{ color: "#fff", fontSize: 14, fontWeight: "600" }}>Active</Text>
        </View>
        <View style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: "rgba(255,255,255,0.2)", alignItems: "center", justifyContent: "center" }}>
          <Info size={22} color="#fff" />
        </View>
      </View>
    </LinearGradient>
  );
}

function DropButton({ title, onPress, bg, fg = "#fff", border, disabled }: { title: string; onPress: () => void; bg: string; fg?: string; border?: string; disabled?: boolean }) {
  return (
    <Pressable onPress={onPress} disabled={disabled} style={({ pressed }) => ({ flex: 1, opacity: disabled ? 0.5 : pressed ? 0.88 : 1 })}>
      <View style={{ backgroundColor: bg, borderRadius: 12, paddingVertical: 13, alignItems: "center", overflow: "hidden", borderWidth: border ? 2 : 0, borderColor: border, shadowColor: "#000", shadowOpacity: 0.35, shadowRadius: 16, shadowOffset: { width: 0, height: 8 }, elevation: 5 }}>
        <DropShine radius={12} />
        <Text style={{ color: fg, fontWeight: "600", fontSize: 15 }}>{title}</Text>
      </View>
    </Pressable>
  );
}

/** Same layout as the web app's wallet <ActionButtons>, with the payment actions swapped for virtual ones. */
export function WalletActionButtons({ onTopUp, onReset, onTransfer }: { onTopUp: () => void; onReset: () => void; onTransfer: () => void }) {
  const balance = useWallet((w) => w.balance);
  const account = useActiveAccount();
  const isDemo = account?.account_type === "demo" || account?.account_type === "mt5-demo";
  return (
    <View style={{ gap: 14 }}>
      <View style={{ flexDirection: "row", gap: 14 }}>
        <DropButton title="Deposit" bg="#9333EA" onPress={onTopUp} disabled={isDemo} />
        <DropButton title="Withdraw" bg="#FFFFFF" fg="#0F172A" border="#E2E8F0" onPress={onReset} disabled={isDemo || balance <= 0} />
      </View>
      <View style={{ flexDirection: "row" }}>
        <DropButton title="Transfer Funds" bg="#2563EB" onPress={onTransfer} disabled={isDemo || balance <= 0} />
      </View>
    </View>
  );
}

type Tx = {
  id: string;
  type: string;
  amount: number;
  at: number;
  description: string;
  status: string;
  currency?: string;
  reference_id?: string;
  checkout_request_id?: string | null;
  converted_amount?: number;
};

export function useWalletTransactions(): Tx[] {
  const transactions = useWallet((w) => w.transactions) ?? [];
  return transactions.map((t: any) => ({
    id: String(t.id),
    type: t.transaction_type || t.type || "transaction",
    amount: Number(t.amount) || 0,
    at: t.created_at ? new Date(t.created_at).getTime() : Date.now(),
    description: t.description || t.transaction_type || "",
    status: t.status || "completed",
    currency: t.currency?.code || t.currency || "USD",
    reference_id: t.reference_id,
    checkout_request_id: t.checkout_request_id,
    converted_amount: t.converted_amount != null ? Number(t.converted_amount) : undefined,
  }));
}

const fmtDate = (at: number) => new Date(at).toLocaleString("en-US", { year: "numeric", month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" });

/** Row matching the web app's <TransactionItem>: round icon, type, date, amount and status pill. */
export function TransactionItem({ tx, onPress }: { tx: Tx; onPress: () => void }) {
  const t = tx.type.toLowerCase();
  const isDeposit = t === "deposit";
  const isWithdraw = t === "withdrawal" || t === "commission_withdrawal";
  const isTransferIn = t === "transfer_in";
  const isTransferOut = t === "transfer_out";
  const icon = isTransferIn || isTransferOut
    ? require("../../../assets/images/transfer-in-icon.png")
    : isDeposit
    ? require("../../../assets/images/real-account-icon.png")
    : require("../../../assets/images/transaction-icon.png");
  const label = isDeposit ? "Deposit" : isWithdraw ? "Withdrawal" : isTransferIn ? "Received" : isTransferOut ? "Sent" : tx.type;
  const sign = isDeposit || isTransferIn ? "+" : isWithdraw || isTransferOut ? "-" : "";
  const kshForWithdraw = tx.converted_amount && tx.converted_amount > 0
    ? tx.converted_amount
    : tx.amount * 125; // fallback rate matching withdraw modal
  // Deposits always display as $100.00 USD (convert KSH → USD)
  const usdForDeposit = (() => {
    if (tx.converted_amount && tx.converted_amount > 0) return tx.converted_amount;
    const code = (tx.currency || "").toUpperCase();
    if (code === "KES" || code === "KSH" || tx.amount > 500) return tx.amount / 130;
    return tx.amount;
  })();
  const displayAmount = isDeposit
    ? `${usdForDeposit.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} USD`
    : isWithdraw
    ? `KSH ${kshForWithdraw.toLocaleString("en-US")}`
    : `${sign}${money(Math.abs(tx.amount))}`;
  const pill = tx.status === "failed" || tx.status === "error" ? { fg: "#F87171", bg: "rgba(239,68,68,0.10)" } : { fg: "#4ADE80", bg: "rgba(34,197,94,0.10)" };
  return (
    <Pressable onPress={onPress} style={({ pressed }) => ({ flexDirection: "row", alignItems: "center", justifyContent: "space-between", padding: 16, backgroundColor: pressed ? "rgba(127,127,127,0.08)" : "transparent" })}>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 12, flex: 1, minWidth: 0 }}>
        <View style={{ width: 42, height: 42, borderRadius: 21, overflow: "hidden", backgroundColor: "#fff", alignItems: "center", justifyContent: "center" }}>
          <Image source={icon} style={{ width: 42, height: 42 }} />
        </View>
        <View style={{ flex: 1, minWidth: 0 }}>
          <Text numberOfLines={1} style={{ color: c.text, fontWeight: "600", fontSize: 15 }}>{label}</Text>
          <Text style={{ color: c.muted, fontSize: 12 }}>{fmtDate(tx.at)}</Text>
        </View>
      </View>
      <View style={{ alignItems: "flex-end", gap: 6, marginLeft: 12 }}>
        <Text style={{ color: c.text, fontWeight: "700", fontSize: 15 }}>{displayAmount}</Text>
        <View style={{ backgroundColor: pill.bg, borderRadius: 999, paddingHorizontal: 8, paddingVertical: 3 }}>
          <Text style={{ color: pill.fg, fontSize: 11, fontWeight: "600", textTransform: "capitalize" }}>{tx.status}</Text>
        </View>
      </View>
    </Pressable>
  );
}

/** Same design as the web app's TransactionDetailModal: back button + date, card with title, round icon, big amount and ID. */
export function TransactionDetail({ tx, onClose }: { tx: Tx | null; onClose: () => void }) {
  if (!tx) return null;
  const dark = c.statusBar === "light";
  const t = tx.type.toLowerCase();
  const isDeposit = t === "deposit";
  const isWithdraw = t === "withdrawal" || t === "commission_withdrawal";
  const isTransferIn = t === "transfer_in";
  const isTransferOut = t === "transfer_out";
  const icon = isTransferIn || isTransferOut
    ? require("../../../assets/images/transfer-in-icon.png")
    : isDeposit
    ? require("../../../assets/images/real-account-icon.png")
    : require("../../../assets/images/transaction-icon.png");
  const title = isDeposit ? "DEPOSIT" : isWithdraw ? "WITHDRAW" : isTransferIn ? "RECEIVED" : isTransferOut ? "SENT" : "TRANSACTION";

  // Match PWA: deposits show KES primary (if currency KES) or amount; withdrawals show USD primary + KSH secondary from converted_amount
  let primary = "";
  let secondary = "";
  if (isTransferIn || isTransferOut) {
    const sign = isTransferIn ? "+" : "-";
    primary = `${sign}$${Math.abs(tx.amount).toLocaleString("en-US", { minimumFractionDigits: 2 })}`;
  } else if (isDeposit) {
    const usd = tx.converted_amount && tx.converted_amount > 0
      ? tx.converted_amount
      : tx.amount / 130;
    primary = `${usd.toLocaleString("en-US", { minimumFractionDigits: 2 })} USD`;
    secondary = `KSH ${tx.amount.toLocaleString("en-US")}`;
  } else if (isWithdraw) {
    primary = `$${tx.amount.toLocaleString("en-US", { minimumFractionDigits: 2 })}`;
    const ksh = tx.converted_amount && tx.converted_amount > 0 ? tx.converted_amount : tx.amount * 125;
    secondary = `KSH ${ksh.toLocaleString("en-US")}`;
  } else {
    primary = money(tx.amount);
  }

  const traderiserId = (tx.reference_id || tx.id || "N/A").replace("WT-", "").replace("TR-", "");
  const mpesaId = tx.checkout_request_id || generateFakeMpesaReceipt(tx);
  const date = new Date(tx.at).toLocaleString("en-US", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });
  return (
    <Modal visible transparent animationType="fade" onRequestClose={onClose}>
      <Pressable onPress={onClose} style={{ flex: 1, backgroundColor: "rgba(0,0,0,0.5)", alignItems: "center", justifyContent: "center", padding: 16 }}>
        <Pressable onPress={() => {}} style={{ width: "100%", maxWidth: 448, backgroundColor: dark ? "#18181B" : "#FFFFFF", borderRadius: 24, borderWidth: 1, borderColor: dark ? "#27272A" : "#E2E8F0", padding: 24, shadowColor: "#000", shadowOpacity: 0.4, shadowRadius: 30, elevation: 12 }}>
          <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 24 }}>
            <Pressable onPress={onClose} accessibilityLabel="Back" style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: dark ? "#27272A" : "#F1F5F9", alignItems: "center", justifyContent: "center" }}>
              <Text style={{ color: c.text, fontSize: 22, fontWeight: "800" }}>{"<"}</Text>
            </Pressable>
            <Text style={{ color: dark ? "#A1A1AA" : "#475569", fontSize: 13, fontWeight: "500" }}>{date}</Text>
            <View style={{ width: 40, height: 40 }} />
          </View>
          <View style={{ backgroundColor: dark ? "#27272A" : "#FFFFFF", borderRadius: 16, padding: 24, alignItems: "center", borderWidth: 1, borderColor: dark ? "#3F3F46" : "#E2E8F0" }}>
            <Text style={{ color: c.text, fontSize: 17, fontWeight: "800", marginBottom: 16 }}>{title}</Text>
            <View style={{ width: 64, height: 64, borderRadius: 32, overflow: "hidden", marginBottom: 16, backgroundColor: "#fff" }}>
              <Image source={icon} style={{ width: 64, height: 64 }} />
            </View>
            <Text style={{ color: c.text, fontSize: 30, fontWeight: "800", letterSpacing: -0.5, marginBottom: 4 }}>{primary}</Text>
            {secondary ? (
              <Text style={{ color: dark ? "#A1A1AA" : "#475569", fontSize: 18, fontWeight: "600", marginBottom: 12 }}>{secondary}</Text>
            ) : null}
            <Text style={{ color: dark ? "#A1A1AA" : "#475569", fontSize: 13, marginBottom: 4 }}>TRADERISER ID: {traderiserId}</Text>
            {(isDeposit || isWithdraw) && (
              <View style={{ marginTop: 8, backgroundColor: dark ? "rgba(34,197,94,0.15)" : "#F0FDF4", borderRadius: 999, paddingHorizontal: 12, paddingVertical: 4 }}>
                <Text style={{ color: dark ? "#4ADE80" : "#16A34A", fontSize: 13 }}>M-PESA ID: {mpesaId}</Text>
              </View>
            )}
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

/** Same card as the web app's <TransactionList>: header with "View all", last 6 items. */
export function TransactionList() {
  const txs = useWalletTransactions();
  const [sel, setSel] = useState<Tx | null>(null);
  return (
    <GlassView radius={16} strong>
      <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", padding: 16, borderBottomWidth: 1, borderBottomColor: c.border }}>
        <Text style={{ color: c.text, fontSize: 18, fontWeight: "700" }}>Transactions</Text>
        <Pressable onPress={() => router.push("/wallet/transactions")} hitSlop={8}>
          <Text style={{ color: "#C084FC", fontWeight: "600", fontSize: 13 }}>View all</Text>
        </Pressable>
      </View>
      {txs.length === 0 ? (
        <Text style={{ color: c.muted, textAlign: "center", padding: 24 }}>No transactions yet</Text>
      ) : (
        txs.slice(0, 6).map((tx, i) => (
          <View key={tx.id} style={i ? { borderTopWidth: 1, borderTopColor: c.border } : undefined}>
            <TransactionItem tx={tx} onPress={() => setSel(tx)} />
          </View>
        ))
      )}
      <TransactionDetail tx={sel} onClose={() => setSel(null)} />
    </GlassView>
  );
}

/** Transfer between the user's own virtual accounts (stands in for the web app's Transfer Funds modal). */
export function TransferModal({ open, onClose, onDone }: { open: boolean; onClose: () => void; onDone: (msg: { type: "success" | "error"; text: string }) => void }) {
  const accounts = useAccounts((s) => s.accounts);
  const activeId = useAccounts((s) => s.activeId);
  const others = accounts.filter((a) => a.id !== activeId);
  const [to, setTo] = useState<number | null>(null);
  const [amount, setAmount] = useState("");
  const submit = () => {
    const err = useAccounts.getState().transfer(to ?? -1, Number(amount));
    onClose();
    setAmount("");
    onDone(err ? { type: "error", text: err } : { type: "success", text: `Moved ${money(Number(amount))} of virtual money.` });
  };
  return (
    <Modal visible={open} transparent animationType="fade" onRequestClose={onClose}>
      <Pressable onPress={onClose} style={{ flex: 1, backgroundColor: "rgba(0,0,0,0.6)", justifyContent: "center", padding: 16 }}>
        <Pressable onPress={() => {}} style={{ backgroundColor: c.card, borderRadius: 24, padding: 22, borderWidth: 1, borderColor: c.border, gap: 12 }}>
          <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
            <Text style={{ color: c.text, fontSize: 20, fontWeight: "700" }}>Transfer Funds (Demo)</Text>
            <Pressable onPress={onClose} hitSlop={10}>
              <X size={22} color={c.muted} />
            </Pressable>
          </View>
          <Text style={{ color: c.muted, fontSize: 13 }}>Move virtual money to another of your own accounts. Nothing leaves the app.</Text>
          <View style={{ gap: 8 }}>
            {others.map((a) => (
              <Pressable key={a.id} onPress={() => setTo(a.id)} style={{ padding: 12, borderRadius: 14, borderWidth: 2, borderColor: to === a.id ? "#9333EA" : c.border700 }}>
                <Text style={{ color: c.text, fontWeight: "600" }}>{accountLabel(a)}</Text>
              </Pressable>
            ))}
          </View>
          <TextInput value={amount} onChangeText={setAmount} placeholder="Amount (V$)" keyboardType="decimal-pad" placeholderTextColor={c.faint} style={{ borderWidth: 1, borderColor: c.border700, borderRadius: 16, paddingHorizontal: 16, paddingVertical: 14, color: c.text, fontSize: 17 }} />
          <Pressable onPress={submit} disabled={!to || !(Number(amount) > 0)} style={{ backgroundColor: "#9333EA", opacity: !to || !(Number(amount) > 0) ? 0.5 : 1, borderRadius: 12, paddingVertical: 14, alignItems: "center", overflow: "hidden" }}>
            <DropShine radius={12} />
            <Text style={{ color: "#fff", fontWeight: "700" }}>Transfer</Text>
          </Pressable>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

/** The web app's solid "Notice" card with an Okay button. */
export function NoticeCard({ message, onClose }: { message: { type: "success" | "error"; text: string } | null; onClose: () => void }) {
  if (!message) return null;
  return (
    <Modal visible transparent animationType="fade" onRequestClose={onClose}>
      <View style={{ flex: 1, backgroundColor: "rgba(0,0,0,0.6)", justifyContent: "flex-end" }}>
        <View style={{ backgroundColor: c.statusBar === "light" ? "#18181B" : "#fff", borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 24, borderWidth: 1, borderColor: c.border700 }}>
          <View style={{ flexDirection: "row", justifyContent: "space-between", paddingBottom: 14, borderBottomWidth: 1, borderBottomColor: c.border700 }}>
            <Text style={{ color: c.text, fontSize: 22, fontWeight: "700" }}>Notice</Text>
            <Pressable onPress={onClose} hitSlop={10}>
              <Text style={{ color: c.text, fontSize: 24, fontWeight: "700" }}>×</Text>
            </Pressable>
          </View>
          <Text style={{ marginTop: 18, color: message.type === "error" ? "#F87171" : "#4ADE80" }}>{message.text}</Text>
          <Pressable onPress={onClose} style={{ marginTop: 22, backgroundColor: "#9333EA", borderRadius: 12, paddingVertical: 14, alignItems: "center" }}>
            <Text style={{ color: "#fff", fontWeight: "600" }}>Okay</Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}
