/* src/app/backtest/page.tsx */
"use client";
import React from "react";
import AppLayout from "@/components/AppLayout";
import BacktestResults from "@/components/BacktestResults";

export default function BacktestPage() {
  return (
    <AppLayout>
      <BacktestResults />
    </AppLayout>
  );
}
