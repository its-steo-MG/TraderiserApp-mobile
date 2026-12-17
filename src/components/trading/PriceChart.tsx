import { useState, type ReactNode } from "react";
import { Text, View } from "react-native";
import Svg, { Defs, G, Line, LinearGradient as SvgGradient, Path, Rect, Stop, Circle, Text as SvgText } from "react-native-svg";
import { LinearGradient } from "expo-linear-gradient";
import { c } from "@/theme";
import { bollinger, ema, INDICATORS, macd, OSCILLATOR_ORDER, rsi, sma, stochRsi, traderSmart, type Candle, type IndicatorId } from "@/lib/indicators";

const UP = "#22c55e";
const DOWN = "#ef4444";
const TICKS_PER_CANDLE = 5;

function buildCandles(prices: number[], size: number): Candle[] {
  const out: Candle[] = [];
  for (let i = 0; i < prices.length; i += size) {
    const chunk = prices.slice(i, i + size).filter(Number.isFinite);
    if (!chunk.length) continue;
    out.push({ open: chunk[0], close: chunk[chunk.length - 1], high: Math.max(...chunk), low: Math.min(...chunk), forming: chunk.length < size });
  }
  return out;
}

/** SVG path through finite points; NaN values break the line (indicator warm-up). */
function linePath(vals: number[], xOf: (i: number) => number, yOf: (v: number) => number): string {
  let d = "";
  let pen = false;
  vals.forEach((v, i) => {
    const y = Number.isFinite(v) ? yOf(v) : NaN;
    if (!Number.isFinite(y)) { pen = false; return; }
    d += `${pen ? "L" : "M"}${xOf(i).toFixed(1)},${y.toFixed(1)} `;
    pen = true;
  });
  return d.trim();
}

const VISIBLE_CANDLES = 40;
/** Height of each oscillator pane (Stoch RSI / RSI / MACD) drawn under the candles. */
export const OSC_PANE_H = 72;

export function PriceChart({ prices, chartType = "line", decimals = 2, burst, indicators = [] }: { prices: number[]; chartType?: "line" | "candle"; decimals?: number; burst?: { won: boolean } | null; indicators?: IndicatorId[] }) {
  const [size, setSize] = useState({ w: 0, h: 0 });
  const dark = c.statusBar === "light";
  const gridColor = dark ? "rgba(255,255,255,0.10)" : "rgba(15,23,42,0.10)";
  const labelColor = dark ? "rgba(255,255,255,0.7)" : "rgba(15,23,42,0.72)";
  const { w, h } = size;
  const fmt = (p: number) => Number.isFinite(p) ? p.toFixed(Math.min(decimals, 4)) : "—";

  // Filter out any non-finite prices before drawing
  const clean = (prices || []).filter(Number.isFinite);

  let body: ReactNode = null;
  if (w > 0 && h > 0 && clean.length >= 2) {
    if (chartType === "candle") {
      const all = buildCandles(clean, TICKS_PER_CANDLE);
      const startIdx = Math.max(0, all.length - VISIBLE_CANDLES);
      const candles = all.slice(startIdx);
      if (candles.length >= 1) {
        const has = (id: IndicatorId) => indicators.includes(id);
        const vis = (arr: number[]) => arr.slice(startIdx);
        const closes = all.map((k) => k.close);
        const colorOf = (id: IndicatorId) => INDICATORS.find((d) => d.id === id)?.color ?? "#3B82F6";

        // Indicators are computed on every candle we have, then cut to the visible window
        const smaV = has("sma") ? vis(sma(closes, 20)) : null;
        const emaV = has("ema") ? vis(ema(closes, 9)) : null;
        const bbAll = has("bb") ? bollinger(closes, 20, 2) : null;
        const bbV = bbAll ? { mid: vis(bbAll.mid), upper: vis(bbAll.upper), lower: vis(bbAll.lower) } : null;
        const smartV = has("traderSmart") ? traderSmart(all).slice(startIdx) : null;
        const oscIds = OSCILLATOR_ORDER.filter(has);

        const padR = 70, padB = 22, padT = 46, padL = 4, paneGap = 4;
        const cw = w - padL - padR;
        const oscTotal = oscIds.length * (OSC_PANE_H + paneGap);
        const ch = Math.max(60, h - padT - padB - oscTotal);

        const overlayVals = [
          ...(smaV ?? []), ...(emaV ?? []), ...(bbV ? [...bbV.upper, ...bbV.lower] : []),
        ].filter(Number.isFinite);
        let hi = Math.max(...candles.map((x) => x.high), ...overlayVals);
        let lo = Math.min(...candles.map((x) => x.low), ...overlayVals);
        const range = hi - lo || hi * 0.001 || 1;
        const headroom = smartV ? 0.2 : 0.12;
        hi += range * headroom;
        lo -= range * headroom;
        const yOf = (p: number) => padT + ((hi - p) / (hi - lo || 1)) * ch;
        const slot = cw / candles.length;
        const bw = Math.max(3, slot * 0.62);
        const xOf = (i: number) => padL + i * slot + slot / 2;
        const last = candles[candles.length - 1];
        const lastX = xOf(candles.length - 1);
        const yLast = yOf(last.close);
        const lastUp = last.close >= last.open;
        const gridN = ch > 170 ? 8 : 4;
        const lastFinite = (arr: number[] | null | undefined) => {
          if (!arr) return NaN;
          for (let i = arr.length - 1; i >= 0; i--) if (Number.isFinite(arr[i])) return arr[i];
          return NaN;
        };

        // Bollinger fill between upper and lower bands
        let bbFill = "";
        if (bbV) {
          const idx = bbV.upper.map((u, i) => (Number.isFinite(u) && Number.isFinite(bbV.lower[i]) ? i : -1)).filter((i) => i >= 0);
          if (idx.length >= 2) {
            bbFill = idx.map((i, n) => `${n ? "L" : "M"}${xOf(i).toFixed(1)},${yOf(bbV.upper[i]).toFixed(1)}`).join(" ")
              + " " + [...idx].reverse().map((i) => `L${xOf(i).toFixed(1)},${yOf(bbV.lower[i]).toFixed(1)}`).join(" ") + " Z";
          }
        }

        const legend: { text: string; color: string }[] = [];
        if (smaV) legend.push({ text: `SMA 20  ${fmt(lastFinite(smaV))}`, color: colorOf("sma") });
        if (emaV) legend.push({ text: `EMA 9  ${fmt(lastFinite(emaV))}`, color: colorOf("ema") });
        if (bbV) legend.push({ text: `BB 20 2  ${fmt(lastFinite(bbV.upper))} / ${fmt(lastFinite(bbV.lower))}`, color: colorOf("bb") });
        if (smartV) {
          let lastSig = "Scanning…";
          for (let i = smartV.length - 1; i >= 0; i--) if (smartV[i]) { lastSig = smartV[i] === "SR" ? "Strong Rise" : "Strong Fall"; break; }
          legend.push({ text: `TraderSmart  ${lastSig}`, color: colorOf("traderSmart") });
        }
        const warming = indicators.length > 0 && all.length < 34;

        // Oscillator panes
        const panes = oscIds.map((id, n) => {
          const top = padT + ch + paneGap + n * (OSC_PANE_H + paneGap) + 4;
          const ph = OSC_PANE_H - 6;
          const sep = <Line key={`sep-${id}`} x1={0} x2={w} y1={top - 3} y2={top - 3} stroke={gridColor} strokeWidth={1} />;
          if (id === "stochRsi" || id === "rsi") {
            const yP = (v: number) => top + ((100 - v) / 100) * ph;
            const [upL, dnL] = id === "rsi" ? [70, 30] : [80, 20];
            const sr = id === "stochRsi" ? stochRsi(closes) : null;
            const kV = sr ? vis(sr.k) : vis(rsi(closes, 14));
            const dV = sr ? vis(sr.d) : null;
            const kNow = lastFinite(kV);
            const dNow = lastFinite(dV);
            const state = !Number.isFinite(kNow) ? "warming up" : kNow >= upL ? "Overbought" : kNow <= dnL ? "Oversold" : "Neutral";
            const stateColor = state === "Overbought" ? DOWN : state === "Oversold" ? UP : labelColor;
            return (
              <G key={id}>
                {sep}
                <Rect x={padL} y={yP(upL)} width={cw} height={yP(dnL) - yP(upL)} fill={id === "rsi" ? "rgba(232,121,249,0.07)" : "rgba(59,130,246,0.07)"} />
                <Line x1={padL} x2={padL + cw} y1={yP(upL)} y2={yP(upL)} stroke={gridColor} strokeDasharray="3,3" />
                <Line x1={padL} x2={padL + cw} y1={yP(dnL)} y2={yP(dnL)} stroke={gridColor} strokeDasharray="3,3" />
                <SvgText x={padL + cw + 6} y={yP(upL) + 3} fill={labelColor} fontSize={9}>{upL}</SvgText>
                <SvgText x={padL + cw + 6} y={yP(dnL) + 3} fill={labelColor} fontSize={9}>{dnL}</SvgText>
                <Path d={linePath(kV, xOf, yP)} stroke={id === "rsi" ? colorOf("rsi") : "#3B82F6"} strokeWidth={1.6} fill="none" />
                {dV && <Path d={linePath(dV, xOf, yP)} stroke="#F59E0B" strokeWidth={1.4} fill="none" />}
                <SvgText x={padL + 6} y={top + 9} fontSize={9.5} fill={labelColor} fontWeight="bold">
                  {id === "rsi" ? `RSI 14  ${Number.isFinite(kNow) ? kNow.toFixed(1) : "—"}` : `Stoch RSI 14 14 3 3  K ${Number.isFinite(kNow) ? kNow.toFixed(1) : "—"}  D ${Number.isFinite(dNow) ? dNow.toFixed(1) : "—"}`}
                </SvgText>
                <SvgText x={padL + cw - 4} y={top + 9} fontSize={9.5} fill={stateColor} fontWeight="bold" textAnchor="end">{state}</SvgText>
              </G>
            );
          }
          // MACD
          const m = macd(closes);
          const lineV = vis(m.line), sigV = vis(m.signal), histV = vis(m.hist);
          const absMax = Math.max(1e-9, ...[...lineV, ...sigV, ...histV].filter(Number.isFinite).map(Math.abs));
          const mid = top + ph / 2;
          const yM = (v: number) => mid - (v / absMax) * (ph / 2 - 4);
          const hNow = lastFinite(histV);
          return (
            <G key={id}>
              {sep}
              <Line x1={padL} x2={padL + cw} y1={mid} y2={mid} stroke={gridColor} strokeDasharray="3,3" />
              <SvgText x={padL + cw + 6} y={mid + 3} fill={labelColor} fontSize={9}>0</SvgText>
              {histV.map((v, i) => {
                if (!Number.isFinite(v)) return null;
                const y = yM(v);
                const prev = histV[i - 1];
                const rising = !Number.isFinite(prev) || v >= prev;
                const col = v >= 0 ? (rising ? "rgba(34,197,94,0.85)" : "rgba(34,197,94,0.45)") : (rising ? "rgba(239,68,68,0.45)" : "rgba(239,68,68,0.85)");
                return <Rect key={i} x={xOf(i) - bw / 2} y={Math.min(y, mid)} width={bw} height={Math.max(1, Math.abs(y - mid))} fill={col} />;
              })}
              <Path d={linePath(lineV, xOf, yM)} stroke={colorOf("macd")} strokeWidth={1.5} fill="none" />
              <Path d={linePath(sigV, xOf, yM)} stroke="#F59E0B" strokeWidth={1.3} fill="none" />
              <SvgText x={padL + 6} y={top + 9} fontSize={9.5} fill={labelColor} fontWeight="bold">
                {`MACD 12 26 9  ${Number.isFinite(lastFinite(lineV)) ? lastFinite(lineV).toFixed(Math.min(decimals + 1, 5)) : "—"}`}
              </SvgText>
              <SvgText x={padL + cw - 4} y={top + 9} fontSize={9.5} fill={!Number.isFinite(hNow) ? labelColor : hNow >= 0 ? UP : DOWN} fontWeight="bold" textAnchor="end">
                {!Number.isFinite(hNow) ? "warming up" : hNow >= 0 ? "Bullish" : "Bearish"}
              </SvgText>
            </G>
          );
        });

        body = (
          <>
            <Svg width={w} height={h}>
              {Array.from({ length: gridN + 1 }, (_, i) => {
                const p = hi - (i / gridN) * (hi - lo);
                const y = yOf(p);
                if (!Number.isFinite(y)) return null;
                return (
                  <G key={i}>
                    <Line x1={padL} x2={padL + cw} y1={y} y2={y} stroke={gridColor} strokeWidth={1} strokeDasharray="2,4" />
                    <SvgText x={padL + cw + 6} y={y + 3} fill={labelColor} fontSize={10}>{fmt(p)}</SvgText>
                  </G>
                );
              })}
              {bbV && bbFill ? <Path d={bbFill} fill="rgba(168,85,247,0.08)" /> : null}
              {bbV && (
                <>
                  <Path d={linePath(bbV.upper, xOf, yOf)} stroke={colorOf("bb")} strokeWidth={1.2} fill="none" />
                  <Path d={linePath(bbV.lower, xOf, yOf)} stroke={colorOf("bb")} strokeWidth={1.2} fill="none" />
                  <Path d={linePath(bbV.mid, xOf, yOf)} stroke={colorOf("bb")} strokeWidth={1} strokeDasharray="4,3" fill="none" opacity={0.8} />
                </>
              )}
              {candles.map((k, i) => {
                const x = xOf(i);
                const color = k.close >= k.open ? UP : DOWN;
                const top = yOf(Math.max(k.open, k.close));
                const bot = yOf(Math.min(k.open, k.close));
                if (!Number.isFinite(top) || !Number.isFinite(bot)) return null;
                return (
                  <G key={i} opacity={k.forming ? 0.95 : 1}>
                    <Line x1={x} x2={x} y1={yOf(k.high)} y2={yOf(k.low)} stroke={color} strokeWidth={1.2} />
                    <Rect x={x - bw / 2} y={top} width={bw} height={Math.max(2, bot - top)} fill={color} />
                  </G>
                );
              })}
              {smaV && <Path d={linePath(smaV, xOf, yOf)} stroke={colorOf("sma")} strokeWidth={1.6} fill="none" />}
              {emaV && <Path d={linePath(emaV, xOf, yOf)} stroke={colorOf("ema")} strokeWidth={1.6} fill="none" />}
              {smartV && smartV.map((sig, i) => {
                if (!sig) return null;
                const k = candles[i];
                const x = xOf(i);
                const a = Math.max(4, Math.min(7, bw * 0.8));
                if (sig === "SR") {
                  const y = yOf(k.high) - 4;
                  return (
                    <G key={`s${i}`}>
                      <Path d={`M${x},${y - 2 * a} L${x - a},${y - a} L${x - a / 2.5},${y - a} L${x - a / 2.5},${y} L${x + a / 2.5},${y} L${x + a / 2.5},${y - a} L${x + a},${y - a} Z`} fill={UP} />
                      <SvgText x={x} y={y - 2 * a - 3} fill={UP} fontSize={9} fontWeight="bold" textAnchor="middle">SR</SvgText>
                    </G>
                  );
                }
                const y = yOf(k.low) + 4;
                return (
                  <G key={`s${i}`}>
                    <Path d={`M${x},${y + 2 * a} L${x - a},${y + a} L${x - a / 2.5},${y + a} L${x - a / 2.5},${y} L${x + a / 2.5},${y} L${x + a / 2.5},${y + a} L${x + a},${y + a} Z`} fill={DOWN} />
                    <SvgText x={x} y={y + 2 * a + 10} fill={DOWN} fontSize={9} fontWeight="bold" textAnchor="middle">SF</SvgText>
                  </G>
                );
              })}
              {Number.isFinite(yLast) && (
                <>
                  <Line x1={padL} x2={padL + cw} y1={yLast} y2={yLast} stroke={lastUp ? "rgba(34,197,94,0.7)" : "rgba(239,68,68,0.7)"} strokeDasharray="3,3" />
                  <Rect x={padL + cw + 2} y={yLast - 9} width={padR - 6} height={18} fill={lastUp ? "#16a34a" : "#dc2626"} />
                  <SvgText x={padL + cw + 6} y={yLast + 4} fill="#fff" fontSize={11} fontWeight="bold">{fmt(last.close)}</SvgText>
                </>
              )}
              {legend.map((l, i) => (
                <SvgText key={`lg${i}`} x={padL + 8} y={padT + 10 + i * 12} fill={l.color} fontSize={9.5} fontWeight="bold">{l.text}</SvgText>
              ))}
              {warming && (
                <SvgText x={padL + cw / 2} y={padT + ch - 6} fill={labelColor} fontSize={9.5} textAnchor="middle">Collecting candles — indicators fill in as more ticks arrive</SvgText>
              )}
              {panes}
            </Svg>
            {burst && Number.isFinite(yLast) && (
              <View pointerEvents="none" style={{ position: "absolute", left: lastX - 22, top: yLast - 10 }}>
                <View style={{ backgroundColor: burst.won ? "#22c55e" : "#ef4444", borderRadius: 999, paddingHorizontal: 8, paddingVertical: 2 }}>
                  <Text style={{ color: "#fff", fontSize: 10, fontWeight: "800" }}>{burst.won ? "WIN" : "LOSS"}</Text>
                </View>
              </View>
            )}
          </>
        );
      }
    } else {
      const visible = clean.slice(-80);
      const min = Math.min(...visible);
      const max = Math.max(...visible);
      const pad = (max - min) * 0.15 || 1;
      const lo = min - pad;
      const hi = max + pad;
      const chartW = w - 70;
      const chartBottom = h - 24;
      const usableH = h - 48;
      const yOf = (p: number) => chartBottom - ((p - lo) / (hi - lo || 1)) * usableH;
      const pts = visible
        .map((p, i) => ({ x: (i / Math.max(visible.length - 1, 1)) * chartW, y: yOf(p) }))
        .filter((p) => Number.isFinite(p.x) && Number.isFinite(p.y));
      if (pts.length >= 2) {
        const line = pts.map((p, i) => `${i ? "L" : "M"}${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(" ");
        const area = `M${pts[0].x.toFixed(1)},${chartBottom} ${pts.map((p) => `L${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(" ")} L${pts[pts.length - 1].x.toFixed(1)},${chartBottom} Z`;
        if (line.includes("NaN") || area.includes("NaN") || !Number.isFinite(chartBottom)) {
          body = null;
        } else {
        const end = pts[pts.length - 1];
        body = (
          <Svg width={w} height={h}>
            <Defs>
              <SvgGradient id="pcArea" x1="0" y1="0" x2="0" y2="1">
                <Stop offset="0" stopColor="#3b82f6" stopOpacity={dark ? 0.35 : 0.3} />
                <Stop offset="0.55" stopColor="#3b82f6" stopOpacity={0.12} />
                <Stop offset="1" stopColor="#3b82f6" stopOpacity={0} />
              </SvgGradient>
            </Defs>
            {Array.from({ length: 6 }, (_, i) => {
              const p = hi - (i / 5) * (hi - lo);
              const y = yOf(p);
              if (!Number.isFinite(y)) return null;
              return (
                <G key={i}>
                  <Line x1={4} x2={chartW} y1={y} y2={y} stroke={gridColor} strokeDasharray="2,4" />
                  <SvgText x={chartW + 6} y={y + 3} fill={labelColor} fontSize={10}>{fmt(p)}</SvgText>
                </G>
              );
            })}
            <Path d={area} fill="url(#pcArea)" />
            <Path d={line} stroke={dark ? "rgba(59,130,246,0.35)" : "rgba(37,99,235,0.22)"} strokeWidth={dark ? 6 : 7} fill="none" strokeLinejoin="round" />
            <Path d={line} stroke={dark ? "#3b82f6" : "#1D4ED8"} strokeWidth={dark ? 2 : 2.6} fill="none" strokeLinejoin="round" strokeLinecap="round" />
            <Circle cx={end.x} cy={end.y} r={dark ? 4.5 : 5} fill={dark ? "#2563eb" : "#1D4ED8"} stroke={dark ? undefined : "#FFFFFF"} strokeWidth={dark ? 0 : 1.5} />
          </Svg>
        );
        }
      }
    }
  }

  return (
    <View style={{ position: "absolute", left: 0, right: 0, top: 0, bottom: 0, borderRadius: 24, overflow: "hidden" }} onLayout={(e) => setSize({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height })}>
      <LinearGradient
        colors={dark ? ["rgba(9,9,11,0.8)", "rgba(24,24,27,0.4)", "rgba(0,0,0,0.5)"] : ["rgba(255,255,255,0.8)", "rgba(248,250,252,0.6)", "rgba(240,249,255,0.5)"]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={{ position: "absolute", left: 0, right: 0, top: 0, bottom: 0 }}
      />
      {chartType === "candle" && (
        <LinearGradient colors={dark ? ["rgba(24,24,27,0.35)", "rgba(9,9,11,0.15)"] : ["rgba(255,255,255,0.55)", "rgba(226,232,240,0.25)"]} style={{ position: "absolute", left: 0, right: 0, top: 0, bottom: 0 }} />
      )}
      <View pointerEvents="none" style={{ position: "absolute", left: 0, top: 0, right: 0, bottom: 0 }}>
        {body}
      </View>
    </View>
  );
}
