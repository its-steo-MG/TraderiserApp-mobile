import { useEffect, useState } from "react";
import { Pressable, Text, TextInput, View } from "react-native";
import { tok } from "./tokens";

const PRESETS = [1, 5, 10, 25, 50, 100];
const TICKS = [1, 2, 3, 5, 10];

export function StakePanel({ stake, setStake, ticks, setTicks }: { stake: number; setStake: (v: number) => void; ticks: number; setTicks: (v: number) => void }) {
  const [text, setText] = useState(String(stake));
  useEffect(() => setText(String(stake)), [stake]);
  const t = tok();
  const sideBtn = { width: 48, height: 56, borderRadius: 6, backgroundColor: t.muted, borderWidth: 1, borderColor: t.border, alignItems: "center", justifyContent: "center" } as const;
  return (
    <View style={{ gap: 12 }}>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
        <Pressable onPress={() => setStake(Math.max(0.5, stake - 1))} style={sideBtn}>
          <Text style={{ color: t.fg, fontSize: 20 }}>−</Text>
        </Pressable>
        <View style={{ flex: 1, height: 56, borderRadius: 6, borderWidth: 1, borderColor: t.blueBorder, backgroundColor: t.card, justifyContent: "center" }}>
          <Text style={{ color: t.blue, fontSize: 10, letterSpacing: 1.2, textAlign: "center" }}>STAKE</Text>
          <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6 }}>
            <Text style={{ color: t.blue }}>$</Text>
            <TextInput
              value={text}
              onChangeText={(t) => setText(t.replace(/[^0-9.]/g, ""))}
              onEndEditing={() => setStake(Math.min(10000, Math.max(0.5, parseFloat(text) || 0.5)))}
              onBlur={() => setStake(Math.min(10000, Math.max(0.5, parseFloat(text) || 0.5)))}
              keyboardType="decimal-pad"
              style={{ color: t.fg, fontSize: 22, fontWeight: "600", minWidth: 70, textAlign: "center", padding: 0 }}
            />
          </View>
        </View>
        <Pressable onPress={() => setStake(Math.min(10000, stake + 1))} style={sideBtn}>
          <Text style={{ color: t.fg, fontSize: 20 }}>+</Text>
        </Pressable>
      </View>
      <View style={{ flexDirection: "row", gap: 8 }}>
        {PRESETS.map((v) => (
          <Pressable
            key={v}
            onPress={() => setStake(v)}
            style={{ flex: 1, height: 36, borderRadius: 6, borderWidth: 1, alignItems: "center", justifyContent: "center", borderColor: stake === v ? "#3B82F6" : t.border, backgroundColor: stake === v ? "rgba(59,130,246,0.1)" : t.muted }}
          >
            <Text style={{ color: stake === v ? t.blue : t.mutedFg, fontSize: 13, fontWeight: "500" }}>${v}</Text>
          </Pressable>
        ))}
      </View>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
        <Text style={{ color: t.mutedFg, fontSize: 13, fontWeight: "500", width: 44 }}>Ticks</Text>
        {TICKS.map((n) => (
          <Pressable
            key={n}
            onPress={() => setTicks(n)}
            style={{ flex: 1, height: 32, borderRadius: 6, borderWidth: 1, alignItems: "center", justifyContent: "center", borderColor: ticks === n ? "#3B82F6" : t.border, backgroundColor: ticks === n ? "rgba(59,130,246,0.1)" : t.muted }}
          >
            <Text style={{ color: ticks === n ? t.blue : t.mutedFg, fontSize: 13, fontWeight: "500" }}>{n}</Text>
          </Pressable>
        ))}
      </View>
    </View>
  );
}
