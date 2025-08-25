/* src/app/dashboard/page.tsx */
import React from "react";
import AppLayout from "@/components/AppLayout";

export default function DashboardPage() {
  return (
    <AppLayout>
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <section className="lg:col-span-3 bg-[#1a1f2e] border border-[#334155] rounded-xl p-5">
          <h2 className="text-xl font-semibold mb-2">Account Summary</h2>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
            {["Equity","Cash","P&L Day","P&L YTD"].map((m) => (
              <div key={m} className="bg-[#252b3d] rounded-lg p-3">{m}: —</div>
            ))}
          </div>
        </section>
        <section className="bg-[#1a1f2e] border border-[#334155] rounded-xl p-5">
          <h3 className="text-lg font-semibold mb-2">Sector Heatmap</h3>
          <div className="grid grid-cols-3 gap-2 text-xs">
            {["Tech","Health","Finance","Energy","Comm","Cons"].map((s) => (
              <div key={s} className="bg-[#252b3d] rounded-md p-3">{s}</div>
            ))}
          </div>
        </section>
        <section className="bg-[#1a1f2e] border border-[#334155] rounded-xl p-5">
          <h3 className="text-lg font-semibold mb-2">Top Signals</h3>
          <ul className="space-y-2 text-sm">
            {[1,2,3].map(i => (<li key={i} className="bg-[#252b3d] rounded p-3">Signal #{i}</li>))}
          </ul>
        </section>
        <section className="bg-[#1a1f2e] border border-[#334155] rounded-xl p-5 lg:col-span-1">
          <h3 className="text-lg font-semibold mb-2">News</h3>
          <ul className="space-y-2 text-sm">
            {[1,2,3,4].map(i => (<li key={i} className="bg-[#252b3d] rounded p-3">Headline {i}</li>))}
          </ul>
        </section>
      </div>
    </AppLayout>
  );
}
