// src/types/optionChain.ts
export interface OptionQuote {
  symbol: string;
  expiry: string; // YYYY-MM-DD
  right: "call" | "put";
  strike: number;
  bid?: number;
  ask?: number;
  mid?: number;
  delta?: number;   // -1..1
  gamma?: number;
  theta?: number;
  vega?: number;
  iv?: number;      // implied vol as decimal, e.g., 0.32
  oi?: number;
  volume?: number;
}

export interface ChainByExpiry {
  [expiry: string]: OptionQuote[];
}
