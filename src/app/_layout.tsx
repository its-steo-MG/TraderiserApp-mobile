import { useEffect, useState } from "react";
import { ActivityIndicator, View } from "react-native";
import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useAuth } from "@/store/auth";
import { useSettings } from "@/store/settings";
import { useTrades } from "@/store/trades";
import { useWallet } from "@/store/wallet";
import { useRobot } from "@/store/robot";
import { tickHub } from "@/engine/tickHub";
import { recoverOpenTrades } from "@/engine/tradeEngine";
import { startFxEngine, useFx } from "@/engine/fx";
import { preloadSounds } from "@/lib/sound";
import { startCopyEngine, useCopy } from "@/engine/copyBots";
import { useAccounts } from "@/store/accounts";
import { configureNotifications } from "@/lib/notifications";
import { c, applyTheme } from "@/theme";
import { rebuildStyles } from "@/components/ui";

const queryClient = new QueryClient();

function useAppReady() {
  const authHydrated = useAuth((a) => a.hydrated);
  const [storesReady, setStoresReady] = useState(false);
  useEffect(() => {
    useAuth.getState().hydrate();
    configureNotifications();
    // Filter out any store that failed to load (circular import / bad export)
    // so s.persist never throws "Cannot read property 'persist' of undefined".
    const stores = [useWallet, useTrades, useSettings, useRobot, useFx, useCopy, useAccounts].filter(
      (s): s is NonNullable<typeof s> => typeof s === "function" && typeof (s as any).getState === "function"
    );
    let done = false;
    const check = () => {
      if (done) return;
      const allHydrated = stores.every((s) => {
        // Stores without persist are considered ready
        if (!s?.persist) return true;
        return s.persist.hasHydrated();
      });
      if (allHydrated) {
        done = true;
        try {
          if (!useAccounts.getState().accounts.length) useAccounts.getState().setup("demo");
        } catch {}
        try { recoverOpenTrades(); } catch {}
        try { startFxEngine(); } catch {}
        try { preloadSounds(); } catch {}
        try { startCopyEngine(); } catch {}
        try { tickHub.setSource(useSettings.getState().tickSource); } catch {}
        setStoresReady(true);
      }
    };
    const unsubs = stores
      .map((s) => s?.persist?.onFinishHydration?.(check))
      .filter(Boolean) as (() => void)[];
    check();
    return () => unsubs.forEach((u) => u());
  }, []);
  return authHydrated && storesReady;
}

export default function RootLayout() {
  const ready = useAppReady();
  const tickSource = useSettings((s) => s.tickSource);
  const theme = useSettings((s) => s.theme ?? "dark");
  const glass = useSettings((s) => s.glass ?? "clear");
  applyTheme(theme, glass);
  rebuildStyles();
  useEffect(() => {
    if (ready) tickHub.setSource(tickSource);
  }, [ready, tickSource]);

  return (
    <SafeAreaProvider>
      <QueryClientProvider client={queryClient}>
        <StatusBar style={c.statusBar} />
        {!ready ? (
          <View style={{ flex: 1, backgroundColor: c.bg, alignItems: "center", justifyContent: "center" }}>
            <ActivityIndicator color={c.pink} />
          </View>
        ) : (
          <Stack key={theme + glass} screenOptions={{ headerShown: false, contentStyle: { backgroundColor: c.bg } }}>
            <Stack.Screen name="index" />
            <Stack.Screen name="(auth)" />
            <Stack.Screen name="(app)" />
            <Stack.Screen
              name="trade/[id]"
              options={{ headerShown: true, title: "Contract details", headerStyle: { backgroundColor: c.bg }, headerTintColor: c.text }}
            />
          </Stack>
        )}
      </QueryClientProvider>
    </SafeAreaProvider>
  );
}
