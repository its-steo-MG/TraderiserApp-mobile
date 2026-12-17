import { createElement, useState } from "react";
import { Text, View } from "react-native";
import { tvHtml, type TvVariant } from "./tvHtml";
import { c } from "@/theme";

/** Web build: same TradingView embed inside an iframe. */
export function TradingViewChart({ symbol, height = 500, variant = "advanced" }: { symbol: string; height?: number; variant?: TvVariant }) {
  const [loading, setLoading] = useState(true);
  const dark = c.statusBar === "light";
  return (
    <View style={{ height, width: "100%", overflow: "hidden" }}>
      {createElement("iframe", {
        key: `${symbol}-${variant}-${dark}`,
        srcDoc: tvHtml(symbol, dark, variant),
        title: "TradingView chart",
        onLoad: () => setLoading(false),
        style: { border: 0, width: "100%", height: "100%", background: "transparent" },
      })}
      {loading && (
        <View pointerEvents="none" style={{ position: "absolute", left: 0, right: 0, top: 0, bottom: 0, alignItems: "center", justifyContent: "center" }}>
          <Text style={{ color: c.muted, fontSize: 13 }}>Loading chart...</Text>
        </View>
      )}
    </View>
  );
}
