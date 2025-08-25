/* src/app/analyzer/page.tsx */
"use client";
import React from "react";
import AppLayout from "@/components/AppLayout";
import OptionsChainPanel from "@/components/OptionsChainPanel";
import type { OptionQuote } from "@/types/optionChain";

export default function AnalyzerPage() {
  // Demo data; replace with your live chain
  const chain: OptionQuote[] = [
    { symbol:"AAPL", expiry:"2024-10-18", right:"call", strike:180, bid:5.1, ask:5.5, mid:5.3, delta:0.40, iv:0.28, oi:500, volume:120 },
    { symbol:"AAPL", expiry:"2024-10-18", right:"call", strike:185, bid:3.3, ask:3.6, mid:3.45, delta:0.32, iv:0.28, oi:420, volume:90 },
    { symbol:"AAPL", expiry:"2024-10-18", right:"call", strike:195, bid:1.7, ask:1.9, mid:1.8,  delta:0.18, iv:0.28, oi:390, volume:80 },
    { symbol:"AAPL", expiry:"2024-10-18", right:"put",  strike:170, bid:3.0, ask:3.3, mid:3.15, delta:-0.25, iv:0.29, oi:610, volume:140 },
    { symbol:"AAPL", expiry:"2024-10-18", right:"put",  strike:165, bid:2.1, ask:2.3, mid:2.2,  delta:-0.18, iv:0.29, oi:480, volume:110 },
  ];

  return (
    <AppLayout>
      <div className="grid grid-cols-[300px_1fr_350px] max-xl:grid-cols-1 gap-4">
        <aside className="bg-[#1a1f2e] border border-[#334155] rounded-xl p-4">Watchlist & Indicators</aside>
        <section className="bg-[#1a1f2e] border border-[#334155] rounded-xl p-4 h-[480px]">Chart Workspace</section>
        <aside className="bg-[#1a1f2e] border border-[#334155] rounded-xl p-4">
          <OptionsChainPanel chain={chain} underlyingPrice={185} defaultExpiry="2024-10-18" />
        </aside>
      </div>
    </AppLayout>
  );
}
