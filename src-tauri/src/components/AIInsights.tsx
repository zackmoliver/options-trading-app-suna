
'use client';

import React from "react";

type Props = {
  curves: Record<string, number[]>;
};

export default function AIInsights({ curves }: Props) {
  const names = Object.keys(curves);
  const notes: string[] = [];

  names.forEach((n) => {
    const v = curves[n];
    if (!v?.length) return;
    const final = v[v.length - 1];
    if (final < 0) notes.push(`${n}: finished negative (${final.toFixed(0)}). Consider revising exit rules or adding regime filters.`);

    // crude slope check
    let gains = 0, losses = 0;
    for (let i = 1; i < v.length; i++) {
      const d = v[i] - v[i-1];
      if (d > 0) gains++; else if (d < 0) losses++;
    }
    if (losses > gains) notes.push(`${n}: more down than up steps — possible overfit or poor robustness in this segment.`);
  });

  if (!names.length) return <div className="text-sm text-red-400">No curves found.</div>;

  return (
    <div className="space-y-2">
      <h3 className="text-lg font-semibold">AI Diagnostics</h3>
      {notes.length ? (
        <ul className="list-disc pl-5 text-sm text-neutral-200">
          {notes.map((m,i) => <li key={i}>{m}</li>)}
        </ul>
      ) : (
        <div className="text-sm text-green-400">No obvious issues detected in the curves.</div>
      )}
      <p className="text-xs text-neutral-400 pt-2">Tip: add more robust features (regime, liquidity, earnings proximity) and re-run walk-forward.</p>
    </div>
  );
}
