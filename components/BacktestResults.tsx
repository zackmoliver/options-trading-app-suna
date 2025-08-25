/* components/BacktestResults.tsx */
"use client";
import React, { useMemo, useState, useRef } from "react";

/** Canonical trade shape used by the table */
type Trade = {
  open: string;
  close: string;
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
  const [error, setError] = useState<string | null>(null);
  const [headers, setHeaders] = useState<string[] | null>(null);

  async function handleFile(file: File) {
    try {
      setError(null);
      const text = await file.text();
      const { header, rows } = robustParseCsv(text);
      setHeaders(header);
      if (!rows.length) {
        setTrades([]);
        setError("No rows detected. Check CSV formatting.");
        return;
      }
      const mapped = rows.map((r) => normalizeRow(r, header));
      setTrades(mapped);
    } catch (e: any) {
      setError(`Failed to read CSV: ${e?.message || e}`);
    }
  }

  /** Build a very simple equity curve from PnL by close date */
  const equity = useMemo(() => {
    const byDate: Record<string, number> = {};
    for (const t of trades) {
      const d = t.close || t.open;
      byDate[d] = (byDate[d] ?? 0) + (t.pnl ?? 0);
    }
    const dates = Object.keys(byDate).sort();
    let cum = 0;
    return dates.map((d) => {
      cum += byDate[d];
      return { date: d, value: cum };
    });
  }, [trades]);

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3">
        <input
          type="file"
          accept=".csv"
          onChange={(e) => e.target.files && handleFile(e.target.files[0])}
        />
        <span className="text-xs text-[#e1e5e9]">
          Upload your <code>trades.csv</code> from the backtest.
        </span>
      </div>

      {headers && (
        <div className="text-xs text-[#8892b0]">
          Detected columns: <code className="text-[#e1e5e9]">{headers.join(", ")}</code>
        </div>
      )}
      {error && <div className="text-sm text-[#ef4444]">{error}</div>}

      {equity.length > 0 && (
        <div className="bg-[#0a0e1a] border border-[#334155] rounded p-3">
          <div className="text-sm font-semibold text-[#e1e5e9] mb-2">Equity Curve</div>
          <EquityChart data={equity} />
        </div>
      )}

      <div className="bg-[#0a0e1a] border border-[#334155] rounded p-3 overflow-auto">
        <table className="w-full text-sm">
          <thead className="text-xs uppercase bg-[#1a1f2e] text-[#e1e5e9]">
            <tr>
              {[
                "Open",
                "Close",
                "Symbol",
                "Strategy",
                "Entry",
                "Max Profit",
                "Max Risk",
                "POP",
                "Breakeven",
                "Width",
                "PNL",
              ].map((h) => (
                <th key={h} className="px-2 py-2 text-left">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody className="text-[#e1e5e9]">
            {trades.map((t, i) => (
              <tr key={i} className="border-t border-[#334155] hover:bg-[#1a1f2e]/70 transition">
                <td className="px-2 py-1">{t.open}</td>
                <td className="px-2 py-1">{t.close}</td>
                <td className="px-2 py-1">{t.symbol}</td>
                <td className="px-2 py-1">{t.strategy}</td>
                <td className="px-2 py-1">{money(t.entry)}</td>
                <td className="px-2 py-1 text-[#10b981]">{money(t.max_profit)}</td>
                <td className="px-2 py-1 text-[#ef4444]">{money(t.max_risk)}</td>
                <td className="px-2 py-1">{pct(t.pop)}</td>
                <td className="px-2 py-1">{money(t.breakeven)}</td>
                <td className="px-2 py-1">{numFmt(t.width)}</td>
                <td className="px-2 py-1">{money(t.pnl ?? 0)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

/* ----------------------- helpers ----------------------- */

function money(n: number) {
  return "$" + (isFinite(n) ? n.toFixed(2) : "0.00");
}
function pct(n: number) {
  return isFinite(n) ? Math.round(n * 100) + "%" : "0%";
}
function num(v: string | undefined) {
  if (!v) return 0;
  const x = parseFloat(v.replace(/[$,%]/g, ""));
  return isFinite(x) ? x : 0;
}
function numFmt(n: number) {
  return isFinite(n) ? n.toFixed(2) : "0.00";
}

/** Allow common header variants (case/spacing-insensitive) */
const HEADER_ALIASES: Record<string, string> = {
  open_date: "open", open: "open", entry_date: "open", opened: "open",
  close_date: "close", close: "close", exit_date: "close", closed: "close",
  symbol: "symbol", ticker: "symbol", underlying: "symbol",
  strategy: "strategy", strategy_name: "strategy", position_type: "strategy",
  entry: "entry", entry_price: "entry", fill_price: "entry", premium: "entry",
  max_profit: "max_profit", maxprofit: "max_profit", max_pnl: "max_profit",
  max_risk: "max_risk", maxrisk: "max_risk", risk: "max_risk",
  breakeven: "breakeven", break_even: "breakeven", be: "breakeven",
  pop: "pop", probability_of_profit: "pop", prob_profit: "pop",
  width: "width", spread_width: "width",
  pnl: "pnl", profit: "pnl", profit_loss: "pnl", p_l: "pnl",
};

function normalizeRow(row: Record<string, string>, header: string[]): any {
  const hmap: Record<string, string> = {};
  for (const raw of header) {
    const key = normalizeKey(raw);
    const canonical = HEADER_ALIASES[key] || key;
    hmap[canonical] = raw;
  }
  return {
    open: row[hmap.open] || "",
    close: row[hmap.close] || "",
    symbol: row[hmap.symbol] || "",
    strategy: row[hmap.strategy] || "",
    entry: num(row[hmap.entry]),
    max_profit: num(row[hmap.max_profit]),
    max_risk: num(row[hmap.max_risk]),
    breakeven: num(row[hmap.breakeven]),
    pop: num(row[hmap.pop]),
    width: num(row[hmap.width]),
    pnl: row[hmap.pnl] ? num(row[hmap.pnl]) : undefined,
  } as Trade;
}

function normalizeKey(s: string) {
  return s.toLowerCase().trim().replace(/\s+/g, "_");
}

/** Robust CSV parsing (works with commas/semicolons/tabs, quotes, CRLF/LF) */
function robustParseCsv(text: string): { header: string[]; rows: Record<string, string>[] } {
  const lines = text.split(/\r\n|\n/).filter((l) => l.length > 0);
  if (lines.length === 0) return { header: [], rows: [] };
  const delims = [",", ";", "\t"];
  const counts = delims.map((d) => (lines[0].match(new RegExp("\\" + d, "g")) || []).length);
  const delim = delims[counts.indexOf(Math.max(...counts))] || ",";

  const header = splitCsvLine(lines[0], delim);
  const rows: Record<string, string>[] = [];
  for (let i = 1; i < lines.length; i++) {
    const cols = splitCsvLine(lines[i], delim);
    const obj: Record<string, string> = {};
    header.forEach((h, idx) => (obj[h] = (cols[idx] ?? "").trim()));
    for (let j = header.length; j < cols.length; j++) obj[`__extra_${j - header.length}`] = (cols[j] ?? "").trim();
    rows.push(obj);
  }
  return { header, rows };
}

function splitCsvLine(line: string, delim: string): string[] {
  const out: string[] = [];
  let cur = "", inQ = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQ && line[i + 1] === '"') { cur += '"'; i++; } else { inQ = !inQ; }
      continue;
    }
    if (ch === delim && !inQ) { out.push(cur); cur = ""; continue; }
    cur += ch;
  }
  out.push(cur);
  return out;
}

/* --------- High-contrast, informative inline SVG chart with tooltip --------- */
function EquityChart({ data }: { data: { date: string; value: number }[] }) {
  const W = 760, H = 280, L = 56, B = 36, T = 16, R = 16;
  // scales
  const minX = 0, maxX = Math.max(0, data.length - 1);
  const minY = Math.min(0, ...data.map((d) => d.value));
  const maxY = Math.max(1, ...data.map((d) => d.value));
  const scaleX = (i: number) => L + ((i - minX) / (maxX - minX || 1)) * (W - L - R);
  const scaleY = (v: number) => H - B - ((v - minY) / (maxY - minY || 1)) * (H - B - T);

  const path = data.map((d, i) => (i === 0 ? "M" : "L") + scaleX(i) + " " + scaleY(d.value)).join(" ");

  // ticks
  const yTicks = 5;
  const yVals = Array.from({ length: yTicks + 1 }, (_, k) => minY + (k * (maxY - minY)) / yTicks);
  const xCount = Math.min(6, data.length);
  const xIdxs =
    xCount <= 1 ? [0] : Array.from({ length: xCount }, (_, k) => Math.round((k * (data.length - 1)) / (xCount - 1)));

  // tooltip state (SVG)
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);
  const svgRef = useRef<SVGSVGElement | null>(null);

  const handleMove = (e: React.MouseEvent<SVGSVGElement>) => {
    if (!svgRef.current) return;
    const rect = svgRef.current.getBoundingClientRect();
    const x = e.clientX - rect.left;
    // invert scaleX approximately
    const t = (x - L) / (W - L - R);
    const idx = Math.max(0, Math.min(data.length - 1, Math.round(t * (data.length - 1))));
    setHoverIdx(idx);
  };

  const handleLeave = () => setHoverIdx(null);

  const accent = "#00d4aa";
  const axis = "#e1e5e9";
  const grid = "#334155";
  const label = "#e1e5e9";

  return (
    <svg
      ref={svgRef}
      width="100%"
      viewBox={`0 0 ${W} ${H}`}
      className="bg-[#1a1f2e] rounded"
      onMouseMove={handleMove}
      onMouseLeave={handleLeave}
    >
      {/* grid */}
      {yVals.map((yv, i) => (
        <line key={i} x1={L} x2={W - R} y1={scaleY(yv)} y2={scaleY(yv)} stroke={grid} strokeWidth="1" />
      ))}
      {/* axes */}
      <line x1={L} x2={W - R} y1={H - B} y2={H - B} stroke={axis} strokeWidth="1.25" />
      <line x1={L} x2={L} y1={T} y2={H - B} stroke={axis} strokeWidth="1.25" />

      {/* y tick labels */}
      {yVals.map((yv, i) => (
        <text key={i} x={L - 10} y={scaleY(yv) + 4} textAnchor="end" fontSize="11" fill={label}>
          {money(yv)}
        </text>
      ))}
      {/* x tick labels */}
      {xIdxs.map((ix, i) => (
        <text key={i} x={scaleX(ix)} y={H - B + 16} textAnchor="middle" fontSize="11" fill={label}>
          {shortDate(data[ix].date)}
        </text>
      ))}

      {/* line path */}
      <path d={path} fill="none" stroke={accent} strokeWidth="3" />

      {/* markers */}
      {data.map((d, i) => (
        <circle key={i} cx={scaleX(i)} cy={scaleY(d.value)} r={i === hoverIdx ? 4.5 : 3} fill={accent} />
      ))}

      {/* hover crosshair + tooltip */}
      {hoverIdx !== null && (
        <>
          <line
            x1={scaleX(hoverIdx)}
            x2={scaleX(hoverIdx)}
            y1={T}
            y2={H - B}
            stroke={accent}
            strokeDasharray="4 4"
            opacity="0.6"
          />
          {/* tooltip box */}
          <g transform={`translate(${Math.min(scaleX(hoverIdx) + 8, W - 170)}, ${Math.max(scaleY(data[hoverIdx].value) - 28, T + 4)})`}>
            <rect width="160" height="40" rx="6" fill="#0a0e1a" stroke={grid} />
            <text x="8" y="16" fill={label} fontSize="11">{shortDate(data[hoverIdx].date)}</text>
            <text x="8" y="30" fill={accent} fontSize="12" fontWeight={600}>{money(data[hoverIdx].value)}</text>
          </g>
        </>
      )}
    </svg>
  );
}

/* ---------------- utility formatting ---------------- */
function shortDate(iso: string) {
  // Accepts YYYY-MM-DD, shows M/D or M/D/YY
  const [y, m, d] = iso.split("-").map((x) => parseInt(x, 10));
  if (!y || !m || !d) return iso;
  return `${m}/${d}/${String(y).slice(2)}`;
}
