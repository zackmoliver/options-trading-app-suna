/* src/components/OptionsChainPanel.tsx */
"use client";
import React, { useMemo, useState } from "react";
import type { OptionQuote } from "@/types/optionChain";
import { buildVerticalByDelta } from "@/lib/strikeSelector";
import { verticalMetrics } from "@/lib/optionsMath";

type Props = {
  chain: OptionQuote[];
  underlyingPrice: number;
  riskFree?: number;
  defaultExpiry?: string;
};

export default function OptionsChainPanel({ chain, underlyingPrice, riskFree = 0.03, defaultExpiry }: Props) {
  const expiries = useMemo(() => Array.from(new Set(chain.map(c => c.expiry))).sort(), [chain]);
  const [expiry, setExpiry] = useState<string>(defaultExpiry ?? (expiries[0] || ""));
  const [right, setRight] = useState<"call"|"put">("call");
  const [longDelta, setLongDelta] = useState(0.35);
  const [shortDelta, setShortDelta] = useState(0.15);
  const rows = chain.filter(c => c.expiry === expiry && c.right === right).sort((a,b)=>a.strike-b.strike);

  const build = () => {
    const pick = buildVerticalByDelta({ chain, right, longDelta, shortDelta, expiry, minOi: 0, minVol: 0 });
    if (!pick) return null;
    const dte = Math.max(1, Math.round((new Date(expiry).getTime() - new Date().getTime()) / 86400000));
    const iv = medianIv(chain.filter(c => c.expiry===expiry && c.right === right)) || 0.25;
    const mets = verticalMetrics({
      S: underlyingPrice, r: riskFree, sigma: iv, T: Math.max(1/365, dte/365),
      right, longK: pick.legs.find(l=>l.side==="long")!.strike,
      shortK: pick.legs.find(l=>l.side==="short")!.strike,
      entry: pick.entry, kind: right === "call" ? "debit" : "credit"
    });
    return { pick, dte, iv, mets };
  };

  const result = build();

  return (
    <div className="space-y-3">
      <div className="flex gap-2 items-end">
        <div className="flex flex-col">
          <label className="text-xs text-[#8892b0]">Expiry</label>
          <select value={expiry} onChange={e=>setExpiry(e.target.value)} className="bg-[#252b3d] border border-[#334155] rounded px-2 py-1">
            {expiries.map(e=> <option key={e} value={e}>{e}</option>)}
          </select>
        </div>
        <div className="flex flex-col">
          <label className="text-xs text-[#8892b0]">Right</label>
          <select value={right} onChange={e=>setRight(e.target.value as any)} className="bg-[#252b3d] border border-[#334155] rounded px-2 py-1">
            <option value="call">Call</option>
            <option value="put">Put</option>
          </select>
        </div>
        <div className="flex flex-col">
          <label className="text-xs text-[#8892b0]">Long Δ</label>
          <input type="number" step="0.05" min="0.05" max="0.95" value={longDelta} onChange={e=>setLongDelta(parseFloat(e.target.value))}
            className="w-20 bg-[#252b3d] border border-[#334155] rounded px-2 py-1"/>
        </div>
        <div className="flex flex-col">
          <label className="text-xs text-[#8892b0]">Short Δ</label>
          <input type="number" step="0.05" min="0.05" max="0.95" value={shortDelta} onChange={e=>setShortDelta(parseFloat(e.target.value))}
            className="w-20 bg-[#252b3d] border border-[#334155] rounded px-2 py-1"/>
        </div>
      </div>

      <div className="text-xs text-[#8892b0]">Underlying: <span className="text-[#e1e5e9]">${underlyingPrice.toFixed(2)}</span></div>

      <div className="max-h-64 overflow-auto rounded border border-[#334155]">
        <table className="w-full text-sm">
          <thead className="sticky top-0 bg-[#0a0e1a] text-[#8892b0] text-xs uppercase">
            <tr><th className="px-2 py-2 text-left">Strike</th><th className="px-2 py-2 text-left">Bid</th><th className="px-2 py-2 text-left">Ask</th><th className="px-2 py-2 text-left">Mid</th><th className="px-2 py-2 text-left">Δ</th><th className="px-2 py-2 text-left">IV</th><th className="px-2 py-2 text-left">OI</th><th className="px-2 py-2 text-left">Vol</th></tr>
          </thead>
          <tbody>
            {rows.map((r,i)=>(
              <tr key={i} className="border-t border-[#334155] hover:bg-[#0a0e1a]">
                <td className="px-2 py-1">{r.strike}</td>
                <td className="px-2 py-1">{fmt(r.bid)}</td>
                <td className="px-2 py-1">{fmt(r.ask)}</td>
                <td className="px-2 py-1">{fmt(r.mid)}</td>
                <td className="px-2 py-1">{r.delta?.toFixed(2)}</td>
                <td className="px-2 py-1">{r.iv ? (r.iv*100).toFixed(1)+"%" : "—"}</td>
                <td className="px-2 py-1">{r.oi ?? "—"}</td>
                <td className="px-2 py-1">{r.volume ?? "—"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {result && (
        <div className="bg-[#1a1f2e] border border-[#334155] rounded p-3">
          <div className="text-sm font-semibold mb-2">Suggested Spread</div>
          <div className="text-sm">
            <div>Legs: {result.pick.legs.map(l=>`${l.side} ${right} ${l.strike}`).join(", ")}</div>
            <div>Entry {right==="call"?"debit":"credit"}: ${result.pick.entry.toFixed(2)}</div>
            <div>POP: {Math.round(result.mets.pop*100)}% · Max Profit: ${result.mets.maxProfit.toFixed(2)} · Max Risk: ${result.mets.maxRisk.toFixed(2)}</div>
            <div>Breakeven: ${result.mets.breakeven.toFixed(2)} · Width: ${result.mets.width.toFixed(2)}</div>
          </div>
        </div>
      )}
    </div>
  );
}

function fmt(x?: number) { return x==null ? "—" : x.toFixed(2); }
function medianIv(rows: OptionQuote[]) {
  const xs = rows.map(r => r.iv).filter((x): x is number => typeof x === "number");
  if (!xs.length) return null;
  const s = [...xs].sort((a,b)=>a-b);
  return s[Math.floor(s.length/2)];
}
