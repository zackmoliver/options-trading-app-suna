// src/lib/optionsMath.ts
// Black-Scholes pricing, greeks, POP, and vertical risk metrics.
export function normCdf(x: number): number {
  return 0.5 * (1 + erf(x / Math.SQRT2));
}
export function erf(x: number): number {
  // Abramowitz-Stegun approximation
  const a1= 0.254829592, a2=-0.284496736, a3=1.421413741, a4=-1.453152027, a5=1.061405429, p=0.3275911;
  const sign = x < 0 ? -1 : 1;
  x = Math.abs(x);
  const t = 1 / (1 + p*x);
  const y = 1 - (((((a5*t + a4)*t) + a3)*t + a2)*t + a1)*t*Math.exp(-x*x);
  return sign*y;
}

export function d1(S: number, K: number, T: number, r: number, sigma: number): number {
  return (Math.log(S/K) + (r + 0.5*sigma*sigma)*T) / (sigma*Math.sqrt(T));
}
export function d2(S: number, K: number, T: number, r: number, sigma: number): number {
  return d1(S,K,T,r,sigma) - sigma*Math.sqrt(T);
}

export function bsPrice(S: number, K: number, T: number, r: number, sigma: number, right: "call"|"put"): number {
  if (T <= 0 || sigma <= 0 || S <= 0 || K <= 0) {
    return Math.max(0, right === "call" ? (S-K) : (K-S));
  }
  const _d1 = d1(S,K,T,r,sigma);
  const _d2 = _d1 - sigma*Math.sqrt(T);
  if (right === "call") {
    return S*normCdf(_d1) - K*Math.exp(-r*T)*normCdf(_d2);
  } else {
    return K*Math.exp(-r*T)*normCdf(-_d2) - S*normCdf(-_d1);
  }
}

export function greeks(S: number, K: number, T: number, r: number, sigma: number, right: "call"|"put") {
  const _d1 = d1(S,K,T,r,sigma);
  const _d2 = _d1 - sigma*Math.sqrt(T);
  const pdf = Math.exp(-0.5*_d1*_d1) / Math.sqrt(2*Math.PI);
  const Delta = right === "call" ? normCdf(_d1) : normCdf(_d1) - 1;
  const Gamma = pdf / (S*sigma*Math.sqrt(T));
  const Theta = -(S*pdf*sigma)/(2*Math.sqrt(T)) - (right === "call"
    ? r*K*Math.exp(-r*T)*normCdf(_d2)
    : -r*K*Math.exp(-r*T)*normCdf(-_d2));
  const Vega  = S*pdf*Math.sqrt(T);
  const Rho   = right === "call" ? K*T*Math.exp(-r*T)*normCdf(_d2) : -K*T*Math.exp(-r*T)*normCdf(-_d2);
  return { Delta, Gamma, Theta, Vega, Rho };
}

// Vertical metrics
export type SpreadKind = "debit" | "credit";
export function verticalMetrics(params: {
  S: number; r: number; sigma: number; T: number;
  right: "call"|"put";
  longK: number; shortK: number;
  entry: number; kind: SpreadKind;
}) {
  const { S, r, sigma, T, right, longK, shortK, entry, kind } = params;
  const width = Math.abs(shortK - longK);
  let maxProfit: number, maxRisk: number, breakeven: number;

  if (right === "call") {
    if (kind === "debit") {
      maxProfit = width - entry;
      maxRisk   = entry;
      breakeven = longK + entry;
    } else { // credit (call credit spread)
      maxProfit = entry;
      maxRisk   = width - entry;
      breakeven = shortK + entry;
    }
  } else { // put spreads
    if (kind === "debit") {
      maxProfit = width - entry;
      maxRisk   = entry;
      breakeven = longK - entry;
    } else { // credit (put credit spread)
      maxProfit = entry;
      maxRisk   = width - entry;
      breakeven = shortK - entry;
    }
  }

  // POP approx at expiry using lognormal under risk-neutral drift
  // Debit call spread profit region: S_T > longK + entry
  // Debit put spread profit region:  S_T < longK - entry
  // Put credit spread profit region: S_T > shortK - entry
  // Call credit spread profit region: S_T < shortK + entry
  const driftR = r; // risk-neutral
  const threshold =
    right === "call"
      ? (kind === "debit" ? longK + entry : shortK + entry)
      : (kind === "debit" ? longK - entry : shortK - entry);

  const pop = ((): number => {
    if (T <= 0 || sigma <= 0) return 0.5;
    const lnS = Math.log(S);
    const lnK = Math.log(Math.max(1e-9, threshold));
    const mean = lnS + (driftR - 0.5*sigma*sigma)*T;
    const stdev = sigma*Math.sqrt(T);
    const z = (lnK - mean)/stdev;
    // For calls (profit above threshold): P(S_T > thr) = 1 - Phi(z)
    // For puts  & put credit (profit below threshold): P(S_T < thr) = Phi(z)
    if (right === "call") {
      return kind === "debit" ? (1 - normCdf(z)) : normCdf(z); // call credit profit below thr
    } else {
      return kind === "debit" ? normCdf(z) : (1 - normCdf(z)); // put credit profit above thr
    }
  })();

  return { width, maxProfit, maxRisk, breakeven, pop };
}
