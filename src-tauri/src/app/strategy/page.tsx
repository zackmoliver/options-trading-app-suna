/* src/app/strategy/page.tsx */
"use client";
import React from "react";
import AppLayout from "@/components/AppLayout";
import PayoffChart from "@/components/PayoffChart";
import { compositeScore } from "@/lib/scoring";
import { suggestStrategy } from "@/lib/strategyEngine";

export default function StrategyBuilderPage() {
  const card = compositeScore("AAPL", { momentum: 72, earnings: 80, trend: 65, optionsIv: 45, sentiment: 55, sector: 60 });
  const idea = suggestStrategy("AAPL", card, { price: 185, ivRank: 35, earningsInDays: 21, liquidityScore: 90 }, "moderate");
  return (
    <AppLayout>
      <div className="grid grid-cols-[350px_1fr_300px] max-xl:grid-cols-1 gap-4">
        <aside className="bg-[#1a1f2e] border border-[#334155] rounded-xl p-4">Strategy Selector</aside>
        <section className="bg-[#1a1f2e] border border-[#334155] rounded-xl p-4">
          <h3 className="text-lg font-semibold mb-2">Payoff Chart</h3>
          <PayoffChart suggestion={idea} priceNow={185} />
        </section>
        <aside className="bg-[#1a1f2e] border border-[#334155] rounded-xl p-4">
          <div className="text-sm">Type: {idea.type}</div>
          <div className="mt-2">Legs:</div>
          <ul className="list-disc list-inside text-sm">
            {idea.legs.map((l,i)=>(<li key={i}>{l.side} {l.right} {l.strike} {l.expiry}</li>))}
          </ul>
        </aside>
      </div>
    </AppLayout>
  );
}
