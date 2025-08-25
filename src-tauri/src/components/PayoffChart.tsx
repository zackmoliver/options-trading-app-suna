/* src/components/PayoffChart.tsx */
"use client";
import React, { useMemo } from "react";
import type { StrategySuggestion } from "@/types/strategy";

type Props = { suggestion: StrategySuggestion; priceNow: number };

export default function PayoffChart({ suggestion, priceNow }: Props) {
  const pts = useMemo(() => payoffPoints(suggestion, priceNow), [suggestion, priceNow]);

  const minX = Math.min(...pts.map(p=>p.x)), maxX = Math.max(...pts.map(p=>p.x));
  const minY = Math.min(...pts.map(p=>p.y)), maxY = Math.max(...pts.map(p=>p.y));
  const padX = (maxX-minX)*0.05 || 1, padY = (maxY-minY)*0.2 || 1;

  const W = 640, H = 320, L = 40, B = 24;
  const scaleX = (x:number)=> L + (x - (minX-padX)) / ((maxX+padX)-(minX-padX)) * (W-L-10);
  const scaleY = (y:number)=> (H-B) - (y - (minY-padY)) / ((maxY+padY)-(minY-padY)) * (H-B-10);

  const path = pts.map((p,i)=> (i===0?"M":"L") + scaleX(p.x) + " " + scaleY(p.y)).join(" ");

  return (
    <svg width="100%" viewBox={`0 0 ${W} ${H}`} className="bg-[#252b3d] rounded">
      <line x1={L} y1={H-B} x2={W} y2={H-B} stroke="#334155" />
      <line x1={L} y1={0} x2={L} y2={H-B} stroke="#334155" />
      <text x={L} y={12} fill="#8892b0" fontSize="10">P/L</text>
      <text x={W-40} y={H-6} fill="#8892b0" fontSize="10">Price</text>
      <path d={path} fill="none" stroke="#00d4aa" strokeWidth="2" />
      <circle cx={scaleX(priceNow)} cy={scaleY(0)} r="3" fill="#3b82f6" />
      <text x={scaleX(priceNow)+6} y={scaleY(0)-6} fill="#e1e5e9" fontSize="10">Now</text>
    </svg>
  );
}

function payoffPoints(s: StrategySuggestion, priceNow: number) {
  const long = s.legs.find(l=>l.side==="long");
  const short= s.legs.find(l=>l.side==="short");
  if (!long || !short) {
    const xs = Array.from({length:41}).map((_,i)=> priceNow*(0.8 + i*0.01));
    return xs.map(x=>({x, y: 0}));
  }
  const right = long.right;
  const kL = long.strike, kS = short.strike;
  const width = Math.abs(kS - kL);
  const entry = estimateEntry(s, right, kL, kS);

  const xs = Array.from({length:41}).map((_,i)=> priceNow*(0.8 + i*0.01));
  return xs.map(x=>({x, y: expiryPayoff(x, right, kL, kS) - (s.type.includes("credit")? -entry : entry)}));

  function expiryPayoff(S: number, right: "call"|"put", kL: number, kS: number) {
    if (right === "call") {
      return Math.max(0, S-kL) - Math.max(0, S-kS);
    } else {
      return Math.max(0, kL-S) - Math.max(0, kS-S);
    }
  }
  function estimateEntry(s: StrategySuggestion, right: "call"|"put", kL: number, kS: number) {
    if (right==="call") return s.estDebit ?? Math.max(0.05, width*0.3);
    return s.estCredit ?? Math.max(0.05, width*0.3);
  }
}
