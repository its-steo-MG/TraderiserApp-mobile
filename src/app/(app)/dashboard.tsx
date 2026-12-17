import { useEffect, useState } from "react";
import { ScrollView, RefreshControl, Pressable, Text, Alert } from "react-native";
import { Backdrop } from "@/components/ui";
import { DashboardHeader } from "@/components/dashboard/DashboardHeader";
import { BalanceCard } from "@/components/dashboard/BalanceCard";
import { ActivityList } from "@/components/dashboard/ActivityList";
import { MarketOverview } from "@/components/MarketOverview";
import { MarketChartCard } from "@/components/dashboard/MarketChartCard";
import { useAuth } from "@/store/auth";
import { useWallet } from "@/store/wallet";
import { useAccounts, useActiveAccount, isDemoType } from "@/store/accounts";
import { useSettings } from "@/store/settings";
import { useTrades } from "@/store/trades";
import { ActionButtons } from "@/components/dashboard/ActionButtons";
import { ResetDemoCard } from "@/components/dashboard/ResetDemoCard";
import { c } from "@/theme";
import { router } from "expo-router";
import { forexApi } from "@/lib/forex-api";

export default function Dashboard() {
  const user = useAuth((a) => a.user);
  const wallets = useWallet((s) => s.wallets);
  const fetchWallets = useWallet((s) => s.fetchWallets);
  const fetchAccounts = useAccounts((s) => s.fetchAccounts);
  const fetchTrades = useTrades((s) => s.fetchTrades);
  const fetchTransactions = useWallet((s) => s.fetchTransactions);
  const defaultMarket = useSettings((s) => s.defaultMarket);
  const account = useActiveAccount();
  const type = account?.account_type ?? "standard";
  const [show, setShow] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [creating, setCreating] = useState(false);
  const accounts = useAccounts((s) => s.accounts);
  const hasProFx = accounts.some((a) => a.account_type === "pro-fx");
  const isReal = account && account.account_type !== "demo" && account.account_type !== "mt5-demo";

  const createProFx = async () => {
    setCreating(true);
    try {
      await forexApi.createProFx();
      Alert.alert("Success", "Pro-FX account created");
      await fetchAccounts?.();
    } catch (e: unknown) {
      Alert.alert("Failed", e instanceof Error ? e.message : "Could not create Pro-FX account");
    } finally {
      setCreating(false);
    }
  };

  useEffect(() => {
    fetchAccounts?.();
    fetchWallets?.();
    fetchTrades?.();
    fetchTransactions?.();
  }, []);

  const walletList = Array.isArray(wallets) ? wallets : [];
  const isDemo = isDemoType(type);
  const activeWallet =
    walletList.find((w) => account && w.account === account.id) ||
    walletList.find((w) => w.account_type === type);
  // Always the active account's own balance; a demo login never shows the real wallet.
  const balance =
    account?.balance != null && account.balance !== ""
      ? Number(account.balance) || 0
      : Number(activeWallet?.balance) || 0;

  const onRefresh = async () => {
    setRefreshing(true);
    try {
      await Promise.all([
        fetchAccounts?.(),
        fetchWallets?.(),
        fetchTrades?.(),
        fetchTransactions?.(),
      ]);
    } finally {
      setRefreshing(false);
    }
  };

  return (
    <Backdrop>
      <ScrollView refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={c.muted} />} contentContainerStyle={{ padding: 16, gap: 20, paddingBottom: 40 }}>
        <DashboardHeader username={user?.username ?? user?.email ?? ""} accountType={type} />
        <BalanceCard balance={balance} username={user?.username ?? ""} show={show} onToggle={() => setShow(!show)} accountType={type as any} />
        <ActionButtons disabled={isDemo} onTopUp={() => router.push("/(app)/wallet")} onReset={() => router.push("/(app)/wallet")} />
        {type === "demo" && <ResetDemoCard />}
        {isReal && !hasProFx && (
          <Pressable onPress={createProFx} disabled={creating} style={{ backgroundColor: c.pink600, borderRadius: 12, paddingVertical: 14, alignItems: "center" }}>
            <Text style={{ color: "#fff", fontWeight: "700" }}>{creating ? "Creating..." : "Create Pro-FX Account"}</Text>
          </Pressable>
        )}
        <MarketChartCard symbol={type === "pro-fx" || type === "mt5" || type === "mt5-demo" ? "OANDA:EURUSD" : "NASDAQ:AAPL"} />
        <MarketOverview marketId={defaultMarket || "volatility_100"} />
        <ActivityList />
      </ScrollView>
    </Backdrop>
  );
}
