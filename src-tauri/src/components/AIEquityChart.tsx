
'use client';

import React from "react";

type Series = { name: string; values: number[] };
type Props = {
  t: number[];
  series: Series[];
  height?: number;
};

export default function AIEquityChart({ t, series, height = 260 }: Props) {
  // Determine bounds
  const allY = series.flatMap(s => s.values);
  const minY = Math.min(0, ...allY);
  const maxY = Math.max(1, ...allY);
  const pad = (maxY - minY) * 0.08;
  const y0 = minY - pad;
  const y1 = maxY + pad;

  const W = 800;
  const H = height;
  const L = 48; const R = 16; const T = 12; const B = 28;
  const plotW = W - L - R;
  const plotH = H - T - B;

  const xScale = (i: number) => {
    if (t.length <= 1) return L;
    return L + (i / (t.length - 1)) * plotW;
  };
  const yScale = (v: number) => {
    return T + plotH - ((v - y0) / (y1 - y0)) * plotH;
  };

  const colors = ["#3b82f6", "#10b981", "#f59e0b", "#ef4444", "#8b5cf6"];

  const paths = series.map((s, si) => {
    const vals = s.values;
    if (!vals.length) return null;
    let d = `M ${xScale(0)} ${yScale(vals[0])}`;
    for (let i = 1; i < vals.length; i++) {
      d += ` L ${xScale(i)} ${yScale(vals[i])}`;
    }
    return <path key={s.name} d={d} fill="none" stroke={colors[si % colors.length]} strokeWidth={2} />;
  });

  // axes
  const yTicks = 4;
  const yTickVals = Array.from({ length: yTicks + 1 }, (_, i) => y0 + (i / yTicks) * (y1 - y0));

  return (
    <div className="w-full overflow-x-auto">
      <svg width={W} height={H} className="rounded-xl bg-neutral-900 text-white shadow">
        {/* frame */}
        <rect x={L} y={T} width={plotW} height={plotH} fill="#0b1220" stroke="#333" />
        {/* grid */}
        {yTickVals.map((v, i) => (
          <g key={i}>
            <line x1={L} y1={yScale(v)} x2={L + plotW} y2={yScale(v)} stroke="#1f2937" strokeDasharray="3,3" />
            <text x={4} y={yScale(v) + 4} fontSize="10" fill="#9ca3af">{v.toFixed(0)}</text>
          </g>
        ))}
        {/* paths */}
        {paths}
        {/* legend */}
        {series.map((s, i) => (
          <g key={s.name} transform={`translate(${L + 8 + i*140}, ${T + 12})`}>
            <rect width="10" height="10" fill={colors[i % colors.length]} rx="2" />
            <text x="16" y="10" fontSize="12" fill="#e5e7eb">{s.name}</text>
          </g>
        ))}
      </svg>
    </div>
  );
}
