import { useEffect, useState } from "react";
import { Text, View } from "react-native";
import Svg, { Line, Rect, Text as SvgText } from "react-native-svg";
import { getCandles, fxSymbol, type Timeframe } from "@/engine/fx";

/** SVG candlestick chart fed by the fair FX simulator (refreshes every second). */
export function CandleChart({ symbol, tf, height = 320, count = 60, up = "#2F8FEF", down = "#E63946", grid = "rgba(255,255,255,0.06)", label = "rgba(255,255,255,0.45)", lines }: { symbol: string; tf: Timeframe; height?: number; count?: number; up?: string; down?: string; grid?: string; label?: string; lines?: { price: number; color: string }[] }) {
  const [w, setW] = useState(0);
  const [, force] = useState(0);
  useEffect(() => {
    const t = setInterval(() => force((n) => n + 1), 1000);
    return () => clearInterval(t);
  }, []);
  const s = fxSymbol(symbol);
  const data = getCandles(symbol, tf).slice(-count);
  const axisW = 62;
  const plotW = Math.max(0, w - axisW);
  const extra = (lines ?? []).map((l) => l.price);
  const hi = Math.max(...data.map((d) => d.h), ...extra);
  const lo = Math.min(...data.map((d) => d.l), ...extra);
  const span = hi - lo || 1;
  const y = (v: number) => 8 + (1 - (v - lo) / span) * (height - 16);
  const cw = plotW / data.length;
  const last = data[data.length - 1];
  return (
    <View style={{ height }} onLayout={(e) => setW(e.nativeEvent.layout.width)}>
      {w > 0 && data.length > 0 && (
        <Svg width={w} height={height}>
          {[0, 0.25, 0.5, 0.75, 1].map((f) => {
            const v = lo + span * (1 - f);
            return (
              <Line key={f} x1={0} x2={plotW} y1={y(v)} y2={y(v)} stroke={grid} strokeWidth={1} />
            );
          })}
          {[0, 0.25, 0.5, 0.75, 1].map((f) => {
            const v = lo + span * (1 - f);
            return (
              <SvgText key={`t${f}`} x={plotW + 4} y={y(v) + 4} fill={label} fontSize={10}>
                {v.toFixed(s.digits)}
              </SvgText>
            );
          })}
          {data.map((d, i) => {
            const col = d.c >= d.o ? up : down;
            const x = i * cw + cw / 2;
            return (
              <Line key={`w${d.t}`} x1={x} x2={x} y1={y(d.h)} y2={y(d.l)} stroke={col} strokeWidth={1} />
            );
          })}
          {data.map((d, i) => {
            const col = d.c >= d.o ? up : down;
            const top = y(Math.max(d.o, d.c));
            const bh = Math.max(1, Math.abs(y(d.o) - y(d.c)));
            return <Rect key={`b${d.t}`} x={i * cw + cw * 0.15} y={top} width={Math.max(1, cw * 0.7)} height={bh} fill={col} />;
          })}
          {(lines ?? []).map((l, i) => (
            <Line key={`l${i}`} x1={0} x2={plotW} y1={y(l.price)} y2={y(l.price)} stroke={l.color} strokeDasharray="4 4" strokeWidth={1} />
          ))}
          {last && <Line x1={0} x2={plotW} y1={y(last.c)} y2={y(last.c)} stroke={label} strokeDasharray="2 3" strokeWidth={1} />}
          {last && (
            <Rect x={plotW} y={y(last.c) - 9} width={axisW} height={18} fill={last.c >= last.o ? up : down} />
          )}
          {last && (
            <SvgText x={plotW + 4} y={y(last.c) + 4} fill="#fff" fontSize={10} fontWeight="bold">
              {last.c.toFixed(s.digits)}
            </SvgText>
          )}
        </Svg>
      )}
      {data.length === 0 && <Text style={{ color: label }}>Loading…</Text>}
    </View>
  );
}
