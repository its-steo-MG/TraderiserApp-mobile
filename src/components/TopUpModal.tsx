import { Modal, Pressable, Text, View } from "react-native";
import { X } from "lucide-react-native";
import { useUI } from "@/store/ui";
import { MAX_VIRTUAL_BALANCE, useWallet } from "@/store/wallet";
import { GradientButton } from "./ui";
import { tap } from "@/lib/haptics";
import { c, money } from "@/theme";

const AMOUNTS = [1000, 5000, 10000, 50000];

/** Replaces the deposit modal: adds play money instantly. No payment details, no phone number. */
export function TopUpModal() {
  const open = useUI((u) => u.topUpOpen);
  const set = useUI((u) => u.set);
  const { balance, topUp } = useWallet();
  const room = MAX_VIRTUAL_BALANCE - balance;
  return (
    <Modal visible={open} transparent animationType="fade" onRequestClose={() => set({ topUpOpen: false })}>
      <Pressable style={{ flex: 1, backgroundColor: "rgba(0,0,0,0.6)", justifyContent: "center", padding: 16 }} onPress={() => set({ topUpOpen: false })}>
        <Pressable style={{ backgroundColor: c.bg, borderColor: c.border, borderWidth: 1, borderRadius: 24, padding: 22 }} onPress={() => {}}>
          <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
            <Text style={{ color: "#fff", fontSize: 20, fontWeight: "700" }}>Deposit (Demo): add virtual money</Text>
            <Pressable onPress={() => set({ topUpOpen: false })} hitSlop={10}>
              <X size={22} color={c.muted} />
            </Pressable>
          </View>
          <Text style={{ color: c.muted, marginTop: 6, marginBottom: 16 }}>
            Adds virtual money instantly. It has no cash value and can't be withdrawn. Current: {money(balance)}
          </Text>
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 10 }}>
            {AMOUNTS.map((a) => (
              <GradientButton
                key={a}
                title={`+ ${money(a)}`}
                disabled={room <= 0}
                colors={["#059669", "#047857"]}
                style={{ flexBasis: "47%", flexGrow: 1 }}
                onPress={() => {
                  topUp(a);
                  tap("success");
                  set({ topUpOpen: false });
                }}
              />
            ))}
          </View>
          {room <= 0 && <Text style={{ color: c.amberLight, marginTop: 10, fontSize: 12 }}>Demo balance is capped at {money(MAX_VIRTUAL_BALANCE)}.</Text>}
        </Pressable>
      </Pressable>
    </Modal>
  );
}
