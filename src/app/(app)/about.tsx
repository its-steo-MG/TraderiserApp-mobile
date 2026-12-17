import { ScrollView, Text, View } from "react-native";
import { Backdrop } from "@/components/ui";
import { RETURN_FACTOR } from "@/engine/contracts";
import { c } from "@/theme";

const SECTIONS: [string, string][] = [
  ["Practice only", "TradeRiser Demo uses virtual money (V$). It has no cash value. There are no deposits, withdrawals, transfers or payment methods of any kind, and the app doesn't connect to any trading backend."],
  ["Fair prices", "Prices come either from an unbiased random simulator or from a read-only public price feed. Every user sees the same prices, and nothing in the app changes outcomes for a particular account."],
  [
    "How contracts settle",
    `Entry is the first tick after you buy; exit is the chosen number of ticks later. Digit contracts use the last digit of the exit price. A winning contract pays stake × ${RETURN_FACTOR} ÷ win probability, so Even/Odd pays ×1.90 and Matches pays ×9.50.`,
  ],
  ["Robots and martingale", "Robots repeat the same contracts automatically. Martingale raises the stake after a loss; it doesn't change the odds, and a losing streak grows stakes quickly. Stop loss always caps the session."],
  ["Digit statistics", "The digit circles show how often each digit appeared recently. They describe the past; they don't predict the next tick."],
];

export default function About() {
  return (
    <Backdrop>
      <ScrollView contentContainerStyle={{ padding: 16, gap: 14, paddingBottom: 40 }}>
        {SECTIONS.map(([h, b]) => (
          <View key={h} style={{ borderRadius: 16, borderWidth: 1, borderColor: c.border, backgroundColor: c.bg, padding: 16 }}>
            <Text style={{ color: c.text, fontWeight: "700", fontSize: 16, marginBottom: 6 }}>{h}</Text>
            <Text style={{ color: c.muted, lineHeight: 20 }}>{b}</Text>
          </View>
        ))}
      </ScrollView>
    </Backdrop>
  );
}
