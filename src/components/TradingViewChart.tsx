import { useState } from "react";
import { ActivityIndicator, Text, View } from "react-native";
import { WebView } from "react-native-webview";
import { tvHtml, type TvVariant } from "./tvHtml";
import { c } from "@/theme";

/** Real TradingView chart (read-only market data), embedded the same way as the web app. */
export function TradingViewChart({ symbol, height = 500, variant = "advanced" }: { symbol: string; height?: number; variant?: TvVariant }) {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const dark = c.statusBar === "light";
  return (
    <View style={{ height, width: "100%", overflow: "hidden" }}>
      {error ? (
        <View style={{ flex: 1, alignItems: "center", justifyContent: "center" }}>
          <Text style={{ color: c.roseLight }}>Failed to load TradingView widget</Text>
        </View>
      ) : (
        <WebView
          key={`${symbol}-${variant}-${dark}`}
          originWhitelist={["*"]}
          source={{ html: tvHtml(symbol, dark, variant), baseUrl: "https://www.tradingview.com" }}
          javaScriptEnabled
          domStorageEnabled
          setSupportMultipleWindows={false}
          style={{ flex: 1, backgroundColor: "transparent" }}
          onLoadEnd={() => setLoading(false)}
          onError={() => setError(true)}
          nestedScrollEnabled
        />
      )}
      {loading && !error && (
        <View pointerEvents="none" style={{ position: "absolute", left: 0, right: 0, top: 0, bottom: 0, alignItems: "center", justifyContent: "center" }}>
          <ActivityIndicator color={c.muted} />
          <Text style={{ color: c.muted, fontSize: 13, marginTop: 6 }}>Loading chart...</Text>
        </View>
      )}
    </View>
  );
}
