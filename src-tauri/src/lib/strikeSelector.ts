// src/lib/strikeSelector.ts
import type { OptionQuote } from "@/types/optionChain";

export function nearestByDelta(
  chain: OptionQuote[],
  right: "call"|"put",
  targetAbsDelta: number,
  minOi = 50,
  minVol = 10
): OptionQuote | null {
  const signedTarget = right === "call" ? targetAbsDelta : -targetAbsDelta;
  const candidates = chain
    .filter(q => q.right === right && q.delta != null && q.oi! >= minOi && q.volume! >= minVol)
    .map(q => ({ q, dist: Math.abs((q.delta ?? 0) - signedTarget) }))
    .sort((a,b) => a.dist - b.dist);
  return candidates.length ? candidates[0].q : null;
}

export function buildVerticalByDelta(params: {
  chain: OptionQuote[];
  right: "call"|"put";
  longDelta: number; // e.g., 0.35 for debits
  shortDelta: number; // e.g., 0.15 for debits; 0.20-0.30 for credits (abs value)
  expiry?: string; // optional filter
  minOi?: number;
  minVol?: number;
}) {
  const { chain, right, longDelta, shortDelta, expiry, minOi=50, minVol=10 } = params;
  const chainFiltered = expiry ? chain.filter(q => q.expiry === expiry) : chain;
  const longLeg = nearestByDelta(chainFiltered, right, Math.abs(longDelta), minOi, minVol);
  const shortLeg = nearestByDelta(chainFiltered, right, Math.abs(shortDelta), minOi, minVol);
  if (!longLeg || !shortLeg) return null;
  // Ensure correct orientation for spreads
  if (right === "call" && longLeg.strike >= shortLeg.strike) return null;
  if (right === "put"  && longLeg.strike <= shortLeg.strike) return null;

  const legs = [longLeg, shortLeg];
  const mid = (q: OptionQuote) => q.mid ?? ((q.bid ?? 0) + (q.ask ?? 0))/2;
  const entry = right === "call"
    ? (mid(longLeg) - mid(shortLeg)) // debit
    : (mid(shortLeg) - mid(longLeg)); // credit

  const kind = right === "call" ? "debit" : "credit";
  return { legs, entry, kind };
}
