/* src/components/AppLayout.tsx */
import React from "react";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-[#0a0e1a] text-[#e1e5e9]">
      <div className="flex">
        <aside className="w-72 bg-[#1a1f2e] border-r border-[#334155] hidden md:block">
          <div className="p-4 text-xl font-bold text-[#00d4aa]">TradePro</div>
          <nav className="p-2 space-y-1">
            {[
              ["Dashboard","/dashboard"],
              ["Analyzer","/analyzer"],
              ["Strategy Builder","/strategy"],
              ["Backtesting","/backtest"],
              ["Trade Journal","/journal"],
              ["Automation","/automation"],
            ].map(([label, href]) => (
              <a key={href} href={href} className="block px-3 py-2 rounded-md hover:bg-[#252b3d]">
                {label}
              </a>
            ))}
          </nav>
        </aside>
        <main className="flex-1">
          <header className="h-[70px] bg-[#1a1f2e] border-b border-[#334155] flex items-center px-4">
            <div className="flex-1 text-lg font-semibold">Options Trading Platform</div>
            <div className="hidden md:flex gap-4 text-sm text-[#8892b0]">
              <span>SPY 0.0%</span>
              <span>VIX 0.0</span>
              <span>IVR ~</span>
            </div>
          </header>
          <div className="p-4">{children}</div>
        </main>
      </div>
    </div>
  );
}
