// src/types/strategy.ts
export type RiskProfile = "conservative" | "moderate" | "aggressive";
export type StrategyType =
  | "bull-call-spread"
  | "put-credit-spread"
  | "leaps-call"
  | "calendar-call"
  | "iron-condor"
  | "call-credit-spread"
  | "bear-put-spread";

export interface MarketContext {
  price: number;
  ivRank: number;           // 0-100
  earningsInDays: number | null;
  liquidityScore: number;   // 0-100
}

export interface Leg {
  right: "call" | "put";
  side: "long" | "short";
  strike: number;
  expiry: string; // YYYY-MM-DD
  quantity: number;
}

export interface StrategySuggestion {
  symbol: string;
  type: StrategyType;
  legs: Leg[];
  dte: number;
  thesis: string;
  estCredit?: number;
  estDebit?: number;
  pop?: number;
  maxRisk?: number;
  maxProfit?: number;
  breakevens?: number[];
  notes?: string[];
}
