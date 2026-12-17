/** Builds the page that hosts the TradingView embed (same widgets and options as the web app). */
export type TvVariant = "advanced" | "technical";

export function tvHtml(symbol: string, dark: boolean, variant: TvVariant = "advanced") {
  const bg = dark ? "#0a0a0a" : "#f7f8ff";
  const src =
    variant === "technical"
      ? "https://s3.tradingview.com/external-embedding/embed-widget-technical-analysis.js"
      : "https://s3.tradingview.com/external-embedding/embed-widget-advanced-chart.js";
  const cfg =
    variant === "technical"
      ? { interval: "1m", width: "100%", height: "100%", isTransparent: true, symbol, showIntervalTabs: true, displayMode: "single", locale: "en", colorTheme: dark ? "dark" : "light" }
      : {
          allow_symbol_change: true,
          calendar: false,
          details: false,
          hide_side_toolbar: true,
          hide_top_toolbar: false,
          hide_legend: false,
          hide_volume: false,
          interval: symbol.includes("USD") ? "60" : "D",
          locale: "en",
          save_image: false,
          style: "1",
          symbol,
          theme: dark ? "dark" : "light",
          timezone: "Etc/UTC",
          backgroundColor: bg,
          gridColor: dark ? "rgba(255,255,255,0.06)" : "rgba(99,102,241,0.08)",
          autosize: true,
          support_host: "https://www.tradingview.com",
        };
  return `<!DOCTYPE html><html><head><meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1"><style>html,body{margin:0;padding:0;height:100%;background:${bg};overflow:hidden}.tradingview-widget-container,.tradingview-widget-container__widget{height:100%;width:100%}</style></head><body><div class="tradingview-widget-container"><div class="tradingview-widget-container__widget"></div><script type="text/javascript" src="${src}" async>${JSON.stringify(cfg)}</script></div></body></html>`;
}
