import { useEffect, useState } from "react";
import { ScrollView, Text, View, TextInput, Modal, Pressable, ActivityIndicator, RefreshControl } from "react-native";
import { Backdrop, GradientButton, OutlineButton } from "@/components/ui";
import { WalletBalanceCard, WalletActionButtons, TransactionList, NoticeCard } from "@/components/wallet/WalletParts";
import { useAuth } from "@/store/auth";
import { useWallet } from "@/store/wallet";
import { useAccounts } from "@/store/accounts";
import { c } from "@/theme";
import { MpesaNotificationWatcher } from "@/components/MpesaNotificationWatcher";

const RATE = 130;
const MIN_DEPOSIT = 5;

type AccountType = "standard" | "pro-fx" | "mt5";

export default function Wallet() {
  const user = useAuth((a) => a.user);
  const {
    wallets,
    fetchWallets,
    fetchTransactions,
    deposit,
    requestWithdrawalOtp,
    confirmWithdrawal,
    saveMpesaNumber,
    getMpesaNumber,
    initiateTransfer,
    verifyTransfer,
  } = useWallet();
  const { fetchAccounts } = useAccounts();
  const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  // Deposit
  const [showDeposit, setShowDeposit] = useState(false);
  const [depStep, setDepStep] = useState<"account" | "amount" | "done">("account");
  const [depAccount, setDepAccount] = useState<AccountType>("standard");
  const [depKes, setDepKes] = useState("");
  const [depUsd, setDepUsd] = useState("");
  const [depMode, setDepMode] = useState<"KES" | "USD">("KES");
  const [depPhone, setDepPhone] = useState("");
  const [depLoading, setDepLoading] = useState(false);

  // Withdraw
  const [showWithdraw, setShowWithdraw] = useState(false);
  const [wdStep, setWdStep] = useState<"account" | "mpesa" | "amount" | "otp">("account");
  const [wdAccount, setWdAccount] = useState<AccountType>("standard");
  const [wdUsd, setWdUsd] = useState("");
  const [wdPhone, setWdPhone] = useState("");
  const [otp, setOtp] = useState("");
  const [wdLoading, setWdLoading] = useState(false);
  const [wdTxId, setWdTxId] = useState("");

  // Transfer
  const [showTransfer, setShowTransfer] = useState(false);
  const [trStep, setTrStep] = useState<"sender" | "recipient" | "amount" | "confirm" | "otp">("sender");
  const [trSender, setTrSender] = useState<AccountType>("standard");
  const [trRecipient, setTrRecipient] = useState<AccountType>("pro-fx");
  const [trAmount, setTrAmount] = useState("");
  const [trOtp, setTrOtp] = useState("");
  const [trTxId, setTrTxId] = useState("");
  const [trLoading, setTrLoading] = useState(false);

  useEffect(() => {
    fetchWallets();
    fetchTransactions();
    fetchAccounts();
    getMpesaNumber().then((p) => {
      if (p) {
        setDepPhone(p);
        setWdPhone(p);
      }
    }).catch(() => {});
  }, []);

  const hasProFx = wallets.some((w) => w.account_type === "pro-fx");
  const hasMt5 = wallets.some((w) => w.account_type === "mt5");

  const accounts: { key: AccountType; label: string; available: boolean }[] = [
    { key: "standard", label: "TradeR (Standard)", available: true },
    { key: "pro-fx", label: "ProFX", available: hasProFx },
    { key: "mt5", label: "MT5", available: hasMt5 },
  ];

  // ----- Deposit -----
  const openDeposit = () => {
    setDepStep("account");
    setDepKes("");
    setDepUsd("");
    setShowDeposit(true);
  };

  const submitDeposit = async () => {
    const kes = depMode === "KES" ? parseFloat(depKes || "0") : parseFloat(depUsd || "0") * RATE;
    const usd = kes / RATE;
    if (!usd || usd < MIN_DEPOSIT) {
      setMessage({ type: "error", text: `Minimum deposit is $${MIN_DEPOSIT}` });
      return;
    }
    if (!depPhone) {
      setMessage({ type: "error", text: "Enter M-Pesa phone number" });
      return;
    }
    if (depAccount === "pro-fx" && !hasProFx) {
      setMessage({ type: "error", text: "You do not have a ProFX account. Please create one first." });
      return;
    }
    if (depAccount === "mt5" && !hasMt5) {
      setMessage({ type: "error", text: "You do not have an MT5 account." });
      return;
    }
    setDepLoading(true);
    try {
      // PWA sends KES amount with currency KSH
      const res = await deposit(kes, depPhone, depAccount);
      setDepStep("done");
      setMessage({ type: "success", text: res.message || "STK has been sent to your phone" });
    } catch (e: any) {
      setMessage({ type: "error", text: e.message || "Deposit failed" });
    } finally {
      setDepLoading(false);
    }
  };

  // ----- Withdraw -----
  const openWithdraw = () => {
    setWdStep("account");
    setWdUsd("");
    setOtp("");
    setShowWithdraw(true);
  };

  const submitWithdrawAmount = async () => {
    const usd = parseFloat(wdUsd);
    if (!usd || usd <= 0) {
      setMessage({ type: "error", text: "Enter a valid amount" });
      return;
    }
    setWdLoading(true);
    try {
      if (wdPhone) await saveMpesaNumber(wdPhone);
      const res: any = await requestWithdrawalOtp(usd, wdAccount);
      setWdTxId(res?.transaction_id || "");
      setWdStep("otp");
      setMessage({ type: "success", text: "OTP sent to your email" });
    } catch (e: any) {
      setMessage({ type: "error", text: e.message || "Failed to request OTP" });
    } finally {
      setWdLoading(false);
    }
  };

  const confirmWd = async () => {
    if (!otp || otp.length !== 6) {
      setMessage({ type: "error", text: "OTP must be 6 digits" });
      return;
    }
    if (!wdTxId) {
      setMessage({ type: "error", text: "Missing transaction ID. Request OTP again." });
      return;
    }
    setWdLoading(true);
    try {
      await confirmWithdrawal(otp, wdTxId);
      setShowWithdraw(false);
      setMessage({ type: "success", text: "Withdrawal verified and submitted" });
      fetchWallets();
      fetchTransactions();
    } catch (e: any) {
      setMessage({ type: "error", text: e.message || "Verification failed" });
    } finally {
      setWdLoading(false);
    }
  };

  // ----- Transfer -----
  const openTransfer = () => {
    setTrStep("sender");
    setTrAmount("");
    setTrOtp("");
    setShowTransfer(true);
  };

  const startTransfer = async () => {
    const amt = parseFloat(trAmount);
    if (!amt || amt <= 0) {
      setMessage({ type: "error", text: "Enter amount" });
      return;
    }
    if (trSender === trRecipient) {
      setMessage({ type: "error", text: "Sender and recipient must differ" });
      return;
    }
    setTrLoading(true);
    try {
      const res = await initiateTransfer(trSender, trRecipient, amt);
      setTrTxId(res?.transaction_id || "");
      setTrStep("otp");
      setMessage({ type: "success", text: "Transfer initiated. Check your email for OTP." });
    } catch (e: any) {
      setMessage({ type: "error", text: e.message || "Transfer failed" });
    } finally {
      setTrLoading(false);
    }
  };

  const confirmTr = async () => {
    if (!trOtp) {
      setMessage({ type: "error", text: "Enter OTP" });
      return;
    }
    setTrLoading(true);
    try {
      await verifyTransfer(trTxId, trOtp);
      setShowTransfer(false);
      setMessage({ type: "success", text: "Transfer completed" });
      fetchWallets();
      fetchTransactions();
    } catch (e: any) {
      setMessage({ type: "error", text: e.message || "Verification failed" });
    } finally {
      setTrLoading(false);
    }
  };

  const AccountPicker = ({
    value,
    onChange,
  }: {
    value: AccountType;
    onChange: (v: AccountType) => void;
  }) => (
    <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 10, justifyContent: "center" }}>
      {accounts.map((a) => {
        const active = value === a.key;
        const disabled = !a.available;
        return (
          <Pressable
            key={a.key}
            onPress={() => !disabled && onChange(a.key)}
            style={{
              paddingHorizontal: 20,
              paddingVertical: 12,
              borderRadius: 14,
              backgroundColor: active ? "#9333EA" : c.cardAlt,
              opacity: disabled ? 0.45 : 1,
            }}
          >
            <Text style={{ color: active ? "#fff" : c.text, fontWeight: "700", fontSize: 15 }}>{a.label.replace(" (Standard)", "")}</Text>
          </Pressable>
        );
      })}
    </View>
  );

  const Numpad = ({ value, onChange }: { value: string; onChange: (v: string) => void }) => {
    const keys = ["1", "2", "3", "4", "5", "6", "7", "8", "9", ".", "0", "⌫"];
    return (
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8, justifyContent: "center" }}>
        {keys.map((k) => (
          <Pressable
            key={k}
            onPress={() => {
              if (k === "⌫") onChange(value.slice(0, -1));
              else if (k === "." && value.includes(".")) return;
              else onChange(value + k);
            }}
            style={{
              width: "30%",
              backgroundColor: c.cardAlt,
              borderRadius: 16,
              paddingVertical: 16,
              alignItems: "center",
            }}
          >
            <Text style={{ fontSize: 20, fontWeight: "600", color: c.text }}>{k}</Text>
          </Pressable>
        ))}
      </View>
    );
  };

  const onRefresh = async () => {
    setRefreshing(true);
    try {
      await Promise.all([fetchWallets(), fetchTransactions(), fetchAccounts()]);
    } finally {
      setRefreshing(false);
    }
  };

  return (
    <Backdrop>
      <ScrollView refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={c.muted} />} contentContainerStyle={{ padding: 16, gap: 22, paddingBottom: 40 }}>
        <View style={{ gap: 4 }}>
          <Text style={{ color: c.text, fontSize: 28, fontWeight: "800" }}>Welcome Back,</Text>
          <Text style={{ color: c.muted, fontSize: 16, fontWeight: "500", textTransform: "capitalize" }}>
            {user?.username ?? "User"}
          </Text>
        </View>

        <WalletBalanceCard />

        <WalletActionButtons
          onTopUp={openDeposit}
          onReset={openWithdraw}
          onTransfer={openTransfer}
        />

        <TransactionList />
      </ScrollView>

      {/* ===== DEPOSIT MODAL ===== */}
      <Modal visible={showDeposit} transparent animationType="slide">
        <View style={{ flex: 1, backgroundColor: "rgba(0,0,0,0.55)", justifyContent: "flex-end" }}>
          <View style={{ backgroundColor: c.card, borderTopLeftRadius: 24, borderTopRightRadius: 24, maxHeight: "92%" }}>
            <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", padding: 16, borderBottomWidth: 1, borderBottomColor: c.border }}>
              <Pressable onPress={() => setShowDeposit(false)}>
                <Text style={{ fontSize: 22, fontWeight: "700", color: c.text }}>✕</Text>
              </Pressable>
              <Text style={{ fontSize: 20, fontWeight: "700", color: c.text }}>Deposit</Text>
              <View style={{ width: 28 }} />
            </View>
            <ScrollView contentContainerStyle={{ padding: 16, gap: 16, paddingBottom: 32 }}>
              {depStep === "account" && (
                <>
                  <Text style={{ color: c.text, fontSize: 16, fontWeight: "600" }}>Select account to deposit into</Text>
                  <AccountPicker value={depAccount} onChange={setDepAccount} />
                  <GradientButton title="Continue" onPress={() => setDepStep("amount")} />
                </>
              )}
              {depStep === "amount" && (
                <>
                  <View style={{ flexDirection: "row", justifyContent: "center", marginBottom: 8 }}>
                    <View style={{ flexDirection: "row", backgroundColor: c.cardAlt, borderRadius: 12, padding: 4 }}>
                      {(["KES", "USD"] as const).map((m) => (
                        <Pressable
                          key={m}
                          onPress={() => setDepMode(m)}
                          style={{
                            paddingHorizontal: 20,
                            paddingVertical: 8,
                            borderRadius: 10,
                            backgroundColor: depMode === m ? "#9333EA" : "transparent",
                          }}
                        >
                          <Text style={{ color: depMode === m ? "#fff" : c.muted, fontWeight: "700" }}>{m}</Text>
                        </Pressable>
                      ))}
                    </View>
                  </View>
                  <Text style={{ color: c.muted, textAlign: "center" }}>{depMode === "KES" ? "You Pay" : "You Get"}</Text>
                  <Text style={{ color: c.text, fontSize: 28, fontWeight: "800", textAlign: "center" }}>
                    {depMode === "KES" ? `${depKes || "0"} KES` : `${depUsd || "0.00"} USD`}
                  </Text>
                  <Text style={{ color: c.muted, textAlign: "center", fontSize: 12 }}>Conversion rate: 1 USD = {RATE} KES</Text>
                  <Text style={{ color: c.muted, textAlign: "center", marginTop: 8 }}>{depMode === "KES" ? "You Get" : "You Pay"}</Text>
                  <Text style={{ color: c.text, fontSize: 28, fontWeight: "800", textAlign: "center" }}>
                    {depMode === "KES" ? `${(parseFloat(depKes || "0") / RATE).toFixed(2)} USD` : `${(parseFloat(depUsd || "0") * RATE).toFixed(0)} KES`}
                  </Text>
                  <TextInput
                    value={depPhone}
                    onChangeText={setDepPhone}
                    keyboardType="phone-pad"
                    placeholder="M-Pesa Phone Number"
                    placeholderTextColor={c.muted}
                    style={{ backgroundColor: c.bg, color: c.text, borderRadius: 14, padding: 14, borderWidth: 1, borderColor: c.border }}
                  />
                  <Text style={{ color: c.muted, textAlign: "center", fontSize: 12 }}>Minimum deposit amount is ${MIN_DEPOSIT} USD</Text>
                  <Numpad value={depMode === "KES" ? depKes : depUsd} onChange={depMode === "KES" ? setDepKes : setDepUsd} />
                  <GradientButton title={depLoading ? "Processing..." : "Deposit"} onPress={submitDeposit} disabled={depLoading} />
                </>
              )}
              {depStep === "done" && (
                <View style={{ alignItems: "center", gap: 12, paddingVertical: 24 }}>
                  <Text style={{ color: c.emeraldLight, fontSize: 18, fontWeight: "700" }}>STK sent</Text>
                  <Text style={{ color: c.muted, textAlign: "center" }}>Check your phone and enter your M-Pesa PIN.</Text>
                  <GradientButton title="Okay" onPress={() => setShowDeposit(false)} />
                </View>
              )}
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* ===== WITHDRAW MODAL ===== */}
      <Modal visible={showWithdraw} transparent animationType="slide">
        <View style={{ flex: 1, backgroundColor: "rgba(0,0,0,0.55)", justifyContent: "flex-end" }}>
          <View style={{ backgroundColor: c.card, borderTopLeftRadius: 24, borderTopRightRadius: 24, maxHeight: "92%" }}>
            <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", padding: 16, borderBottomWidth: 1, borderBottomColor: c.border }}>
              <Pressable onPress={() => setShowWithdraw(false)}>
                <Text style={{ fontSize: 22, fontWeight: "700", color: c.text }}>✕</Text>
              </Pressable>
              <Text style={{ fontSize: 20, fontWeight: "700", color: c.text }}>Withdraw</Text>
              <View style={{ width: 28 }} />
            </View>
            <ScrollView contentContainerStyle={{ padding: 16, gap: 16, paddingBottom: 32 }}>
              {wdStep === "account" && (
                <>
                  <Text style={{ color: c.text, fontSize: 16, fontWeight: "600" }}>Select account to withdraw from</Text>
                  <AccountPicker value={wdAccount} onChange={setWdAccount} />
                  <GradientButton title="Continue" onPress={() => setWdStep("mpesa")} />
                </>
              )}
              {wdStep === "mpesa" && (
                <>
                  <Text style={{ color: c.text, fontSize: 16, fontWeight: "600" }}>M-Pesa number</Text>
                  <TextInput
                    value={wdPhone}
                    onChangeText={setWdPhone}
                    keyboardType="phone-pad"
                    placeholder="2547XXXXXXXX"
                    placeholderTextColor={c.muted}
                    style={{ backgroundColor: c.bg, color: c.text, borderRadius: 14, padding: 14, borderWidth: 1, borderColor: c.border }}
                  />
                  <GradientButton title="Save & Continue" onPress={() => setWdStep("amount")} />
                </>
              )}
              {wdStep === "amount" && (
                <>
                  <Text style={{ color: c.muted, textAlign: "center" }}>You Send</Text>
                  <Text style={{ color: c.text, fontSize: 28, fontWeight: "800", textAlign: "center" }}>
                    {wdUsd || "0.00"} USD
                  </Text>
                  <Text style={{ color: c.muted, textAlign: "center", fontSize: 12 }}>Conversion rate: 1 USD = 125 KES</Text>
                  <Text style={{ color: c.muted, textAlign: "center", marginTop: 8 }}>You Receive</Text>
                  <Text style={{ color: c.text, fontSize: 28, fontWeight: "800", textAlign: "center" }}>
                    {(parseFloat(wdUsd || "0") * 125).toFixed(0)} KES
                  </Text>
                  <Text style={{ color: c.muted, textAlign: "center", fontSize: 12 }}>Available balance is shown on the card above</Text>
                  <Numpad value={wdUsd} onChange={setWdUsd} />
                  <GradientButton title={wdLoading ? "Processing..." : "Withdraw"} onPress={submitWithdrawAmount} disabled={wdLoading} />
                </>
              )}
              {wdStep === "otp" && (
                <>
                  <Text style={{ color: c.muted, textAlign: "center" }}>Enter the OTP sent to your email</Text>
                  <Text style={{ color: c.text, fontSize: 28, fontWeight: "800", textAlign: "center", letterSpacing: 6 }}>
                    {otp.padEnd(6, "•")}
                  </Text>
                  <Numpad value={otp} onChange={(v) => setOtp(v.replace(/\D/g, "").slice(0, 6))} />
                  <GradientButton title={wdLoading ? "…" : "Verify & Withdraw"} onPress={confirmWd} disabled={wdLoading} />
                </>
              )}
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* ===== TRANSFER MODAL ===== */}
      <Modal visible={showTransfer} transparent animationType="slide">
        <View style={{ flex: 1, backgroundColor: "rgba(0,0,0,0.55)", justifyContent: "flex-end" }}>
          <View style={{ backgroundColor: c.card, borderTopLeftRadius: 24, borderTopRightRadius: 24, maxHeight: "92%" }}>
            <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", padding: 16, borderBottomWidth: 1, borderBottomColor: c.border }}>
              <Pressable onPress={() => setShowTransfer(false)}>
                <Text style={{ fontSize: 22, fontWeight: "700", color: c.text }}>✕</Text>
              </Pressable>
              <Text style={{ fontSize: 20, fontWeight: "700", color: c.text }}>Transfer</Text>
              <View style={{ width: 28 }} />
            </View>
            <ScrollView contentContainerStyle={{ padding: 16, gap: 16, paddingBottom: 32 }}>
              {trStep === "sender" && (
                <>
                  <Text style={{ color: c.text, fontSize: 16, fontWeight: "600" }}>From account</Text>
                  <AccountPicker value={trSender} onChange={setTrSender} />
                  <GradientButton title="Next" onPress={() => setTrStep("recipient")} />
                </>
              )}
              {trStep === "recipient" && (
                <>
                  <Text style={{ color: c.text, fontSize: 16, fontWeight: "600" }}>To account</Text>
                  <AccountPicker value={trRecipient} onChange={setTrRecipient} />
                  <GradientButton title="Next" onPress={() => setTrStep("amount")} />
                </>
              )}
              {trStep === "amount" && (
                <>
                  <Text style={{ color: c.text, fontSize: 16, fontWeight: "600" }}>Amount (USD)</Text>
                  <TextInput
                    value={trAmount}
                    onChangeText={setTrAmount}
                    keyboardType="decimal-pad"
                    placeholder="0.00"
                    placeholderTextColor={c.muted}
                    style={{ backgroundColor: c.bg, color: c.text, borderRadius: 14, padding: 14, borderWidth: 1, borderColor: c.border, fontSize: 18 }}
                  />
                  <Numpad value={trAmount} onChange={setTrAmount} />
                  <GradientButton title="Review" onPress={() => setTrStep("confirm")} />
                </>
              )}
              {trStep === "confirm" && (
                <>
                  <Text style={{ color: c.text, fontSize: 16, fontWeight: "600" }}>Confirm transfer</Text>
                  <View style={{ gap: 6, padding: 14, borderRadius: 16, backgroundColor: c.cardAlt }}>
                    <Text style={{ color: c.muted }}>From: {trSender}</Text>
                    <Text style={{ color: c.muted }}>To: {trRecipient}</Text>
                    <Text style={{ color: c.text, fontSize: 20, fontWeight: "800" }}>${parseFloat(trAmount || "0").toFixed(2)}</Text>
                  </View>
                  <GradientButton title={trLoading ? "…" : "Send OTP"} onPress={startTransfer} disabled={trLoading} />
                </>
              )}
              {trStep === "otp" && (
                <>
                  <Text style={{ color: c.muted, textAlign: "center" }}>Enter OTP from email</Text>
                  <Text style={{ color: c.text, fontSize: 28, fontWeight: "800", textAlign: "center", letterSpacing: 6 }}>
                    {trOtp.padEnd(6, "•")}
                  </Text>
                  <Numpad value={trOtp} onChange={(v) => setTrOtp(v.replace(/\D/g, "").slice(0, 6))} />
                  <GradientButton title={trLoading ? "…" : "Confirm Transfer"} onPress={confirmTr} disabled={trLoading} />
                </>
              )}
            </ScrollView>
          </View>
        </View>
      </Modal>

      <NoticeCard message={message} onClose={() => setMessage(null)} />
      <MpesaNotificationWatcher />
    </Backdrop>
  );
}
