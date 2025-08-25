// app/ai/page.tsx
"use client";

import { useEffect, useMemo, useState } from "react";
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer,
} from "recharts";

type Row = { t: number; curve1: number; curve2: number; curve3: number };

const toNum = (v: unknown) => Number(v ?? 0);
const fmt2 = (n: number) => n.toLocaleString(undefined, { maximumFractionDigits: 2 });

function stats(series: number[]) {
  if (!series.length) return { final: 0, totalRet: 0, mdd: 0, sharpe: 0 };

  const equity = series;
  const final = equity[equity.length - 1];
  const start = equity[0] || 1;
  const totalRet = (final - start) / Math.abs(start);

  // returns from equity (simple)
  const rets: number[] = [];
  for (let i = 1; i < equity.length; i++) rets.push(equity[i] - equity[i - 1]);

  const avg = rets.reduce((a, b) => a + b, 0) / Math.max(1, rets.length);
  const sd = Math.sqrt(
    rets.reduce((s, r) => s + Math.pow(r - avg, 2), 0) / Math.max(1, rets.length)
  );
  const sharpe = sd > 0 ? (avg / sd) * Math.sqrt(252) : 0;

  // max drawdown
  let peak = equity[0];
  let mdd = 0;
  for (const v of equity) {
    if (v > peak) peak = v;
    const dd = peak !== 0 ? (v - peak) / Math.abs(peak) : 0;
    if (dd < mdd) mdd = dd;
  }
  return { final, totalRet, mdd, sharpe };
}

export default function AIReports() {
  const [rows, setRows] = useState<Row[]>([]);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      try {
        const res = await fetch("/api/ai/reports", { cache: "no-store" });
        const data = await res.json();
        if (!data?.ok) throw new Error(data?.error || "Bad response");

        const normalized: Row[] = (data.rows || []).map((r: any) => ({
          t: toNum(r.t),
          curve1: toNum(r.curve1),
          curve2: toNum(r.curve2),
          curve3: toNum(r.curve3),
        }));
        setRows(normalized);
      } catch (e: any) {
        setErr(e?.message || "Failed to load reports");
      }
    })();
  }, []);

  const series1 = useMemo(() => rows.map(r => r.curve1), [rows]);
  const series2 = useMemo(() => rows.map(r => r.curve2), [rows]);
  const series3 = useMemo(() => rows.map(r => r.curve3), [rows]);

  const s1 = useMemo(() => stats(series1), [series1]);
  const s2 = useMemo(() => stats(series2), [series2]);
  const s3 = useMemo(() => stats(series3), [series3]);

  return (
    <div className="p-6 space-y-6">
      <h1 className="text-2xl font-semibold">AI Reports</h1>

      {err && (
        <div className="rounded-md border border-red-500 bg-red-50 p-3 text-red-700">
          Error loading AI reports: {err}
        </div>
      )}

      {!err && rows.length > 0 && (
        <>
          {/* Equity Chart */}
          <div className="h-[380px] w-full rounded-lg border p-3">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={rows}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="t" />
                <YAxis />
                <Tooltip />
                <Legend />
                <Line type="monotone" dataKey="curve1" name="Curve 1" dot={false} />
                <Line type="monotone" dataKey="curve2" name="Curve 2" dot={false} />
                <Line type="monotone" dataKey="curve3" name="Curve 3" dot={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>

          {/* Quick Metrics */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {[{title:"Curve 1", m:s1},{title:"Curve 2", m:s2},{title:"Curve 3", m:s3}].map((b, i)=>(
              <div key={i} className="rounded-lg border p-4">
                <h3 className="font-medium mb-2">{b.title}</h3>
                <div className="text-sm space-y-1">
                  <div>Final equity: {fmt2(b.m.final)}</div>
                  <div>Total return: {(b.m.totalRet*100).toFixed(2)}%</div>
                  <div>Max drawdown: {(b.m.mdd*100).toFixed(2)}%</div>
                  <div>Sharpe-ish: {fmt2(b.m.sharpe)}</div>
                </div>
              </div>
            ))}
          </div>

          {/* Raw table (kept) */}
          <div className="overflow-x-auto">
            <table className="min-w-[700px] border-collapse">
              <thead>
                <tr className="bg-gray-100">
                  <th className="border p-2 text-left">t</th>
                  <th className="border p-2 text-left">curve1</th>
                  <th className="border p-2 text-left">curve2</th>
                  <th className="border p-2 text-left">curve3</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row, i) => (
                  <tr key={i}>
                    <td className="border p-2">{row.t}</td>
                    <td className="border p-2">{fmt2(row.curve1)}</td>
                    <td className="border p-2">{fmt2(row.curve2)}</td>
                    <td className="border p-2">{fmt2(row.curve3)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}

      {!err && rows.length === 0 && (
        <div className="text-gray-500">No rows…</div>
      )}
    </div>
  );
}
