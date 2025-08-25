// src/types/order.ts
import { StrategySuggestion } from "@/types/strategy";

export interface OrderTicket {
  symbol: string;
  legs: StrategySuggestion["legs"];
  timeInForce: "DAY" | "GTC";
  qty: number;
  notes?: string;
}

export function toOrderTicket(s: StrategySuggestion): OrderTicket {
  return { symbol: s.symbol, legs: s.legs, timeInForce: "GTC", qty: 1, notes: s.thesis };
}
