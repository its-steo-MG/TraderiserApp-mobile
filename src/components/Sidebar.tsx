import { SidebarVideo, sidebarVideoHeight } from "./SidebarVideo";
import { DropShine, GlassControl } from "@/components/ui";
import { useSettings } from "@/store/settings";
import { useEffect, useRef } from "react";
import { Alert, Animated, Image, Modal, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { router, usePathname } from "expo-router";
import { LinearGradient } from "expo-linear-gradient";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Bot, Copy, FileText, Hash, Headphones, LayoutDashboard, LogOut, Scale, Sun, Moon, TrendingUp, User, UserCog, Users, Wallet as WalletIcon, Zap, type LucideIcon } from "lucide-react-native";
import { useUI } from "@/store/ui";
import { useWallet } from "@/store/wallet";
import { useAuth } from "@/store/auth";
import { stopRobot } from "@/engine/robotRunner";
import { c, money } from "@/theme";
import { accountLabel, isDemoType, useActiveAccount, useAccountBalance, type AccountType } from "@/store/accounts";
import { SidebarAccountSelect } from "./AccountSwitcher";

type NavItem = { href: string; label: string; Icon: LucideIcon; disabled?: boolean };

/** Same per-account menus as the web app's sidebar (Agent Services and Account Management are not part of the demo). */
function navFor(t?: AccountType): NavItem[] {
  let items: NavItem[];
  if (t === "pro-fx") {
    items = [
      { href: "/dashboard", label: "Dashboard", Icon: LayoutDashboard },
      { href: "/fx-pro-trading", label: "Pro-FX Trading", Icon: Zap, disabled: true },
      { href: "/fx-pro-robots", label: "Pro-Robots", Icon: Bot, disabled: true },
      { href: "/wallet", label: "Wallet", Icon: WalletIcon },
      { href: "/profile", label: "Profile", Icon: User },
      { href: "/copy-trading", label: "Copy Trading", Icon: Copy },
      { href: "/customercare", label: "Customer Care", Icon: Headphones },
    ];
  } else if (t === "mt5" || t === "mt5-demo") {
    items = [
      { href: "/dashboard", label: "Dashboard", Icon: LayoutDashboard },
      { href: "/mt5", label: "MT5 Trading", Icon: TrendingUp, disabled: true },
      { href: "/mt5/bots", label: "EA Robots", Icon: Zap, disabled: true },
      { href: "/wallet", label: "Wallet", Icon: WalletIcon },
      { href: "/profile", label: "Profile", Icon: User },
      { href: "/customercare", label: "Customer Care", Icon: Headphones },
    ];
  } else {
    items = [
      { href: "/dashboard", label: "Dashboard", Icon: LayoutDashboard },
      { href: "/trading", label: "Trading", Icon: TrendingUp },
      { href: "/digits-trading", label: "Digits Trading", Icon: Hash },
      { href: "/robots", label: "Robots", Icon: Bot },
      { href: "/wallet", label: "Wallet", Icon: WalletIcon },
      { href: "/profile", label: "Profile", Icon: User },
      { href: "/copy-trading", label: "Copy Trading", Icon: Copy },
      { href: "/customercare", label: "Customer Care", Icon: Headphones },
      { href: "/agents", label: "Agent Services", Icon: Users },
      { href: "/management", label: "Account Management", Icon: UserCog },
    ];
  }
  if (isDemoType(t)) items = items.filter((i) => i.href !== "/wallet");
  return items;
}

const WIDTH = 264;

export function Sidebar() {
  const open = useUI((u) => u.sidebarOpen);
  const setUI = useUI((u) => u.set);
  const balance = useAccountBalance();
  const signOut = useAuth((a) => a.signOut);
  const account = useActiveAccount();
  const NAV = navFor(account?.account_type);
  const pathname = usePathname();
  const insets = useSafeAreaInsets();
  const x = useRef(new Animated.Value(-WIDTH)).current;

  useEffect(() => {
    Animated.timing(x, { toValue: open ? 0 : -WIDTH, duration: 250, useNativeDriver: true }).start();
  }, [open, x]);

  const close = () => setUI({ sidebarOpen: false });
  const go = (href: string) => {
    close();
    router.navigate(href as never);
  };

  return (
    <Modal visible={open} transparent animationType="none" onRequestClose={close}>
      <Pressable style={[StyleSheet.absoluteFill, { backgroundColor: "rgba(0,0,0,0.5)" }]} onPress={close} />
      <Animated.View style={[s.aside, { backgroundColor: c.sidebarBg, transform: [{ translateX: x }], paddingBottom: insets.bottom }]}>
        <View style={{ height: sidebarVideoHeight(WIDTH, insets.top), overflow: "hidden", backgroundColor: "#000" }}>
          <SidebarVideo />
          {/* video fills the whole header; a faint shade only at the very top (status bar icons) and bottom (logo) */}
          <LinearGradient colors={["rgba(0,0,0,0.30)", "transparent", "transparent", "rgba(0,0,0,0.50)"]} locations={[0, Math.min(0.25, (insets.top + 8) / sidebarVideoHeight(WIDTH, insets.top)), 0.65, 1]} style={StyleSheet.absoluteFill} pointerEvents="none" />
          <View style={{ position: "absolute", left: 16, bottom: 12, flexDirection: "row", alignItems: "center", gap: 8 }}>
            <Image source={require("../../assets/images/logo.png")} style={{ width: 32, height: 32, borderRadius: 8 }} />
            <Text style={{ color: "#fff", fontWeight: "800", fontSize: 16 }}>TradeRiser</Text>
          </View>
        </View>

        <ScrollView contentContainerStyle={{ padding: 12, gap: 8 }}>
          <View style={s.account}>
            <LinearGradient colors={["#FB923C", c.orange]} style={s.accountIcon}>
              <LayoutDashboard size={18} color="#fff" />
            </LinearGradient>
            <View style={{ flex: 1 }}>
              <Text numberOfLines={1} style={{ color: c.text, fontWeight: "600", fontSize: 14 }}>{account ? accountLabel(account) : "Traderiser - Demo"}</Text>
              <Text style={{ color: c.muted, fontSize: 12 }}>{money(balance)}</Text>
            </View>
          </View>

          <SidebarAccountSelect />

          {NAV.map(({ href, label, Icon, disabled }) => {
            const active = !disabled && (pathname === href || (href !== "/mt5" && pathname.startsWith(`${href}/`)) || (href === "/mt5" && pathname.startsWith("/mt5") && pathname !== "/mt5/bots"));
            const inner = (
              <View style={{ flexDirection: "row", alignItems: "center", gap: 12, opacity: disabled ? 0.45 : 1 }}>
                <Icon size={20} color={active ? c.pinkLight : c.muted} />
                <Text style={{ color: active ? c.activeNavText : c.sidebarText, fontWeight: "500", fontSize: 15 }}>{label}</Text>
                {disabled ? <Text style={{ color: c.muted, fontSize: 11, marginLeft: "auto" }}>Soon</Text> : null}
              </View>
            );
            return (
              <Pressable key={href} onPress={() => disabled ? Alert.alert("Under development", "This feature is under development and will be available soon.") : go(href)}>
                {active ? (
                  <LinearGradient colors={["rgba(236,72,153,0.40)", "rgba(219,39,119,0.30)"]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={[s.item, s.itemActive, { overflow: "hidden" }]}>
                    <DropShine radius={16} />
                    {inner}
                  </LinearGradient>
                ) : (
                  <View style={s.item}>{inner}</View>
                )}
              </Pressable>
            );
          })}
        </ScrollView>

        <View style={s.footer}>
          <Pressable
            accessibilityLabel="Toggle theme"
            onPress={() => useSettings.getState().set({ theme: useSettings.getState().theme === "light" ? "dark" : "light" })}
            style={[s.item, { paddingVertical: 5 }]}
          >
            <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
              {c.statusBar === "light" ? <Sun size={18} color={c.muted} /> : <Moon size={18} color={c.muted} />}
              <Text style={{ color: c.sidebarText, fontWeight: "500" }}>{c.statusBar === "light" ? "Light theme" : "Dark theme"}</Text>
            </View>
          </Pressable>
          <GlassControl />
          <Pressable onPress={() => go("/terms")} style={[s.item, { paddingVertical: 5 }]}>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
              <Scale size={18} color={c.muted} />
              <Text style={{ color: c.sidebarText, fontWeight: "500" }}>Terms & Conditions</Text>
            </View>
          </Pressable>
          <Pressable onPress={() => go("/about")} style={[s.item, { paddingVertical: 5 }]}>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
              <FileText size={18} color={c.muted} />
              <Text style={{ color: c.sidebarText, fontWeight: "500" }}>About</Text>
            </View>
          </Pressable>
          <View style={s.version}>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
              <Text style={{ color: c.pink, fontWeight: "700", fontSize: 12 }}>TradeRiser</Text>
              <View style={{ borderRadius: 999, backgroundColor: "#3B82F6", paddingHorizontal: 6, paddingVertical: 1 }}>
                <Text style={{ color: "#fff", fontSize: 9, fontWeight: "800" }}>BETA</Text>
              </View>
            </View>
            <Text style={{ color: c.muted, fontSize: 12 }}>Version 5.0 The Mobile Edition</Text>
          </View>
          <Pressable
            onPress={() => {
              close();
              stopRobot("Robot stopped: logged out");
              signOut();
            }}
            style={[s.item, { paddingVertical: 6 }]}
          >
            <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
              <LogOut size={20} color={c.muted} />
              <Text style={{ color: c.sidebarText, fontWeight: "500", fontSize: 15 }}>Logout</Text>
            </View>
          </Pressable>
        </View>
      </Animated.View>
    </Modal>
  );
}

const s = StyleSheet.create({
  aside: {
    overflow: "hidden",
    position: "absolute",
    top: 0,
    bottom: 0,
    left: 0,
    width: WIDTH,
    borderRightColor: "rgba(127,127,127,0.15)",
    borderRightWidth: 1,
  },
  account: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: 14,
    paddingVertical: 8,
    backgroundColor: "rgba(127,127,127,0.08)",
    borderColor: "rgba(127,127,127,0.18)",
    borderWidth: 1,
    borderRadius: 8,
    marginBottom: 4,
  },
  accountIcon: { width: 32, height: 32, borderRadius: 16, alignItems: "center", justifyContent: "center" },
  item: { paddingHorizontal: 16, paddingVertical: 12, borderRadius: 16, borderWidth: 2, borderColor: "transparent" },
  itemActive: { borderColor: "#F472B6" },
  footer: { paddingHorizontal: 12, paddingVertical: 8, gap: 2, borderTopColor: "rgba(127,127,127,0.18)", borderTopWidth: 1, backgroundColor: "rgba(127,127,127,0.06)" },
  version: { backgroundColor: "rgba(127,127,127,0.08)", borderColor: "rgba(127,127,127,0.18)", borderWidth: 1, borderRadius: 8, paddingHorizontal: 12, paddingVertical: 6, marginVertical: 4 },
});
