'use client';

import { useEffect, useMemo, useState } from 'react';
import { listen } from '@tauri-apps/api/event';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { DollarSign, TrendingUp, AlertTriangle } from 'lucide-react';

type StrategyKind =
  | 'Long Call'
  | 'Long Put'
  | 'Bull Call Spread'
  | 'Bear Put Spread'
  | 'Iron Condor'
  | 'Long Straddle';

const money2 = (n: number) =>
  n.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });

function clamp(n: number, lo: number, hi: number) {
  return Math.min(hi, Math.max(lo, n));
}

// Pick a “nice” step such as 0.25 / 0.5 / 1 / 2 / 2.5 / 5 / 10 * 10^k
function niceStep(raw: number) {
  if (!isFinite(raw) || raw <= 0) return 1;
  const base = Math.pow(10, Math.floor(Math.log10(raw)));
  const cands = [1, 2, 2.5, 5, 10].map((c) => c * base);
  // If raw is smaller than base, 0.5 and 0.25 naturally appear as base is 0.1, etc.
  let best = cands[0];
  for (const c of cands) if (Math.abs(c - raw) < Math.abs(best - raw)) best = c;
  return best;
}

// Simple demo payoff models at expiration
function payoffAtExpiration(
  strategy: StrategyKind,
  S: number,
  K: number,
  prem: number,
  qty: number
): number {
  const q = Math.max(1, Math.floor(qty));
  const mult = 100 * q;

  switch (strategy) {
    case 'Long Call': {
      const intrinsic = Math.max(0, S - K);
      return (intrinsic - prem) * mult;
    }
    case 'Long Put': {
      const intrinsic = Math.max(0, K - S);
      return (intrinsic - prem) * mult;
    }
    case 'Bull Call Spread': {
      const k2 = K + 10;
      const long = Math.max(0, S - K);
      const short = Math.max(0, S - k2);
      const netPrem = prem - 2.1;
      return ((long - short) - netPrem) * mult;
    }
    case 'Bear Put Spread': {
      const k2 = K - 10;
      const long = Math.max(0, k2 - S);
      const short = Math.max(0, K - S);
      const netPrem = prem - 2.1;
      return ((long - short) - netPrem) * mult;
    }
    case 'Iron Condor': {
      const kPutShort = K - 10;
      const kPutLong = K - 15;
      const kCallShort = K + 10;
      const kCallLong = K + 15;
      const credit = 2.5; // per share credit
      let loss = 0;
      if (S < kPutLong) loss = (kPutShort - S);
      else if (S > kCallLong) loss = (S - kCallShort);
      return (credit - loss) * mult;
    }
    case 'Long Straddle': {
      const call = Math.max(0, S - K);
      const put = Math.max(0, K - S);
      return (call + put - prem * 2) * mult;
    }
    default:
      return 0;
  }
}

export default function Analyzer() {
  // inputs
  const [symbol, setSymbol] = useState('AAPL');
  const [strategy, setStrategy] = useState<StrategyKind>('Long Call');
  const [strike, setStrike] = useState(185);
  const [premium, setPremium] = useState(3.5);
  const [qty, setQty] = useState(1);
  const [days, setDays] = useState(30);

  // live drift
  const [live, setLive] = useState(true);
  const [price, setPrice] = useState(185);

  useEffect(() => {
    let un: (() => void) | undefined;
    listen('tick', () => {
      if (!live) return;
      setPrice((p) => clamp(p + (Math.random() - 0.5) * 0.6, 0.5, 5000));
    }).then((u) => (un = u));
    return () => un?.();
  }, [live]);

  // ----- X range & samples (±40% around live price) -----
  const rangePct = 0.40;
  const minP = Math.max(0.5, price * (1 - rangePct));
  const maxP = price * (1 + rangePct);
  // Sample density: ~2 samples per “nice” tick so curves stay smooth irrespective of price
  const desiredXTicks = 7;
  const rawStep = (maxP - minP) / desiredXTicks;
  const xStep = niceStep(rawStep);
  const samples = Math.max(120, Math.round(((maxP - minP) / xStep) * 16));

  const points = useMemo(() => {
    const xs: number[] = [];
    const ys: number[] = [];
    for (let i = 0; i <= samples; i++) {
      const S = minP + (i * (maxP - minP)) / samples;
      xs.push(S);
      ys.push(payoffAtExpiration(strategy, S, strike, premium, qty));
    }
    // zero crossing for breakeven
    let breakeven: number | null = null;
    for (let i = 0; i < ys.length - 1; i++) {
      if ((ys[i] <= 0 && ys[i + 1] >= 0) || (ys[i] >= 0 && ys[i + 1] <= 0)) {
        const t = ys[i] / (ys[i] - ys[i + 1] || 1);
        breakeven = xs[i] + t * (xs[i + 1] - xs[i]);
        break;
      }
    }
    return { xs, ys, breakeven };
  }, [samples, minP, maxP, strategy, strike, premium, qty]);

  // ----- chart dims -----
  const W = 980, H = 380, PAD_L = 64, PAD_R = 24, PAD_T = 20, PAD_B = 44;

  // y-range padded & “nice” tick step
  const yMinRaw = Math.min(0, Math.min(...points.ys));
  const yMaxRaw = Math.max(0, Math.max(...points.ys));
  const padY = Math.max(1, (yMaxRaw - yMinRaw) * 0.08);
  const yMin = yMinRaw - padY;
  const yMax = yMaxRaw + padY;
  const yStep = niceStep((yMax - yMin) / 6);

  const xTo = (x: number) => PAD_L + ((x - minP) / (maxP - minP)) * (W - PAD_L - PAD_R);
  const yTo = (y: number) => H - PAD_B - ((y - yMin) / (yMax - yMin || 1)) * (H - PAD_T - PAD_B);

  // payoff path
  const pathD = points.xs
    .map((x, i) => `${i === 0 ? 'M' : 'L'} ${xTo(x)} ${yTo(points.ys[i])}`)
    .join(' ');

  // tick arrays aligned to “nice” steps
  const xTicksVals: number[] = [];
  {
    const start = Math.ceil(minP / xStep) * xStep;
    for (let v = start; v <= maxP + 1e-9; v += xStep) xTicksVals.push(+v.toFixed(10));
  }
  const yTicksVals: number[] = [];
  {
    const start = Math.ceil(yMin / yStep) * yStep;
    for (let v = start; v <= yMax + 1e-9; v += yStep) yTicksVals.push(+v.toFixed(10));
  }

  // data markers roughly every half xStep (auto-scales with price)
  const markerEvery = Math.max(1, Math.round((points.xs.length * (xStep / (maxP - minP))) * 0.5));

  // metrics
  const maxLoss = Math.max(0, -Math.min(...points.ys));
  const maxProfit = Math.max(0, Math.max(...points.ys));

  // hover tooltip
  const [hover, setHover] = useState<{ s: number; pl: number } | null>(null);
  const onMouseMove = (e: React.MouseEvent<SVGRectElement>) => {
    const bbox = (e.target as SVGRectElement).getBoundingClientRect();
    const mx = e.clientX - bbox.left;
    const rx = mx - PAD_L;
    const frac = clamp(rx / (W - PAD_L - PAD_R), 0, 1);
    const s = minP + frac * (maxP - minP);
    // nearest index
    let idx = 0, best = Infinity;
    for (let i = 0; i < points.xs.length; i++) {
      const d = Math.abs(points.xs[i] - s);
      if (d < best) { best = d; idx = i; }
    }
    setHover({ s: points.xs[idx], pl: points.ys[idx] });
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Options Analyzer</h1>
          <p className="text-muted-foreground">
            Analyze options strategies with real-time payoff diagrams
          </p>
        </div>
        <Button variant="outline" onClick={() => setLive((v) => !v)}>
          {live ? 'Live Analysis: On' : 'Live Analysis: Off'}
        </Button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Setup */}
        <Card className="trading-card">
          <CardHeader>
            <CardTitle>Strategy Setup</CardTitle>
            <CardDescription>Configure your options strategy parameters</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="space-y-2">
              <Label>Symbol</Label>
              <Input
                value={symbol}
                onChange={(e) => setSymbol(e.target.value.toUpperCase())}
                className="trading-input"
              />
            </div>

            <div className="space-y-2">
              <Label>Strategy</Label>
              <Select value={strategy} onValueChange={(v) => setStrategy(v as StrategyKind)}>
                <SelectTrigger className="trading-input">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {[
                    'Long Call',
                    'Long Put',
                    'Bull Call Spread',
                    'Bear Put Spread',
                    'Iron Condor',
                    'Long Straddle',
                  ].map((s) => (
                    <SelectItem key={s} value={s}>
                      {s}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div className="space-y-2">
                <Label>Strike</Label>
                <Input
                  type="number"
                  value={strike}
                  onChange={(e) => setStrike(parseFloat(e.target.value || '0'))}
                  className="trading-input"
                />
              </div>
              <div className="space-y-2">
                <Label>Premium</Label>
                <Input
                  type="number"
                  step="0.01"
                  value={premium}
                  onChange={(e) => setPremium(parseFloat(e.target.value || '0'))}
                  className="trading-input"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div className="space-y-2">
                <Label>Quantity</Label>
                <Input
                  type="number"
                  value={qty}
                  onChange={(e) => setQty(parseInt(e.target.value || '1'))}
                  className="trading-input"
                />
              </div>
              <div className="space-y-2">
                <Label>Days to Exp.</Label>
                <Input
                  type="number"
                  value={days}
                  onChange={(e) => setDays(parseInt(e.target.value || '0'))}
                  className="trading-input"
                />
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Metrics + Chart */}
        <div className="lg:col-span-2 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <Card className="trading-card">
              <CardContent className="p-4">
                <div className="flex items-center gap-2">
                  <TrendingUp className="w-4 h-4 text-green-600" />
                  <span className="text-sm text-muted-foreground">Max Profit</span>
                </div>
                <div className="text-xl font-bold text-foreground">
                  ${money2(Math.max(0, Math.max(...points.ys)))}
                </div>
              </CardContent>
            </Card>
            <Card className="trading-card">
              <CardContent className="p-4">
                <div className="flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 text-red-600" />
                  <span className="text-sm text-muted-foreground">Max Loss</span>
                </div>
                <div className="text-xl font-bold text-red-600">
                  -${money2(Math.max(0, -Math.min(...points.ys)))}
                </div>
              </CardContent>
            </Card>
            <Card className="trading-card">
              <CardContent className="p-4">
                <div className="flex items-center gap-2">
                  <DollarSign className="w-4 h-4 text-blue-600" />
                  <span className="text-sm text-muted-foreground">Current Price</span>
                </div>
                <div className="text-xl font-bold text-foreground">
                  ${price.toFixed(2)}
                </div>
              </CardContent>
            </Card>
          </div>

          <Card className="trading-card">
            <CardHeader>
              <CardTitle>Payoff Diagram</CardTitle>
              <CardDescription>
                Profit/Loss at expiration for {symbol} {strategy}
              </CardDescription>
            </CardHeader>
            <CardContent>
              <svg viewBox={`0 0 ${W} ${H}`} width="100%" height={H} className="block">
                {/* bg */}
                <rect x="0" y="0" width={W} height={H} fill="#ffffff" />

                {/* gridlines + tick labels */}
                {xTicksVals.map((v, i) => (
                  <g key={`x-${i}`}>
                    <line x1={xTo(v)} y1={PAD_T} x2={xTo(v)} y2={H - PAD_B} stroke="#e5e7eb" />
                    <text x={xTo(v)} y={H - PAD_B + 20} textAnchor="middle" fontSize="11" fill="#374151">
                      ${v.toFixed(v < 10 ? 2 : 0)}
                    </text>
                  </g>
                ))}
                {yTicksVals.map((v, i) => (
                  <g key={`y-${i}`}>
                    <line x1={PAD_L} y1={yTo(v)} x2={W - PAD_R} y2={yTo(v)} stroke="#e5e7eb" />
                    <text x={PAD_L - 8} y={yTo(v) + 4} textAnchor="end" fontSize="11" fill="#374151">
                      ${money2(v)}
                    </text>
                  </g>
                ))}

                {/* axes */}
                <line x1={PAD_L} y1={H - PAD_B} x2={W - PAD_R} y2={H - PAD_B} stroke="#9ca3af" />
                <line x1={PAD_L} y1={PAD_T} x2={PAD_L} y2={H - PAD_B} stroke="#9ca3af" />

                {/* zero P/L */}
                <line x1={PAD_L} y1={yTo(0)} x2={W - PAD_R} y2={yTo(0)} stroke="#d1d5db" strokeDasharray="4 4" />

                {/* payoff path */}
                <path d={pathD} fill="none" stroke="#0ea5e9" strokeWidth={2.5} />

                {/* data markers — scale with xStep */}
                {points.xs.map((x, i) => (i % markerEvery === 0) && (
                  <circle key={i} cx={xTo(x)} cy={yTo(points.ys[i])} r={2.2} fill="#0284c7" />
                ))}

                {/* current price marker */}
                <line
                  x1={xTo(price)} y1={PAD_T} x2={xTo(price)} y2={H - PAD_B}
                  stroke="#0ea5e9" strokeDasharray="6 4" strokeWidth={1.5}
                />
                <text x={xTo(price) + 6} y={PAD_T + 14} fontSize="11" fill="#0ea5e9">
                  Price ${price.toFixed(2)}
                </text>

                {/* breakeven marker (if any) */}
                {points.breakeven != null && (
                  <>
                    <line
                      x1={xTo(points.breakeven)} y1={PAD_T}
                      x2={xTo(points.breakeven)} y2={H - PAD_B}
                      stroke="#34d399" strokeDasharray="2 3" strokeWidth={1.5}
                    />
                    <text x={xTo(points.breakeven) + 6} y={PAD_T + 28} fontSize="11" fill="#059669">
                      Breakeven ${Number(points.breakeven).toFixed(2)}
                    </text>
                  </>
                )}

                {/* hover capture area */}
                <rect
                  x={PAD_L} y={PAD_T} width={W - PAD_L - PAD_R} height={H - PAD_T - PAD_B}
                  fill="transparent"
                  onMouseMove={(e) => {
                    const bbox = (e.target as SVGRectElement).getBoundingClientRect();
                    const mx = e.clientX - bbox.left;
                    const rx = mx - PAD_L;
                    const frac = clamp(rx / (W - PAD_L - PAD_R), 0, 1);
                    const s = minP + frac * (maxP - minP);
                    // nearest idx
                    let idx = 0, best = Infinity;
                    for (let i = 0; i < points.xs.length; i++) {
                      const d = Math.abs(points.xs[i] - s);
                      if (d < best) { best = d; idx = i; }
                    }
                    setHover({ s: points.xs[idx], pl: points.ys[idx] });
                  }}
                  onMouseLeave={() => setHover(null)}
                />

                {/* hover tooltip */}
                {hover && (
                  <>
                    <line
                      x1={xTo(hover.s)} y1={PAD_T} x2={xTo(hover.s)} y2={H - PAD_B}
                      stroke="#94a3b8" strokeDasharray="4 4"
                    />
                    <circle cx={xTo(hover.s)} cy={yTo(hover.pl)} r={3.4} fill="#0ea5e9" />
                    <g transform={`translate(${Math.min(xTo(hover.s) + 10, W - PAD_R - 150)}, ${PAD_T + 10})`}>
                      <rect width="145" height="44" rx="6" fill="#111827" opacity="0.9" />
                      <text x="10" y="18" fontSize="12" fill="#f9fafb">S: ${hover.s.toFixed(2)}</text>
                      <text x="10" y="34" fontSize="12" fill="#f9fafb">P/L: ${money2(hover.pl)}</text>
                    </g>
                  </>
                )}
              </svg>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
