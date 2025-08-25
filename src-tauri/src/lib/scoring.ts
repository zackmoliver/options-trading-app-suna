// src/lib/scoring.ts
import { ScoreCard, Subscores, ScoreWeights } from "@/types/scoring";

export const DEFAULT_WEIGHTS: ScoreWeights = {
  momentum: 0.25,
  earnings: 0.25,
  trend: 0.20,
  optionsIv: 0.15,
  sentiment: 0.10,
  sector: 0.05,
};

export function clamp01(x: number) { return Math.max(0, Math.min(1, x)); }
export function clamp100(x: number) { return Math.max(0, Math.min(100, x)); }

function renormalizeWeights(w: ScoreWeights, present: Partial<Record<keyof ScoreWeights, boolean>>): ScoreWeights {
  const entries = Object.entries(w) as [keyof ScoreWeights, number][];
  const active = entries.filter(([k]) => present[k] !== false);
  const sum = active.reduce((s, [,v]) => s + v, 0) || 1;
  const scaled: any = { ...w };
  for (const [k,v] of active) scaled[k] = v / sum;
  for (const [k] of entries) if (!active.find(([kk]) => kk === k)) scaled[k] = 0;
  return scaled as ScoreWeights;
}

export function compositeScore(symbol: string, subs: Partial<Subscores>, weights: ScoreWeights = DEFAULT_WEIGHTS): ScoreCard {
  const present: any = Object.fromEntries(Object.keys(DEFAULT_WEIGHTS).map(k => [k, subs[k as keyof Subscores] != null]));
  const w = renormalizeWeights(weights, present);
  const s = {
    momentum: clamp100(subs.momentum ?? 50),
    earnings: clamp100(subs.earnings ?? 50),
    trend: clamp100(subs.trend ?? 50),
    optionsIv: clamp100(subs.optionsIv ?? 50),
    sentiment: clamp100(subs.sentiment ?? 50),
    sector: clamp100(subs.sector ?? 50),
  } as Subscores;

  const score =
    s.momentum * w.momentum +
    s.earnings * w.earnings +
    s.trend * w.trend +
    s.optionsIv * w.optionsIv +
    s.sentiment * w.sentiment +
    s.sector * w.sector;

  const values = Object.values(s);
  const mean = values.reduce((a,b)=>a+b,0) / values.length;
  const variance = values.reduce((a,b)=>a + (b-mean)*(b-mean), 0) / values.length;
  const dispersion = Math.sqrt(variance) / 100; // ~0..1
  const coverage = Object.values(present).filter(Boolean).length / 6; // 0..1
  const freshness = 1; // placeholder
  const confidence = clamp01(0.25 + 0.5*coverage + 0.25*freshness - 0.2*dispersion);

  return { symbol, subs: s, weights: w, score, confidence, asOf: new Date().toISOString() };
}
