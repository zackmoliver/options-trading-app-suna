/* src/components/BacktestResults.tsx */
"use client";
import React, { useMemo, useState } from "react";

type Trade = {
  open_date: string;
  close_date: string;
  symbol: string;
  strategy: string;
  entry: number;
  max_profit: number;
  max_risk: number;
  breakeven: number;
  pop: number;
  width: number;
  pnl?: number;
};

export default function BacktestResults() {
  const [trades, setTrades] = useState<Trade[]>([]);

  const handleFile = async (file: File) => {
    const text = await file.text();
    const rows = parseCsv(text);
    const t = rows.map(r => ({
      open_date: r.open_date, close_date: r.close_date, symbol: r.symbol,
      strategy: r.strategy, entry: +r.entry, max_profit: +r.max_profit,
      max_risk: +r.max_risk, breakeven: +r.breakeven, pop: +r.pop, width: +r.width,
      pnl: r.pnl ? +r.pnl : undefined
    } as Trade));
    setTrades(t);
  };

  const equity = useMemo(() => {
    const byDate: Record<string, number> = {};
    for (const t of trades) {
      const d = t.close_date;
      byDate[d] = (byDate[d] ?? 0) + (t.pnl ?? 0);
    }
    const dates = Object.keys(byDate).sort();
    let cum = 0;
    return dates.map(d => { cum += byDate[d]; return { date: d, value: cum }; });
  }, [trades]);

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3">
        <input type="file" accept=".csv" onChange={e=> e.target.files && handleFile(e.target.files[0])}
          className="text-sm" />
        <span className="text-xs text-[#8892b0]">Upload your <code>trades.csv</code> from the backtest.</span>
      </div>

      {equity.length > 0 && (
        <div className="bg-[#1a1f2e] border border-[#334155] rounded p-3">
          <div className="text-sm font-semibold mb-2">Equity Curve</div>
          <EquityChart data={equity} />
        </div>
      )}

      <div className="bg-[#1a1f2e] border border-[#334155] rounded p-3 overflow-auto">
        <table className="w-full text-sm">
          <thead className="text-xs uppercase text-[#8892b0]">
            <tr>
              {["Open","Close","Symbol","Strategy","Entry","Max Profit","Max Risk","POP","Breakeven","Width","PNL"].map(h=> <th key={h} className="px-2 py-2 text-left">{h}</th>)}
            </tr>
          </thead>
          <tbody>
            {trades.map((t,i)=>(
              <tr key={i} className="border-t border-[#334155]">
                <td className="px-2 py-1">{t.open_date}</td>
                <td className="px-2 py-1">{t.close_date}</td>
                <td className="px-2 py-1">{t.symbol}</td>
                <td className="px-2 py-1">{t.strategy}</td>
                <td className="px-2 py-1">{fmt(t.entry)}</td>
                <td className="px-2 py-1">{fmt(t.max_profit)}</td>
                <td className="px-2 py-1">{fmt(t.max_risk)}</td>
                <td className="px-2 py-1">{Math.round(t.pop*100)}%</td>
                <td className="px-2 py-1">{fmt(t.breakeven)}</td>
                <td className="px-2 py-1">{fmt(t.width)}</td>
                <td className="px-2 py-1">{fmt(t.pnl ?? 0)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function fmt(n: number) { return "$" + n.toFixed(2); }

function parseCsv(text: string): Record<string,string>[] {
  const lines = text.replace(/\r/g,"").split("\n").filter(Boolean);
  const header = lines.shift()!.split(",");
  return lines.map(line => {
    const cols = line.split(",");
    const obj: Record<string,string> = {};
    header.forEach((h,i)=> obj[h.trim()] = (cols[i] ?? "").trim());
    return obj;
  });
}

function EquityChart({ data }: { data: {date: string, value: number}[] }) {
  const W = 640, H = 240, L = 40, B = 24;
  const minX = 0, maxX = data.length-1;
  const minY = Math.min(...data.map(d=>d.value), 0), maxY = Math.max(...data.map(d=>d.value), 1);
  const scaleX = (i:number)=> L + (i-minX)/(maxX-minX || 1) * (W-L-10);
  const scaleY = (v:number)=> (H-B) - (v-minY)/(maxY-minY || 1) * (H-B-10);
  const path = data.map((d,i)=> (i===0?"M":"L")+scaleX(i)+" "+scaleY(d.value)).join(" ");

  return (
    <svg width="100%" viewBox={`0 0 ${W} ${H}`} className="bg-[#252b3d] rounded">
      <line x1={L} y1={H-B} x2={W} y2={H-B} stroke="#334155"/>
      <line x1={L} y1={0} x2={L} y2={H-B} stroke="#334155"/>
      <path d={path} fill="none" stroke="#00d4aa" strokeWidth="2" />
    </svg>
  );
}
