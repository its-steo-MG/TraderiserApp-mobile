import { useState } from "react";
import { Text, View } from "react-native";
import Svg, { Line, Polyline, Rect, Text as SvgText } from "react-native-svg";
import { c } from "@/theme";

const colors = { up: c.emerald, down: c.rose, muted: c.faint, primary: c.blue500, warn: c.amber, text: c.text };

export function LineChart({
  data,
  height = 180,
  color,
  marker,
}: {
  data: number[];
  height?: number;
  color?: string;
  marker?: number;
}) {
  const [w, setW] = useState(0);
  const clean = (data || []).filter((n) => Number.isFinite(n));
  const pad = 6;
  const min = clean.length ? Math.min(...clean, Number.isFinite(marker) ? marker! : Infinity) : 0;
  const max = clean.length ? Math.max(...clean, Number.isFinite(marker) ? marker! : -Infinity) : 1;
  const span = max - min || 1;
  const x = (i: number) => pad + (i / Math.max(1, clean.length - 1)) * (w - pad * 2);
  const y = (v: number) => {
    const yy = pad + (1 - (v - min) / span) * (height - pad * 2);
    return Number.isFinite(yy) ? yy : height / 2;
  };
  const up = clean.length > 1 && clean[clean.length - 1] >= clean[0];
  const stroke = color ?? (up ? colors.up : colors.down);
  const pts = clean.map((v, i) => `${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(" ");
  return (
    <View style={{ height }} onLayout={(e) => setW(e.nativeEvent.layout.width)}>
      {w > 0 && clean.length > 1 && !pts.includes("NaN") && (
        <Svg width={w} height={height}>
          {marker !== undefined && Number.isFinite(y(marker)) && (
            <Line x1={0} x2={w} y1={y(marker)} y2={y(marker)} stroke={colors.muted} strokeDasharray="4 4" strokeWidth={1} />
          )}
          <Polyline points={pts} fill="none" stroke={stroke} strokeWidth={2} strokeLinejoin="round" />
        </Svg>
      )}
      {clean.length <= 1 && <Text style={{ color: colors.muted, textAlign: "center", marginTop: height / 2 - 10 }}>Waiting for ticks…</Text>}
    </View>
  );
}

/** Frequency of each last digit in recent ticks. Purely descriptive: past digits don't predict the next one. */
export function DigitBars({ digits, highlight }: { digits: number[]; highlight?: number }) {
  const [w, setW] = useState(0);
  const h = 110;
  const counts = Array.from({ length: 10 }, (_, d) => digits.filter((x) => x === d).length);
  const total = digits.length || 1;
  const maxPct = Math.max(...counts.map((c) => c / total), 0.15);
  const bw = w / 10;
  return (
    <View style={{ height: h }} onLayout={(e) => setW(e.nativeEvent.layout.width)}>
      {w > 0 && (
        <Svg width={w} height={h}>
          {counts.map((c, d) => {
            const pct = c / total;
            const bh = (pct / maxPct) * (h - 36);
            return (
              <Rect
                key={`r${d}`}
                x={d * bw + 4}
                y={h - 18 - bh}
                width={bw - 8}
                height={bh}
                rx={3}
                fill={d === highlight ? colors.warn : colors.primary}
              />
            );
          })}
          {counts.map((c, d) => (
            <SvgText key={`p${d}`} x={d * bw + bw / 2} y={h - 22 - ((c / total) / maxPct) * (h - 36)} fill={colors.muted} fontSize={9} textAnchor="middle">
              {Math.round((c / total) * 100)}%
            </SvgText>
          ))}
          {counts.map((_, d) => (
            <SvgText key={`l${d}`} x={d * bw + bw / 2} y={h - 4} fill={colors.text} fontSize={11} fontWeight="bold" textAnchor="middle">
              {d}
            </SvgText>
          ))}
        </Svg>
      )}
    </View>
  );
}
