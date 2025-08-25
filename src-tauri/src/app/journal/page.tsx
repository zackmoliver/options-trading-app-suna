/* src/app/journal/page.tsx */
import React from "react";
import AppLayout from "@/components/AppLayout";

export default function JournalPage() {
  return (
    <AppLayout>
      <div className="grid grid-cols-[1fr_350px] max-lg:grid-cols-1 gap-4">
        <section className="bg-[#1a1f2e] border border-[#334155] rounded-xl p-4 h-[420px]">Positions Table</section>
        <aside className="bg-[#1a1f2e] border border-[#334155] rounded-xl p-4">Analytics</aside>
      </div>
    </AppLayout>
  );
}
