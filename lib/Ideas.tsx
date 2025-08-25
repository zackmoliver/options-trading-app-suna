'use client';

import { useEffect, useMemo, useState } from 'react';
import { listen } from '@tauri-apps/api/event';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { money } from '@/components/PortfolioProvider'; // uses your number→$ formatter
import { bsCall, bsPut, probSTBetween, probSTGreaterThan } from '@/lib/quant';
import { Lightbulb, Send } from 'lucide-react';

type Outlook = 'Bullish' | 'Bearish' | 'Neutral';
type IVRegime = 'Low' | 'Medium' | 'High';

type Idea = {
  name: string;
  legs: string[];
  debitOrCredit: string; // "$1.20 debit" / "$0.85 credit"
  maxProfit: string;
  maxLoss: string;
  breakevens: string;
  pop: string; // probability of profit
};

function clamp(n: number, lo: number, hi: number) {
  return Math.min(hi, Math.max(lo, n));
}

export default function Ideas() {
  // live price from the same 'tick' you already emit
  const [price, setPrice] = useState(185);
  const [live, setLive] = useState(true);
  useEffect(() => {
    let un: (() => void) | undefined;
    listen('tick', () => {
      if (!live) return;
      setPrice((p) => clamp(p + (Math.random() - 0.5) * 0.6, 0.5, 5000));
    }).then((u) => (un = u));
    return () => un?.();
  }, [live]);

  // inputs controlling idea generation
  const [symbol, setSymbol] = useState('AAPL');
  const [outlook, setOutlook] = useState<Outlook>('Bullish');
  const [ivRegime, setIvRegime] = useState<IVRegime>('Medium');
  const [ivPct, setIvPct] = useState(30);         // implied vol %
  const [days, setDays] = useState(30);           // time horizon
  const [riskWidthPct, setRiskWidthPct] = useState(5); // spread width as % of price

  const Tyrs = Math.max(1, days) / 365;
  const vol = Math.max(1, ivPct) / 100;

  const ideas = useMemo<Idea[]>(() => {
    const S = price;
    const width = Math.max(1, Math.round((riskWidthPct/100) * S)); // $ width
    const mult = 100;

    const mk = (val: number) =>
      '$' + val.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });

    const out: Idea[] = [];

    // Helper: debit/credit labels
    const debit = (d: number) => `${mk(d)} debit`;
    const credit = (c: number) => `${mk(c)} credit`;

    // Long Call (bullish, low/med IV)
    const longCall = () => {
      const K = Math.round(S * 1.02); // ~2% OTM
      const prem = bsCall(S, K, vol, Tyrs);
      const be = K + prem;
      const pop = probSTGreaterThan(S, be, vol, Tyrs);
      out.push({
        name: 'Long Call',
        legs: [`Buy 1 ${symbol} ${K}C`],
        debitOrCredit: debit(prem),
        maxProfit: 'Unlimited',
        maxLoss: mk(prem * mult),
        breakevens: `$${be.toFixed(2)}`,
        pop: (pop * 100).toFixed(1) + '%',
      });
    };

    // Bull Call Spread (bullish, higher IV)
    const bullCall = () => {
      const K1 = Math.round(S * 1.00); // at/near money
      const K2 = K1 + width;
      const long = bsCall(S, K1, vol, Tyrs);
      const short = bsCall(S, K2, vol, Tyrs);
      const net = Math.max(0, long - short); // debit
      const maxProfit = (width - net) * mult;
      const maxLoss = net * mult;
      const be = K1 + net;
      const pop = probSTGreaterThan(S, be, vol, Tyrs);
      out.push({
        name: `Bull Call Spread (${K1}/${K2})`,
        legs: [`Buy 1 ${symbol} ${K1}C`, `Sell 1 ${symbol} ${K2}C`],
        debitOrCredit: debit(net),
        maxProfit: mk(maxProfit),
        maxLoss: mk(maxLoss),
        breakevens: `$${be.toFixed(2)}`,
        pop: (pop * 100).toFixed(1) + '%',
      });
    };

    // Long Put (bearish, low/med IV)
    const longPut = () => {
      const K = Math.round(S * 0.98); // ~2% OTM
      const prem = bsPut(S, K, vol, Tyrs);
      const be = K - prem;
      const pop = 1 - probSTGreaterThan(S, be, vol, Tyrs); // P(ST < BE)
      out.push({
        name: 'Long Put',
        legs: [`Buy 1 ${symbol} ${K}P`],
        debitOrCredit: debit(prem),
        maxProfit: 'Substantial',
        maxLoss: mk(prem * mult),
        breakevens: `$${be.toFixed(2)}`,
        pop: (pop * 100).toFixed(1) + '%',
      });
    };

    // Bear Put Spread (bearish, higher IV)
    const bearPut = () => {
      const K1 = Math.round(S * 1.00);
      const K2 = K1 - width;
      const long = bsPut(S, K1, vol, Tyrs);
      const short = bsPut(S, K2, vol, Tyrs);
      const net = Math.max(0, long - short); // debit
      const maxProfit = (width - net) * mult;
      const maxLoss = net * mult;
      const be = K1 - net;
      const pop = 1 - probSTGreaterThan(S, be, vol, Tyrs);
      out.push({
        name: `Bear Put Spread (${K2}/${K1})`,
        legs: [`Buy 1 ${symbol} ${K1}P`, `Sell 1 ${symbol} ${K2}P`],
        debitOrCredit: debit(net),
        maxProfit: mk(maxProfit),
        maxLoss: mk(maxLoss),
        breakevens: `$${be.toFixed(2)}`,
        pop: (pop * 100).toFixed(1) + '%',
      });
    };

    // Iron Condor (neutral, high IV)
    const ironCondor = () => {
      const shortPut = Math.round(S * 0.95);
      const longPutK = shortPut - Math.max(1, Math.round(width/2));
      const shortCall = Math.round(S * 1.05);
      const longCallK = shortCall + Math.max(1, Math.round(width/2));

      const sp = bsPut(S, shortPut, vol, Tyrs);
      const lp = bsPut(S, longPutK, vol, Tyrs);
      const sc = bsCall(S, shortCall, vol, Tyrs);
      const lc = bsCall(S, longCallK, vol, Tyrs);

      const credit = Math.max(0, (sp - lp) + (sc - lc));
      const maxLoss = (Math.max(shortPut - longPutK, longCallK - shortCall) - credit) * mult;
      const beLow = shortPut - credit;
      const beHigh = shortCall + credit;
      const pop = probSTBetween(S, beLow, beHigh, vol, Tyrs);

      out.push({
        name: `Iron Condor (${longPutK}/${shortPut}/${shortCall}/${longCallK})`,
        legs: [
          `Sell 1 ${symbol} ${shortPut}P`,
          `Buy 1  ${symbol} ${longPutK}P`,
          `Sell 1 ${symbol} ${shortCall}C`,
          `Buy 1  ${symbol} ${longCallK}C`,
        ],
        debitOrCredit: credit(credit),
        maxProfit: mk(credit * mult),
        maxLoss: mk(maxLoss),
        breakevens: `$${beLow.toFixed(2)} / $${beHigh.toFixed(2)}`,
        pop: (pop * 100).toFixed(1) + '%',
      });
    };

    // Long Straddle (neutral, *low* IV, move play)
    const longStraddle = () => {
      const K = Math.round(S);
      const call = bsCall(S, K, vol, Tyrs);
      const put = bsPut(S, K, vol, Tyrs);
      const net = call + put;
      const beLow = K - net;
      const beHigh = K + net;
      const pop = 1 - probSTBetween(S, beLow, beHigh, vol, Tyrs); // outside the band
      out.push({
        name: `Long Straddle (${K})`,
        legs: [`Buy 1 ${symbol} ${K}C`, `Buy 1 ${symbol} ${K}P`],
        debitOrCredit: debit(net),
        maxProfit: 'Unlimited (two-sided)',
        maxLoss: mk(net * mult),
        breakevens: `$${beLow.toFixed(2)} / $${beHigh.toFixed(2)}`,
        pop: (pop * 100).toFixed(1) + '%',
      });
    };

    if (outlook === 'Bullish') {
      (ivRegime === 'High' ? bullCall : longCall)();
      if (ivRegime !== 'Low') bullCall();
    } else if (outlook === 'Bearish') {
      (ivRegime === 'High' ? bearPut : longPut)();
      if (ivRegime !== 'Low') bearPut();
    } else {
      // Neutral
      if (ivRegime === 'High') ironCondor(); else longStraddle();
      if (ivRegime !== 'Low') ironCondor();
    }

    return out;
  }, [price, symbol, outlook, ivRegime, ivPct, days, riskWidthPct]);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Lightbulb className="w-5 h-5 text-amber-500" />
          <h1 className="text-2xl font-bold text-foreground">Trade Ideas</h1>
        </div>
        <Button variant="outline" onClick={() => setLive(v => !v)}>
          {live ? 'Live: On' : 'Live: Off'} • {symbol} ${price.toFixed(2)}
        </Button>
      </div>

      <Card className="trading-card">
        <CardHeader>
          <CardTitle>Inputs</CardTitle>
          <CardDescription>Tell me your outlook and I’ll suggest structures</CardDescription>
        </CardHeader>
        <CardContent className="grid grid-cols-1 md:grid-cols-5 gap-3">
          <div className="space-y-2">
            <Label>Symbol</Label>
            <Input value={symbol} onChange={e => setSymbol(e.target.value.toUpperCase())} className="trading-input" />
          </div>
          <div className="space-y-2">
            <Label>Outlook</Label>
            <Select value={outlook} onValueChange={v => setOutlook(v as Outlook)}>
              <SelectTrigger className="trading-input"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="Bullish">Bullish</SelectItem>
                <SelectItem value="Bearish">Bearish</SelectItem>
                <SelectItem value="Neutral">Neutral</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label>IV Regime</Label>
            <Select value={ivRegime} onValueChange={v => setIvRegime(v as IVRegime)}>
              <SelectTrigger className="trading-input"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="Low">Low</SelectItem>
                <SelectItem value="Medium">Medium</SelectItem>
                <SelectItem value="High">High</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label>Implied Vol (%)</Label>
            <Input type="number" step="1" value={ivPct} onChange={e => setIvPct(parseFloat(e.target.value || '0'))} className="trading-input" />
          </div>
          <div className="space-y-2">
            <Label>Days to Exp</Label>
            <Input type="number" value={days} onChange={e => setDays(parseInt(e.target.value || '0'))} className="trading-input" />
          </div>
          <div className="space-y-2 md:col-span-2">
            <Label>Spread Width (% of price)</Label>
            <Input type="number" step="1" value={riskWidthPct} onChange={e => setRiskWidthPct(parseFloat(e.target.value || '0'))} className="trading-input" />
          </div>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {ideas.map((idea, i) => (
          <Card key={i} className="trading-card">
            <CardHeader>
              <CardTitle className="text-foreground">{idea.name}</CardTitle>
              <CardDescription>{idea.legs.join(' • ')}</CardDescription>
            </CardHeader>
            <CardContent className="grid grid-cols-2 gap-3">
              <div>
                <div className="text-sm text-muted-foreground">Entry</div>
                <div className="font-semibold">{idea.debitOrCredit}</div>
              </div>
              <div>
                <div className="text-sm text-muted-foreground">Prob. of Profit</div>
                <div className="font-semibold">{idea.pop}</div>
              </div>
              <div>
                <div className="text-sm text-muted-foreground">Max Profit</div>
                <div className="font-semibold">{idea.maxProfit}</div>
              </div>
              <div>
                <div className="text-sm text-muted-foreground">Max Loss</div>
                <div className="font-semibold text-red-600">-{idea.maxLoss}</div>
              </div>
              <div className="md:col-span-2">
                <div className="text-sm text-muted-foreground">Breakeven(s)</div>
                <div className="font-semibold">{idea.breakevens}</div>
              </div>
              <div className="md:col-span-2 flex justify-end">
                <Button variant="outline" size="sm">
                  <Send className="w-4 h-4 mr-2" /> Use in Builder
                </Button>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
