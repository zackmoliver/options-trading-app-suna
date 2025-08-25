// src/types/scoring.ts
export type Subscores = {
  momentum: number;   // 0-100
  earnings: number;   // 0-100
  trend: number;      // 0-100
  optionsIv: number;  // 0-100
  sentiment: number;  // 0-100
  sector: number;     // 0-100
};

export type ScoreWeights = {
  momentum: number;
  earnings: number;
  trend: number;
  optionsIv: number;
  sentiment: number;
  sector: number;
};

export interface ScoreCard {
  symbol: string;
  subs: Subscores;
  weights: ScoreWeights;
  score: number;       // 0-100
  confidence: number;  // 0-1
  asOf: string;        // ISO timestamp
}
