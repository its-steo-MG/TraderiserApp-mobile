import { useState } from "react";
import { Image, Pressable, Text, View } from "react-native";
import { Check, ChevronDown, Plus, Wallet as WalletIcon } from "lucide-react-native";
import { accountLabel, isDemoType, useAccounts, useActiveAccount, useDisplayedAccounts, type Account, type AccountType } from "@/store/accounts";
import { tap } from "@/lib/haptics";
import { c, money } from "@/theme";

export function accountIcon(t?: AccountType) {
  if (t === "pro-fx") return require("../../assets/images/pro-fx-account-icon.png");
  if (isDemoType(t)) return require("../../assets/images/demo-account-icon.png");
  return require("../../assets/images/real-account-icon.png");
}

function switchAccount(id: number, onError: (m: string | null) => void) {
  const err = useAccounts.getState().switchTo(id);
  onError(err);
  if (!err) tap("success");
  return !err;
}

function Bal({ id, style }: { id: number; style?: object }) {
  const b = useAccounts((s) => Number(s.accounts.find((a) => a.id === id)?.balance) || 0);
  return <Text style={style}>{money(b)}</Text>;
}

/** Sidebar account select (the web app's <select> under the account card). Shows the accounts for the current login type. */
export function SidebarAccountSelect() {
  const active = useActiveAccount();
  const list = useDisplayedAccounts();
  const [open, setOpen] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  if (!active || list.length < 2) return null;
  return (
    <View style={{ marginBottom: 4 }}>
      <Pressable
        accessibilityLabel="Switch account"
        onPress={() => setOpen(!open)}
        style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", borderRadius: 8, borderWidth: 1, borderColor: "rgba(127,127,127,0.25)", backgroundColor: "rgba(127,127,127,0.10)", paddingHorizontal: 12, paddingVertical: 9 }}
      >
        <Text numberOfLines={1} style={{ color: c.text, fontSize: 13, flex: 1 }}>
          {accountLabel(active)} (<Bal id={active.id} style={{ color: c.text, fontSize: 13 }} />)
        </Text>
        <ChevronDown size={16} color={c.muted} />
      </Pressable>
      {open && (
        <View style={{ marginTop: 4, borderRadius: 8, borderWidth: 1, borderColor: "rgba(127,127,127,0.25)", backgroundColor: c.card, overflow: "hidden" }}>
          {list.map((a) => (
            <Pressable
              key={a.id}
              onPress={() => switchAccount(a.id, setErr) && setOpen(false)}
              style={({ pressed }) => ({ flexDirection: "row", alignItems: "center", gap: 8, paddingHorizontal: 12, paddingVertical: 10, backgroundColor: pressed ? c.glassStrong : "transparent" })}
            >
              <Text style={{ color: c.text, fontSize: 13, flex: 1 }}>
                {accountLabel(a)} (<Bal id={a.id} style={{ color: c.text, fontSize: 13 }} />)
              </Text>
              {a.id === active.id && <Check size={14} color={c.pink} />}
            </Pressable>
          ))}
        </View>
      )}
      {err && <Text style={{ color: c.roseLight, fontSize: 12, marginTop: 6 }}>{err}</Text>}
    </View>
  );
}

/** Profile "Your Accounts" card: every account the user owns, with Active badge. */
export function ProfileAccountSwitcher() {
  const accounts = useAccounts((s) => s.accounts);
  const activeId = useAccounts((s) => s.activeId);
  const [err, setErr] = useState<string | null>(null);
  const [note, setNote] = useState(false);
  return (
    <View style={{ borderRadius: 14, padding: 18, borderWidth: 1, borderColor: c.border, backgroundColor: c.bg, gap: 12 }}>
      <View>
        <Text style={{ color: c.text, fontSize: 18, fontWeight: "700" }}>Your Accounts</Text>
        <Text style={{ color: c.muted, marginTop: 2 }}>Switch between trading accounts</Text>
      </View>
      {accounts.map((a) => (
        <AccountRow key={a.id} a={a} active={a.id === activeId} onPress={() => switchAccount(a.id, setErr)} />
      ))}
      {err && <Text style={{ color: c.roseLight, fontSize: 12 }}>{err}</Text>}
      <Pressable onPress={() => setNote(!note)} style={{ marginTop: 4, backgroundColor: c.pink600, borderRadius: 8, paddingVertical: 11, flexDirection: "row", gap: 8, alignItems: "center", justifyContent: "center" }}>
        <Plus size={16} color="#fff" />
        <Text style={{ color: "#fff", fontWeight: "600" }}>Create Account</Text>
      </Pressable>
      {note && <Text style={{ color: c.muted, fontSize: 12 }}>Accounts are loaded from your TradeRiser backend.</Text>}
    </View>
  );
}

function AccountRow({ a, active, onPress }: { a: Account; active: boolean; onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      style={{ padding: 12, borderRadius: 8, borderWidth: 2, borderColor: active ? c.pink : c.border700, backgroundColor: active ? "rgba(236,72,153,0.12)" : c.card }}
    >
      <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 6 }}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
          <Image source={accountIcon(a.account_type)} style={{ width: 22, height: 22, borderRadius: 11 }} />
          <Text style={{ color: c.text, fontWeight: "700", textTransform: "capitalize" }}>{a.account_type}</Text>
          <View style={{ borderRadius: 999, backgroundColor: "rgba(245,158,11,0.18)", paddingHorizontal: 7, paddingVertical: 1 }}>
            
          </View>
        </View>
        {active && (
          <View style={{ backgroundColor: c.pink600, borderRadius: 6, paddingHorizontal: 8, paddingVertical: 2 }}>
            <Text style={{ color: "#fff", fontSize: 11, fontWeight: "700" }}>Active</Text>
          </View>
        )}
      </View>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
        <WalletIcon size={14} color={c.muted} />
        <Bal id={a.id} style={{ color: c.muted, fontSize: 13 }} />
        <Text style={{ color: c.faint, fontSize: 12 }}>· {a.platform === "mt5" ? "MT5-style" : "Traderiser"} · {a.login}</Text>
      </View>
    </Pressable>
  );
}
