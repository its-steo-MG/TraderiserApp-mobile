import { tok } from "@/components/trading/tokens";
import { Pressable, Text, View } from "react-native";
import { c } from "@/theme";

export function DigitPicker({ digits, selected, onSelect }: { digits: number[]; selected: number; onSelect: (d: number) => void }) {
  return (
    <View style={{ flexDirection: "row", gap: 6 }}>
      {Array.from({ length: 10 }, (_, d) => {
        const enabled = digits.includes(d);
        const sel = d === selected;
        return (
          <Pressable
            key={d}
            disabled={!enabled}
            onPress={() => onSelect(d)}
            style={{ flex: 1, height: 40, borderRadius: 6, alignItems: "center", justifyContent: "center", backgroundColor: sel ? c.blue : tok().muted, borderWidth: sel ? 0 : 1, borderColor: tok().border, opacity: enabled ? 1 : 0.3 }}
          >
            <Text style={{ color: sel ? "#fff" : c.text, fontWeight: "500" }}>{d}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}
