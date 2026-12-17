import { useEffect, useMemo, useState } from "react";
import { Pressable, ScrollView, Text, TextInput, View, RefreshControl, Alert, Share, Linking, Image, ActivityIndicator } from "react-native";
import * as Clipboard from "expo-clipboard";
import * as ImagePicker from "expo-image-picker";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { LogOut, Settings as SettingsIcon, Target, TrendingDown, TrendingUp, Zap, Gift, Copy, Share2, Wallet as WalletIcon, ArrowDownToLine, MessageCircle, X, ChevronDown, Image as ImageIcon } from "lucide-react-native";
import { Backdrop, GradientButton, OutlineButton } from "@/components/ui";
import { useAuth } from "@/store/auth";
import { useAccounts, useActiveAccount, accountLabel } from "@/store/accounts";
import { useWallet } from "@/store/wallet";
import { api } from "@/lib/api";
import { secureStorage } from "@/lib/secureStorage";
import { env } from "@/config/env";
import { c, money } from "@/theme";
import { router } from "expo-router";

type Tab = "overview" | "settings" | "security";

/** Backend may send booleans as true/"true"/1; anything else means not a marketer. */
function isMarketer(user: unknown): boolean {
  const v = (user as { is_marketo?: unknown } | null)?.is_marketo;
  return v === true || v === 1 || v === "true" || v === "True" || v === "1";
}

export default function Profile() {
  const user = useAuth((a) => a.user);
  const signOut = useAuth((a) => a.signOut);
  const [tab, setTab] = useState<Tab>("overview");
  const [refreshing, setRefreshing] = useState(false);
  const fetchAccounts = useAccounts((s) => s.fetchAccounts);

  const onRefresh = async () => {
    setRefreshing(true);
    try {
      await fetchAccounts?.();
    } finally {
      setRefreshing(false);
    }
  };

  const logout = () => {
    Alert.alert("Log out?", "You will need to sign in again.", [
      { text: "Cancel", style: "cancel" },
      { text: "Log out", style: "destructive", onPress: () => signOut() },
    ]);
  };

  const initials = (user?.username || user?.email || "?").slice(0, 2).toUpperCase();

  return (
    <Backdrop>
      <ScrollView
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={c.muted} />}
        contentContainerStyle={{ padding: 16, gap: 16, paddingBottom: 40 }}
      >
        {/* Profile Header */}
        <View style={{ borderRadius: 16, padding: 20, borderWidth: 1, borderColor: c.border, backgroundColor: c.card, gap: 14 }}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 14 }}>
            <View style={{ width: 64, height: 64, borderRadius: 32, borderWidth: 2, borderColor: "#EC4899", backgroundColor: c.cardAlt, alignItems: "center", justifyContent: "center" }}>
              <Text style={{ color: c.text, fontSize: 22, fontWeight: "800" }}>{initials}</Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={{ color: c.text, fontSize: 22, fontWeight: "800" }}>{user?.username || "User"}</Text>
              <Text style={{ color: c.muted }}>{user?.email}</Text>
              <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6, marginTop: 8 }}>
                {user?.is_email_verified && (
                  <View style={{ backgroundColor: "rgba(16,185,129,0.12)", paddingHorizontal: 8, paddingVertical: 3, borderRadius: 999 }}>
                    <Text style={{ color: "#10B981", fontSize: 11, fontWeight: "700" }}>Email Verified</Text>
                  </View>
                )}
                {user?.kyc_status === "approved" && (
                  <View style={{ backgroundColor: "rgba(16,185,129,0.12)", paddingHorizontal: 8, paddingVertical: 3, borderRadius: 999 }}>
                    <Text style={{ color: "#10B981", fontSize: 11, fontWeight: "700" }}>KYC Verified</Text>
                  </View>
                )}
              </View>
            </View>
          </View>
          <View style={{ flexDirection: "row", gap: 10 }}>
            <OutlineButton title="Edit Profile" onPress={() => setTab("settings")} style={{ flex: 1 }} />
            <Pressable onPress={logout} style={{ flex: 1, borderWidth: 1, borderColor: "#EF4444", borderRadius: 12, paddingVertical: 12, alignItems: "center" }}>
              <Text style={{ color: "#EF4444", fontWeight: "700" }}>Logout</Text>
            </Pressable>
          </View>
        </View>

        <AccountSwitcherCard />

        {/* Tabs */}
        <View style={{ flexDirection: "row", backgroundColor: c.cardAlt, borderRadius: 12, padding: 4 }}>
          {(["overview", "settings", "security"] as Tab[]).map((k) => (
            <Pressable
              key={k}
              onPress={() => setTab(k)}
              style={{ flex: 1, paddingVertical: 10, borderRadius: 8, alignItems: "center", backgroundColor: tab === k ? c.card : "transparent" }}
            >
              <Text style={{ color: tab === k ? c.text : c.muted, fontWeight: "600", textTransform: "capitalize" }}>{k}</Text>
            </Pressable>
          ))}
        </View>

        {tab === "overview" && <Overview />}
        {tab === "settings" && <Settings />}
        {tab === "security" && <Security />}
      </ScrollView>
    </Backdrop>
  );
}

function AccountSwitcherCard() {
  const accounts = useAccounts((s) => s.accounts);
  const active = useActiveAccount();
  const switchTo = useAccounts((s) => s.switchTo);

  return (
    <View style={{ borderRadius: 16, padding: 16, borderWidth: 1, borderColor: c.border, backgroundColor: c.card, gap: 10 }}>
      <Text style={{ color: c.text, fontSize: 17, fontWeight: "700" }}>Your Accounts</Text>
      <Text style={{ color: c.muted, fontSize: 12 }}>Switch between trading accounts</Text>
      {accounts.map((a) => {
        const isActive = active?.id === a.id;
        return (
          <Pressable
            key={a.id}
            onPress={() => switchTo(a.id)}
            style={{
              padding: 12,
              borderRadius: 12,
              borderWidth: 2,
              borderColor: isActive ? "#EC4899" : c.border,
              backgroundColor: isActive ? "rgba(236,72,153,0.08)" : c.cardAlt,
            }}
          >
            <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
              <Text style={{ color: c.text, fontWeight: "700", textTransform: "capitalize" }}>{accountLabel(a)}</Text>
              {isActive && <Text style={{ color: "#EC4899", fontSize: 12, fontWeight: "700" }}>Active</Text>}
            </View>
            <Text style={{ color: c.muted, marginTop: 4 }}>{money(Number(a.balance) || 0)}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

function Overview() {
  // Ask the server fresh each time Profile opens, so a stale saved user can never show the cards.
  const refreshUser = useAuth((a) => a.refreshUser);
  const user = useAuth((a) => a.user);
  const [checked, setChecked] = useState(false);
  useEffect(() => {
    let alive = true;
    Promise.resolve(refreshUser?.())
      .catch(() => {})
      .finally(() => alive && setChecked(true));
    return () => {
      alive = false;
    };
  }, []);
  const showMarketerCards = checked && isMarketer(user);
  const trades = useWallet((w) => w.transactions) ?? [];
  // Simple stats from wallet transactions as proxy; real trade stats can be added later
  const stats = useMemo(() => {
    const deposits = trades.filter((t: any) => (t.transaction_type || t.type) === "deposit");
    return {
      total: trades.length,
      deposits: deposits.length,
    };
  }, [trades]);

  return (
    <View style={{ gap: 16 }}>
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 10 }}>
        <StatCard label="Transactions" value={String(stats.total)} Icon={Target} color={c.blueLight} />
        <StatCard label="Deposits" value={String(stats.deposits)} Icon={TrendingUp} color={c.emeraldLight} />
      </View>
      {showMarketerCards && (
        <>
          <ReferralCard />
          <CommissionCard />
        </>
      )}
    </View>
  );
}

function StatCard({ label, value, Icon, color }: { label: string; value: string; Icon: any; color: string }) {
  return (
    <View style={{ flex: 1, minWidth: 140, borderRadius: 14, padding: 14, borderWidth: 1, borderColor: c.border, backgroundColor: c.card }}>
      <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
        <Text style={{ color: c.muted, fontSize: 12 }}>{label}</Text>
        <Icon size={16} color={color} />
      </View>
      <Text style={{ color: c.text, fontSize: 22, fontWeight: "800", marginTop: 6 }}>{value}</Text>
    </View>
  );
}

const MPESA_APP_URL = "https://mpesa-orpin-gamma.vercel.app/login";
const MESSAGES_APP_URL = "https://messages-apktrader.vercel.app";

function withPhone(base: string, phone: string) {
  return phone ? `${base}?phone=${encodeURIComponent(phone)}` : base;
}

function ReferralCard() {
  const user = useAuth((a) => a.user) as any;
  const refreshUser = useAuth((a) => a.refreshUser);
  const link: string = user?.referral_link || "";
  const userKey = String(user?.id ?? user?.email ?? "");

  const [mpesaConnected, setMpesaConnected] = useState<boolean>(!!user?.mpesa_connected);
  const [messagesConnected, setMessagesConnected] = useState(false);
  const [mpesaPhone, setMpesaPhone] = useState<string>(user?.phone || "");
  const [showForm, setShowForm] = useState(false);
  const [busy, setBusy] = useState(false);
  const [realName, setRealName] = useState("");
  const [phoneNumber, setPhoneNumber] = useState("");
  const [photo, setPhoto] = useState<{ uri: string; name: string; type: string } | null>(null);
  const [pin, setPin] = useState("");

  // Backend reports mpesa_connected; it doesn't report Messages, so that's remembered on the phone.
  useEffect(() => {
    setMpesaConnected(!!user?.mpesa_connected);
  }, [user?.mpesa_connected]);

  useEffect(() => {
    if (!userKey) return;
    (async () => {
      const [m, p] = await Promise.all([
        AsyncStorage.getItem(`messages_connected:${userKey}`),
        AsyncStorage.getItem(`mpesa_phone:${userKey}`),
      ]);
      if (m === "1") setMessagesConnected(true);
      if (p) setMpesaPhone(p);
    })().catch(() => {});
  }, [userKey]);

  if (!isMarketer(user) || !link) return null;

  const copy = async () => {
    await Clipboard.setStringAsync(link);
    Alert.alert("Copied", "Referral link copied to clipboard!");
  };

  const share = async () => {
    try {
      await Share.share({ message: `Join me on TradeRiser: ${link}`, url: link, title: "Join TradeRiser with my referral" });
    } catch {
      Linking.openURL(`https://wa.me/?text=${encodeURIComponent("Join me on TradeRiser: " + link)}`);
    }
  };

  const pickPhoto = async () => {
    const res = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ImagePicker.MediaTypeOptions.Images, quality: 0.8 });
    if (res.canceled || !res.assets[0]) return;
    const a = res.assets[0];
    const name = a.fileName || a.uri.split("/").pop() || "profile.jpg";
    const type = a.mimeType || (name.toLowerCase().endsWith(".png") ? "image/png" : "image/jpeg");
    setPhoto({ uri: a.uri, name, type });
  };

  const connectMpesa = async () => {
    if (!realName.trim() || !phoneNumber.trim() || !photo || !/^\d{4}$/.test(pin)) {
      Alert.alert("Missing details", "Please enter your real name, phone number, a photo and a 4-digit PIN.");
      return;
    }
    setBusy(true);
    try {
      // Refreshes the access token first if it has expired.
      await api.get("/api/accounts/account/");
      const token = await secureStorage.getAccess();
      if (!token) throw new Error("Please log in again.");

      const form = new FormData();
      form.append("real_name", realName.trim());
      form.append("phone_number", phoneNumber.trim());
      form.append("pin", pin);
      form.append("profile_photo", photo as any);

      const res = await fetch(`${env.apiBaseUrl}/api/mpesa/connect/`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` }, // let fetch set the multipart boundary
        body: form,
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(body?.error || body?.detail || `Failed (${res.status})`);

      const phone = phoneNumber.trim();
      setMpesaConnected(true);
      setMpesaPhone(phone);
      setShowForm(false);
      setPin("");
      if (userKey) AsyncStorage.setItem(`mpesa_phone:${userKey}`, phone).catch(() => {});
      await refreshUser?.().catch(() => {});
      Alert.alert("Connected", "M-Pesa connected successfully!");
    } catch (e: unknown) {
      Alert.alert("Could not connect", e instanceof Error ? e.message : "Failed to connect.");
    } finally {
      setBusy(false);
    }
  };

  const openMpesa = () => Linking.openURL(withPhone(MPESA_APP_URL, mpesaPhone));
  const openMessages = () => Linking.openURL(withPhone(MESSAGES_APP_URL, mpesaPhone));

  const connectMessages = async () => {
    setBusy(true);
    try {
      await api.post("/api/mpesa-notif/connect/", {});
      setMessagesConnected(true);
      if (userKey) AsyncStorage.setItem(`messages_connected:${userKey}`, "1").catch(() => {});
    } catch {
      // Same as the PWA: open the Messages app even if the call fails.
    } finally {
      setBusy(false);
      openMessages();
    }
  };

  const input = { backgroundColor: c.bg, color: c.text, borderRadius: 12, padding: 12, borderWidth: 1, borderColor: c.border } as const;
  const pinkBtn = { backgroundColor: "#DB2777", borderRadius: 12, paddingVertical: 13, alignItems: "center", justifyContent: "center", flexDirection: "row", gap: 8 } as const;
  const darkBtn = { ...pinkBtn, backgroundColor: c.cardAlt, borderWidth: 1, borderColor: c.border } as const;

  return (
    <View style={{ borderRadius: 16, padding: 16, borderWidth: 1, borderColor: c.border, backgroundColor: c.card, gap: 12 }}>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
        <Gift size={18} color="#EC4899" />
        <Text style={{ color: c.text, fontSize: 17, fontWeight: "700" }}>Your Referral Link</Text>
      </View>
      <Text style={{ color: c.muted, fontSize: 12 }}>Share this link with friends and earn rewards when they sign up</Text>
      <View style={{ flexDirection: "row", gap: 8, alignItems: "center" }}>
        <Text numberOfLines={1} style={{ flex: 1, color: c.text, fontFamily: "monospace", fontSize: 12, ...input }}>{link}</Text>
        <Pressable onPress={copy} style={{ backgroundColor: "#DB2777", padding: 11, borderRadius: 10 }}>
          <Copy size={16} color="#fff" />
        </Pressable>
        <Pressable onPress={share} style={{ backgroundColor: "#DB2777", padding: 11, borderRadius: 10 }}>
          <Share2 size={16} color="#fff" />
        </Pressable>
      </View>
      <Text style={{ color: c.muted, fontSize: 11 }}>Anyone who signs up using this link will be associated with your MarketO account.</Text>

      {!mpesaConnected ? (
        <View style={{ gap: 12, marginTop: 4 }}>
          <Pressable onPress={() => setShowForm((v) => !v)} style={pinkBtn}>
            {showForm ? <X size={16} color="#fff" /> : null}
            <Text style={{ color: "#fff", fontWeight: "700" }}>{showForm ? "Cancel" : "Connect to M-Pesa App"}</Text>
            {!showForm ? <ChevronDown size={16} color="#fff" /> : null}
          </Pressable>

          {showForm && (
            <View style={{ borderRadius: 16, borderWidth: 1, borderColor: c.border, backgroundColor: c.cardAlt, padding: 14, gap: 10 }}>
              <Text style={{ color: c.text, fontWeight: "700", fontSize: 15 }}>Connect to M-Pesa</Text>

              <Text style={{ color: c.muted, fontSize: 12 }}>Real Name (as in M-Pesa)</Text>
              <TextInput value={realName} onChangeText={setRealName} placeholder="Enter your full name" placeholderTextColor={c.muted} style={input} />

              <Text style={{ color: c.muted, fontSize: 12 }}>M-Pesa Phone Number</Text>
              <TextInput value={phoneNumber} onChangeText={(t) => setPhoneNumber(t.replace(/\D/g, ""))} keyboardType="number-pad" maxLength={15} placeholder="e.g. 254712345678" placeholderTextColor={c.muted} style={input} />

              <Text style={{ color: c.muted, fontSize: 12 }}>Profile Photo</Text>
              <Pressable onPress={pickPhoto} style={{ ...input, flexDirection: "row", alignItems: "center", gap: 10 }}>
                {photo ? (
                  <Image source={{ uri: photo.uri }} style={{ width: 36, height: 36, borderRadius: 18 }} />
                ) : (
                  <ImageIcon size={18} color={c.muted} />
                )}
                <Text style={{ color: photo ? c.text : c.muted, flex: 1 }} numberOfLines={1}>{photo ? photo.name : "Choose a photo"}</Text>
              </Pressable>

              <Text style={{ color: c.muted, fontSize: 12 }}>4-Digit PIN</Text>
              <TextInput value={pin} onChangeText={(t) => setPin(t.replace(/\D/g, "").slice(0, 4))} keyboardType="number-pad" secureTextEntry maxLength={4} placeholder="••••" placeholderTextColor={c.muted} style={{ ...input, textAlign: "center", letterSpacing: 8 }} />

              <Pressable onPress={connectMpesa} disabled={busy} style={{ ...pinkBtn, opacity: busy ? 0.6 : 1 }}>
                {busy ? <ActivityIndicator size="small" color="#fff" /> : null}
                <Text style={{ color: "#fff", fontWeight: "700" }}>{busy ? "Connecting..." : "Connect"}</Text>
              </Pressable>
            </View>
          )}
        </View>
      ) : (
        <View style={{ gap: 10, marginTop: 4 }}>
          <Text style={{ color: "#10B981", fontWeight: "600", textAlign: "center" }}>M-Pesa Connected Successfully!</Text>
          <Pressable onPress={openMpesa} style={pinkBtn}>
            <Text style={{ color: "#fff", fontWeight: "700" }}>Login to M-Pesa App</Text>
          </Pressable>
          {!messagesConnected ? (
            <Pressable onPress={connectMessages} disabled={busy} style={{ ...darkBtn, opacity: busy ? 0.6 : 1 }}>
              <MessageCircle size={18} color={c.text} />
              <Text style={{ color: c.text, fontWeight: "700" }}>{busy ? "Connecting..." : "Connect to Messages"}</Text>
            </Pressable>
          ) : (
            <Pressable onPress={openMessages} style={darkBtn}>
              <MessageCircle size={18} color={c.text} />
              <Text style={{ color: c.text, fontWeight: "700" }}>Open Messages</Text>
            </Pressable>
          )}
        </View>
      )}
    </View>
  );
}

function CommissionCard() {
  const user = useAuth((a) => a.user);
  const isMarketo = isMarketer(user);
  const [data, setData] = useState<any>(null);
  const [amount, setAmount] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!isMarketo) return;
    (async () => {
      try {
        const res = await api.get("/api/wallet/commission/");
        setData(res);
      } catch {}
    })();
  }, [isMarketo]);

  if (!isMarketo || !data) return null;

  const available = parseFloat(data.available_balance || "0");

  const withdraw = async () => {
    const v = parseFloat(amount);
    if (!v || v <= 0 || v > available) {
      Alert.alert("Invalid amount");
      return;
    }
    setLoading(true);
    try {
      await api.post("/api/wallet/commission/withdraw/", { amount: v });
      Alert.alert("Submitted", "Withdrawal request submitted");
      setAmount("");
    } catch (e: any) {
      Alert.alert("Error", e.message || "Failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={{ borderRadius: 16, padding: 16, borderWidth: 1, borderColor: c.border, backgroundColor: c.card, gap: 12 }}>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
        <WalletIcon size={18} color="#EC4899" />
        <Text style={{ color: c.text, fontSize: 17, fontWeight: "700" }}>Commission Wallet</Text>
      </View>
      <View style={{ flexDirection: "row", gap: 8 }}>
        <BalBox label="Total" value={data.total_balance} />
        <BalBox label="Available" value={data.available_balance} accent />
        <BalBox label="Pending" value={data.pending_balance} />
      </View>
      {available > 0 && (
        <>
          <TextInput
            value={amount}
            onChangeText={setAmount}
            keyboardType="decimal-pad"
            placeholder={`Max $${available.toFixed(2)}`}
            placeholderTextColor={c.muted}
            style={{ backgroundColor: c.bg, color: c.text, borderRadius: 12, padding: 12, borderWidth: 1, borderColor: c.border }}
          />
          <GradientButton title={loading ? "Submitting..." : "Withdraw Available"} onPress={withdraw} disabled={loading} />
        </>
      )}
    </View>
  );
}

function BalBox({ label, value, accent }: { label: string; value: string; accent?: boolean }) {
  return (
    <View style={{ flex: 1, padding: 10, borderRadius: 12, borderWidth: 1, borderColor: c.border, backgroundColor: accent ? "rgba(16,185,129,0.08)" : c.cardAlt, alignItems: "center" }}>
      <Text style={{ color: c.muted, fontSize: 11 }}>{label}</Text>
      <Text style={{ color: c.text, fontWeight: "800", marginTop: 2 }}>${parseFloat(value || "0").toFixed(2)}</Text>
    </View>
  );
}

function Settings() {
  const user = useAuth((a) => a.user);
  const [phone, setPhone] = useState(user?.phone || "");
  const [username, setUsername] = useState(user?.username || "");

  return (
    <View style={{ gap: 16 }}>
      <View style={{ borderRadius: 16, padding: 16, borderWidth: 1, borderColor: c.border, backgroundColor: c.card, gap: 12 }}>
        <Text style={{ color: c.text, fontSize: 17, fontWeight: "700" }}>Personal Information</Text>
        <Text style={{ color: c.muted, fontSize: 12 }}>Update your profile details</Text>
        <Text style={{ color: c.muted, fontSize: 12 }}>Username</Text>
        <TextInput value={username} onChangeText={setUsername} style={{ backgroundColor: c.bg, color: c.text, borderRadius: 12, padding: 12, borderWidth: 1, borderColor: c.border }} />
        <Text style={{ color: c.muted, fontSize: 12 }}>Email</Text>
        <TextInput value={user?.email || ""} editable={false} style={{ backgroundColor: c.bg, color: c.muted, borderRadius: 12, padding: 12, borderWidth: 1, borderColor: c.border }} />
        <Text style={{ color: c.muted, fontSize: 12 }}>Phone</Text>
        <TextInput value={phone} onChangeText={setPhone} keyboardType="phone-pad" style={{ backgroundColor: c.bg, color: c.text, borderRadius: 12, padding: 12, borderWidth: 1, borderColor: c.border }} />
        <GradientButton title="Save Changes" onPress={() => Alert.alert("Saved", "Profile updates will sync when the backend endpoint is available.")} />
      </View>
    </View>
  );
}

function Security() {
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [confirm, setConfirm] = useState("");

  const update = async () => {
    if (next !== confirm) {
      Alert.alert("Passwords do not match");
      return;
    }
    Alert.alert("Password", "Password change will use the existing reset flow. Use Forgot Password from login if needed.");
  };

  return (
    <View style={{ gap: 16 }}>
      <View style={{ borderRadius: 16, padding: 16, borderWidth: 1, borderColor: c.border, backgroundColor: c.card, gap: 12 }}>
        <Text style={{ color: c.text, fontSize: 17, fontWeight: "700" }}>Change Password</Text>
        <TextInput value={current} onChangeText={setCurrent} secureTextEntry placeholder="Current Password" placeholderTextColor={c.muted} style={{ backgroundColor: c.bg, color: c.text, borderRadius: 12, padding: 12, borderWidth: 1, borderColor: c.border }} />
        <TextInput value={next} onChangeText={setNext} secureTextEntry placeholder="New Password" placeholderTextColor={c.muted} style={{ backgroundColor: c.bg, color: c.text, borderRadius: 12, padding: 12, borderWidth: 1, borderColor: c.border }} />
        <TextInput value={confirm} onChangeText={setConfirm} secureTextEntry placeholder="Confirm Password" placeholderTextColor={c.muted} style={{ backgroundColor: c.bg, color: c.text, borderRadius: 12, padding: 12, borderWidth: 1, borderColor: c.border }} />
        <GradientButton title="Update Password" onPress={update} />
      </View>
      <View style={{ borderRadius: 16, padding: 16, borderWidth: 1, borderColor: c.border, backgroundColor: c.card, gap: 8 }}>
        <Text style={{ color: c.text, fontSize: 17, fontWeight: "700" }}>Two-Factor Authentication</Text>
        <Text style={{ color: c.muted }}>Authenticator App — Disabled</Text>
        <OutlineButton title="Enable 2FA" onPress={() => Alert.alert("2FA", "2FA setup will be available in a future update.")} />
      </View>
    </View>
  );
}
