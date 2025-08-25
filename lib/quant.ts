// lib/quant.ts
// Small Black-Scholes & stats helpers (risk-free r≈0)
export function pdf(z: number) {
  return Math.exp(-0.5 * z * z) / Math.sqrt(2 * Math.PI);
}
export function cdf(z: number) {
  // Abramowitz-Stegun approximation
  const b1 = 0.319381530, b2 = -0.356563782, b3 = 1.781477937, b4 = -1.821255978, b5 = 1.330274429;
  const p = 0.2316419;
  const t = 1 / (1 + p * Math.abs(z));
  const val = 1 - pdf(z) * (b1*t + b2*t**2 + b3*t**3 + b4*t**4 + b5*t**5);
  return z >= 0 ? val : 1 - val;
}

export function bsCall(S: number, K: number, vol: number, Tyrs: number, r=0) {
  if (vol <= 0 || Tyrs <= 0) return Math.max(0, S-K);
  const sig = vol, sqrtT = Math.sqrt(Tyrs);
  const d1 = (Math.log(S/K) + (r + 0.5*sig*sig)*Tyrs) / (sig*sqrtT);
  const d2 = d1 - sig*sqrtT;
  return S*cdf(d1) - K*Math.exp(-r*Tyrs)*cdf(d2);
}
export function bsPut(S: number, K: number, vol: number, Tyrs: number, r=0) {
  if (vol <= 0 || Tyrs <= 0) return Math.max(0, K-S);
  const sig = vol, sqrtT = Math.sqrt(Tyrs);
  const d1 = (Math.log(S/K) + (r + 0.5*sig*sig)*Tyrs) / (sig*sqrtT);
  const d2 = d1 - sig*sqrtT;
  return K*Math.exp(-r*Tyrs)*cdf(-d2) - S*cdf(-d1);
}

// P(ST > X) for lognormal ST with drift ≈ 0
export function probSTGreaterThan(S0: number, X: number, vol: number, Tyrs: number) {
  const mu = -0.5*vol*vol; // risk-neutral (r≈0)
  const z = (Math.log(X/S0) - mu*Tyrs) / (vol*Math.sqrt(Tyrs));
  return 1 - cdf(z);
}
// P(L <= ST <= U)
export function probSTBetween(S0: number, L: number, U: number, vol: number, Tyrs: number) {
  const mu = -0.5*vol*vol;
  const zL = (Math.log(L/S0) - mu*Tyrs) / (vol*Math.sqrt(Tyrs));
  const zU = (Math.log(U/S0) - mu*Tyrs) / (vol*Math.sqrt(Tyrs));
  return Math.max(0, cdf(zU) - cdf(zL));
}
