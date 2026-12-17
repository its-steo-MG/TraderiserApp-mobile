import React from "react";
import {
  View,
  Text,
  TextInput,
  Pressable,
  StyleSheet,
  ActivityIndicator,
  type TextInputProps,
  type ViewStyle,
  type TextStyle,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { c, gradients } from "@/theme";

export function Backdrop({ children, style }: { children: React.ReactNode; style?: ViewStyle }) {
  return (
    <View style={[{ flex: 1, backgroundColor: c.bg }, style]}>
      {children}
    </View>
  );
}

export function PageBackground({ children }: { children: React.ReactNode }) {
  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <LinearGradient
        colors={["#0f0a1a", "#09090B", "#0a0a12"]}
        style={StyleSheet.absoluteFill}
      />
      {children}
    </View>
  );
}

export function DemoBanner() {
  return (
    <View style={styles.demoBanner}>
      <Text style={styles.demoText}>DEMO ACCOUNT</Text>
    </View>
  );
}

export function GradientButton({
  title,
  onPress,
  disabled,
  loading,
  style,
}: {
  title: string;
  onPress?: () => void;
  disabled?: boolean;
  loading?: boolean;
  style?: ViewStyle;
}) {
  return (
    <Pressable onPress={onPress} disabled={disabled || loading} style={[{ opacity: disabled ? 0.5 : 1 }, style]}>
      <LinearGradient
        colors={[...gradients.primary]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 0 }}
        style={styles.gradBtn}
      >
        {loading ? (
          <ActivityIndicator color="#fff" />
        ) : (
          <Text style={styles.gradBtnText}>{title}</Text>
        )}
      </LinearGradient>
    </Pressable>
  );
}

export function OutlineButton({
  title,
  onPress,
  style,
}: {
  title: string;
  onPress?: () => void;
  style?: ViewStyle;
}) {
  return (
    <Pressable onPress={onPress} style={[styles.outlineBtn, style]}>
      <Text style={styles.outlineBtnText}>{title}</Text>
    </Pressable>
  );
}

export function Input({
  label,
  style,
  ...rest
}: TextInputProps & { label?: string; style?: ViewStyle }) {
  return (
    <View style={{ marginBottom: 12 }}>
      {label ? <Text style={styles.label}>{label}</Text> : null}
      <TextInput
        placeholderTextColor={c.textDim}
        style={[styles.input, style]}
        {...rest}
      />
    </View>
  );
}

export function PillTabs<T extends string>({
  value,
  options,
  onChange,
}: {
  value: T;
  options: { value: T; label: string }[];
  onChange: (v: T) => void;
}) {
  return (
    <View style={styles.pillRow}>
      {options.map((o) => {
        const active = o.value === value;
        return (
          <Pressable
            key={o.value}
            onPress={() => onChange(o.value)}
            style={[styles.pill, active && styles.pillActive]}
          >
            <Text style={[styles.pillText, active && styles.pillTextActive]}>{o.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export const styles = StyleSheet.create({
  label: {
    color: c.textMuted,
    fontSize: 13,
    marginBottom: 6,
    fontWeight: "500",
  },
  input: {
    backgroundColor: c.bgMuted,
    borderWidth: 1,
    borderColor: c.border,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 12,
    color: c.text,
    fontSize: 16,
  },
  gradBtn: {
    borderRadius: 14,
    paddingVertical: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  gradBtnText: {
    color: "#fff",
    fontWeight: "700",
    fontSize: 16,
  },
  outlineBtn: {
    borderRadius: 14,
    paddingVertical: 12,
    alignItems: "center",
    borderWidth: 1,
    borderColor: c.borderStrong,
  },
  outlineBtnText: {
    color: c.text,
    fontWeight: "600",
  },
  demoBanner: {
    backgroundColor: c.warning,
    paddingVertical: 4,
    alignItems: "center",
  },
  demoText: {
    color: "#000",
    fontWeight: "800",
    fontSize: 11,
    letterSpacing: 1,
  },
  pillRow: {
    flexDirection: "row",
    backgroundColor: c.bgMuted,
    borderRadius: 12,
    padding: 4,
    gap: 4,
  },
  pill: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 10,
    alignItems: "center",
  },
  pillActive: {
    backgroundColor: c.primarySoft,
  },
  pillText: {
    color: c.textMuted,
    fontWeight: "600",
    fontSize: 13,
  },
  pillTextActive: {
    color: c.primary,
  },
});
