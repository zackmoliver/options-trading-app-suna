// src/lib/strategyEngine.ts
import { ScoreCard } from "@/types/scoring";
import { MarketContext, StrategySuggestion, StrategyType, RiskProfile } from "@/types/strategy";

function bucketDirection(s: ScoreCard): "bullish" | "bearish" | "neutral" {
  const { score, subs } = s;
  if (score >= 70 && subs.momentum >= 65 && subs.trend >= 60) return "bullish";
  if (score <= 35 && subs.momentum <= 40 && subs.trend <= 45) return "bearish";
  return "neutral";
}

function bucketIv(ivRank: number): "low" | "mid" | "high" {
  if (ivRank < 25) return "low";
  if (ivRank > 50) return "high";
  return "mid";
}

export function suggestStrategy(
  symbol: string,
  card: ScoreCard,
  ctx: MarketContext,
  risk: RiskProfile
): StrategySuggestion {
  const dir = bucketDirection(card);
  const iv = bucketIv(ctx.ivRank);
  const nearEarnings = (ctx.earningsInDays ?? 999) <= 7;
  const notes: string[] = [];

  let type: StrategyType = "bull-call-spread";
  let dte = 45;

  if (dir === "bullish" && iv === "low") type = "bull-call-spread";
  else if (dir === "bullish" && iv === "high") type = "put-credit-spread";
  else if (dir === "bearish" && iv === "high") type = "call-credit-spread";
  else if (dir === "bearish" && iv === "low") type = "bear-put-spread";
  else if (dir === "neutral" && iv === "high") type = "iron-condor";
  else if (dir === "neutral" && iv === "low") type = "calendar-call";

  if (dir === "bullish" && iv !== "high" && card.subs.earnings >= 75 && card.subs.momentum >= 70) {
    type = "leaps-call";
    dte = 365;
    notes.push("Earnings strength + momentum favor LEAPS; sell calls when IV rises.");
  }

  if (nearEarnings) {
    notes.push("Within 7 days of earnings: use defined risk & conservative sizing.");
  }

  const price = ctx.price;
  const round = (x: number) => Math.round(x * 100) / 100;
  let legs: StrategySuggestion["legs"] = [];

  switch (type) {
    case "bull-call-spread": {
      const buy = round(price * 1.02);
      const sell = round(price * 1.08);
      legs = [
        { right: "call", side: "long", strike: buy, expiry: futureDate(dte), quantity: 1 },
        { right: "call", side: "short", strike: sell, expiry: futureDate(dte), quantity: 1 },
      ];
      break;
    }
    case "put-credit-spread": {
      const short = round(price * 0.9);
      const long  = round(price * 0.85);
      legs = [
        { right: "put", side: "short", strike: short, expiry: futureDate(35), quantity: 1 },
        { right: "put", side: "long",  strike: long,  expiry: futureDate(35), quantity: 1 },
      ];
      dte = 35;
      break;
    }
    case "call-credit-spread": {
      const short = round(price * 1.1);
      const long  = round(price * 1.15);
      legs = [
        { right: "call", side: "short", strike: short, expiry: futureDate(35), quantity: 1 },
        { right: "call", side: "long",  strike: long,  expiry: futureDate(35), quantity: 1 },
      ];
      dte = 35;
      break;
    }
    case "bear-put-spread": {
      const buy = round(price * 0.98);
      const sell= round(price * 0.92);
      legs = [
        { right: "put", side: "long", strike: buy, expiry: futureDate(60), quantity: 1 },
        { right: "put", side: "short",strike: sell,expiry: futureDate(60), quantity: 1 },
      ];
      dte = 60;
      break;
    }
    case "iron-condor": {
      const shortPut = round(price * 0.9);
      const longPut  = round(price * 0.85);
      const shortCall= round(price * 1.1);
      const longCall = round(price * 1.15);
      legs = [
        { right: "put",  side: "short", strike: shortPut, expiry: futureDate(35), quantity: 1 },
        { right: "put",  side: "long",  strike: longPut,  expiry: futureDate(35), quantity: 1 },
        { right: "call", side: "short", strike: shortCall,expiry: futureDate(35), quantity: 1 },
        { right: "call", side: "long",  strike: longCall, expiry: futureDate(35), quantity: 1 },
      ];
      dte = 35;
      break;
    }
    case "calendar-call": {
      const k = round(price * 1.0);
      legs = [
        { right: "call", side: "short", strike: k, expiry: futureDate(30), quantity: 1 },
        { right: "call", side: "long",  strike: k, expiry: futureDate(90), quantity: 1 },
      ];
      dte = 60;
      break;
    }
    case "leaps-call": {
      const k = round(price * 0.9);
      legs = [{ right: "call", side: "long", strike: k, expiry: futureDate(365), quantity: 1 }];
      dte = 365;
      break;
    }
  }

  const thesis = buildThesis(card, ctx, type);
  return { symbol, type, legs, dte, thesis, notes };
}

function futureDate(dte: number): string {
  const d = new Date();
  d.setDate(d.getDate() + dte);
  return d.toISOString().slice(0,10);
}

function buildThesis(card: ScoreCard, ctx: MarketContext, type: StrategyType): string {
  return `Score ${card.score.toFixed(0)} (conf ${(card.confidence*100).toFixed(0)}%), IVR ${ctx.ivRank}. Momentum ${card.subs.momentum.toFixed(0)}, Earnings ${card.subs.earnings.toFixed(0)}. Strategy: ${type}.`;
}
