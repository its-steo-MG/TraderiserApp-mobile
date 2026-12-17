import { useMemo, useState } from "react";
import { Pressable, ScrollView, Text, View, useWindowDimensions, RefreshControl } from "react-native";
import { Backdrop, GlassView } from "@/components/ui";
import { TransactionDetail, TransactionItem, useWalletTransactions } from "@/components/wallet/WalletParts";
import { c } from "@/theme";
import { useWallet } from "@/store/wallet";

const TABS = [
  { k: "all", label: "All" },
  { k: "deposits", label: "Deposits" },
  { k: "withdrawals", label: "Withdrawals" },
] as const;

type Tab = (typeof TABS)[number]["k"];

export default function Transactions() {
  const [tab, setTab] = useState<Tab>("all");
  const allTxs = useWalletTransactions();
  const { width } = useWindowDimensions();
  const [sel, setSel] = useState<(typeof allTxs)[number] | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const fetchTransactions = useWallet((w) => w.fetchTransactions);
  const fetchWallets = useWallet((w) => w.fetchWallets);

  const filtered = useMemo(() => {
    if (tab === "deposits") {
      return allTxs.filter((tx) => tx.type.toLowerCase() === "deposit");
    }
    if (tab === "withdrawals") {
      return allTxs.filter((tx) => {
        const t = tx.type.toLowerCase();
        return t === "withdrawal" || t === "commission_withdrawal";
      });
    }
    return allTxs;
  }, [allTxs, tab]);

  const emptyLabel =
    tab === "all" ? "transactions" : tab === "deposits" ? "deposits" : "withdrawals";

  const onRefresh = async () => {
    setRefreshing(true);
    try {
      await Promise.all([fetchTransactions?.(), fetchWallets?.()]);
    } finally {
      setRefreshing(false);
    }
  };

  return (
    <Backdrop>
      <ScrollView refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={c.muted} />} contentContainerStyle={{ padding: 16, gap: 16, paddingBottom: 40 }}>
        {/* Responsive pill tabs – only All / Deposits / Withdrawals */}
        <View
          style={{
            flexDirection: "row",
            backgroundColor: c.cardAlt,
            borderRadius: 999,
            padding: 4,
            width: "100%",
          }}
        >
          {TABS.map((t) => {
            const active = tab === t.k;
            return (
              <Pressable
                key={t.k}
                onPress={() => setTab(t.k)}
                style={{
                  flex: 1,
                  paddingVertical: width < 360 ? 10 : 12,
                  paddingHorizontal: 4,
                  borderRadius: 999,
                  alignItems: "center",
                  justifyContent: "center",
                  backgroundColor: active ? c.card : "transparent",
                }}
              >
                <Text
                  numberOfLines={1}
                  adjustsFontSizeToFit
                  style={{
                    color: active ? c.text : c.muted,
                    fontWeight: "600",
                    fontSize: width < 360 ? 12 : 14,
                  }}
                >
                  {t.label}
                </Text>
              </Pressable>
            );
          })}
        </View>

        <GlassView radius={16} strong>
          {filtered.length === 0 ? (
            <Text style={{ color: c.muted, textAlign: "center", padding: 40, fontSize: 16 }}>
              No {emptyLabel} yet
            </Text>
          ) : (
            filtered.map((tx, i) => (
              <View key={tx.id} style={i ? { borderTopWidth: 1, borderTopColor: c.border } : undefined}>
                <TransactionItem tx={tx} onPress={() => setSel(tx)} />
              </View>
            ))
          )}
        </GlassView>
      </ScrollView>
      <TransactionDetail tx={sel} onClose={() => setSel(null)} />
    </Backdrop>
  );
}
