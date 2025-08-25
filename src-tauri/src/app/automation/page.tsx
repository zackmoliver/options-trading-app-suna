/* src/app/automation/page.tsx */
import React from "react";
import AppLayout from "@/components/AppLayout";

export default function AutomationPage() {
  return (
    <AppLayout>
      <div className="grid grid-cols-[350px_1fr_300px] max-xl:grid-cols-1 gap-4">
        <aside className="bg-[#1a1f2e] border border-[#334155] rounded-xl p-4">Agent Tasks</aside>
        <section className="bg-[#1a1f2e] border border-[#334155] rounded-xl p-4 h-[360px]">Activity Feed</section>
        <aside className="bg-[#1a1f2e] border border-[#334155] rounded-xl p-4">Settings</aside>
      </div>
    </AppLayout>
  );
}
