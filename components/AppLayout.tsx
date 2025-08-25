"use client";
import BacktestResults from "@/components/BacktestResults";

export default function BacktestPage() {
  return (
    <main style={{ padding: 16 }}>
      <h1 style={{ marginBottom: 12 }}>Backtest Results</h1>
      <BacktestResults />
    </main>
  );
}
