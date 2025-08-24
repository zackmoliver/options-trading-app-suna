'use client';

import { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { 
  Calculator, 
  TrendingUp, 
  TrendingDown, 
  Target,
  AlertCircle,
  Info,
  DollarSign,
  Percent
} from 'lucide-react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, ReferenceLine } from 'recharts';

interface AnalysisState {
  symbol: string;
  strategy: string;
  currentPrice: number;
  strike1: number;
  strike2: number;
  premium1: number;
  premium2: number;
  quantity: number;
  daysToExpiration: number;
}

export default function Analyzer() {
  const [analysis, setAnalysis] = useState<AnalysisState>({
    symbol: 'AAPL',
    strategy: 'long_call',
    currentPrice: 185.35,
    strike1: 190,
    strike2: 200,
    premium1: 3.50,
    premium2: 1.25,
    quantity: 1,
    daysToExpiration: 30
  });

  // Generate payoff data
  const generatePayoffData = () => {
    const data = [];
    const minPrice = analysis.currentPrice * 0.8;
    const maxPrice = analysis.currentPrice * 1.2;
    const step = (maxPrice - minPrice) / 50;

    for (let price = minPrice; price <= maxPrice; price += step) {
      let payoff = 0;
      
      switch (analysis.strategy) {
        case 'long_call':
          payoff = Math.max(price - analysis.strike1, 0) - analysis.premium1;
          break;
        case 'long_put':
          payoff = Math.max(analysis.strike1 - price, 0) - analysis.premium1;
          break;
        case 'bull_call_spread':
          payoff = Math.max(price - analysis.strike1, 0) - Math.max(price - analysis.strike2, 0) - (analysis.premium1 - analysis.premium2);
          break;
        case 'iron_condor':
          const callSpread = Math.max(price - analysis.strike1, 0) - Math.max(price - analysis.strike2, 0);
          const putSpread = Math.max(analysis.strike1 - 10 - price, 0) - Math.max(analysis.strike2 - 10 - price, 0);
          payoff = -callSpread - putSpread + (analysis.premium1 + analysis.premium2);
          break;
      }
      
      payoff *= analysis.quantity * 100; // Contract multiplier
      
      data.push({
        price: Math.round(price * 100) / 100,
        payoff: Math.round(payoff * 100) / 100
      });
    }
    
    return data;
  };

  const payoffData = generatePayoffData();
  const maxProfit = Math.max(...payoffData.map(d => d.payoff));
  const maxLoss = Math.min(...payoffData.map(d => d.payoff));
  const breakeven = payoffData.find(d => Math.abs(d.payoff) < 5)?.price || 0;

  const strategies = [
    { value: 'long_call', label: 'Long Call' },
    { value: 'long_put', label: 'Long Put' },
    { value: 'bull_call_spread', label: 'Bull Call Spread' },
    { value: 'bear_put_spread', label: 'Bear Put Spread' },
    { value: 'iron_condor', label: 'Iron Condor' },
    { value: 'straddle', label: 'Long Straddle' },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Options Analyzer</h1>
          <p className="text-muted-foreground">Analyze options strategies with real-time payoff diagrams</p>
        </div>
        <Badge variant="outline" className="text-primary border-primary">
          <Calculator className="w-3 h-3 mr-1" />
          Live Analysis
        </Badge>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Strategy Configuration */}
        <Card className="trading-card lg:col-span-1">
          <CardHeader>
            <CardTitle className="text-foreground">Strategy Setup</CardTitle>
            <CardDescription>Configure your options strategy parameters</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="symbol">Symbol</Label>
              <Input
                id="symbol"
                value={analysis.symbol}
                onChange={(e) => setAnalysis({...analysis, symbol: e.target.value.toUpperCase()})}
                className="trading-input"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="strategy">Strategy</Label>
              <Select value={analysis.strategy} onValueChange={(value) => setAnalysis({...analysis, strategy: value})}>
                <SelectTrigger className="trading-input">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {strategies.map((strategy) => (
                    <SelectItem key={strategy.value} value={strategy.value}>
                      {strategy.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="currentPrice">Current Price</Label>
              <Input
                id="currentPrice"
                type="number"
                step="0.01"
                value={analysis.currentPrice}
                onChange={(e) => setAnalysis({...analysis, currentPrice: parseFloat(e.target.value) || 0})}
                className="trading-input"
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div className="space-y-2">
                <Label htmlFor="strike1">Strike 1</Label>
                <Input
                  id="strike1"
                  type="number"
                  step="0.50"
                  value={analysis.strike1}
                  onChange={(e) => setAnalysis({...analysis, strike1: parseFloat(e.target.value) || 0})}
                  className="trading-input"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="premium1">Premium 1</Label>
                <Input
                  id="premium1"
                  type="number"
                  step="0.01"
                  value={analysis.premium1}
                  onChange={(e) => setAnalysis({...analysis, premium1: parseFloat(e.target.value) || 0})}
                  className="trading-input"
                />
              </div>
            </div>

            {(analysis.strategy.includes('spread') || analysis.strategy.includes('condor')) && (
              <div className="grid grid-cols-2 gap-2">
                <div className="space-y-2">
                  <Label htmlFor="strike2">Strike 2</Label>
                  <Input
                    id="strike2"
                    type="number"
                    step="0.50"
                    value={analysis.strike2}
                    onChange={(e) => setAnalysis({...analysis, strike2: parseFloat(e.target.value) || 0})}
                    className="trading-input"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="premium2">Premium 2</Label>
                  <Input
                    id="premium2"
                    type="number"
                    step="0.01"
                    value={analysis.premium2}
                    onChange={(e) => setAnalysis({...analysis, premium2: parseFloat(e.target.value) || 0})}
                    className="trading-input"
                  />
                </div>
              </div>
            )}

            <div className="grid grid-cols-2 gap-2">
              <div className="space-y-2">
                <Label htmlFor="quantity">Quantity</Label>
                <Input
                  id="quantity"
                  type="number"
                  min="1"
                  value={analysis.quantity}
                  onChange={(e) => setAnalysis({...analysis, quantity: parseInt(e.target.value) || 1})}
                  className="trading-input"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="dte">Days to Exp.</Label>
                <Input
                  id="dte"
                  type="number"
                  min="1"
                  value={analysis.daysToExpiration}
                  onChange={(e) => setAnalysis({...analysis, daysToExpiration: parseInt(e.target.value) || 1})}
                  className="trading-input"
                />
              </div>
            </div>

            <Button className="w-full trading-button-primary">
              <Calculator className="w-4 h-4 mr-2" />
              Analyze Strategy
            </Button>
          </CardContent>
        </Card>

        {/* Payoff Diagram and Analysis */}
        <div className="lg:col-span-2 space-y-6">
          {/* Key Metrics */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Card className="trading-card">
              <CardContent className="p-4">
                <div className="flex items-center gap-2">
                  <TrendingUp className="w-4 h-4 text-green-400" />
                  <span className="text-sm text-muted-foreground">Max Profit</span>
                </div>
                <div className="text-xl font-bold profit-text">
                  {maxProfit === Infinity ? 'Unlimited' : `$${maxProfit.toLocaleString()}`}
                </div>
              </CardContent>
            </Card>

            <Card className="trading-card">
              <CardContent className="p-4">
                <div className="flex items-center gap-2">
                  <TrendingDown className="w-4 h-4 text-red-400" />
                  <span className="text-sm text-muted-foreground">Max Loss</span>
                </div>
                <div className="text-xl font-bold loss-text">
                  ${Math.abs(maxLoss).toLocaleString()}
                </div>
              </CardContent>
            </Card>

            <Card className="trading-card">
              <CardContent className="p-4">
                <div className="flex items-center gap-2">
                  <Target className="w-4 h-4 text-primary" />
                  <span className="text-sm text-muted-foreground">Breakeven</span>
                </div>
                <div className="text-xl font-bold text-foreground">
                  ${breakeven.toFixed(2)}
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Payoff Diagram */}
          <Card className="trading-card">
            <CardHeader>
              <CardTitle className="text-foreground">Payoff Diagram</CardTitle>
              <CardDescription>
                Profit/Loss at expiration for {analysis.symbol} {strategies.find(s => s.value === analysis.strategy)?.label}
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="h-80">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={payoffData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--border-color)" />
                    <XAxis 
                      dataKey="price" 
                      stroke="var(--text-muted)"
                      fontSize={12}
                      tickFormatter={(value) => `$${value}`}
                    />
                    <YAxis 
                      stroke="var(--text-muted)"
                      fontSize={12}
                      tickFormatter={(value) => `$${value}`}
                    />
                    <Tooltip 
                      contentStyle={{
                        backgroundColor: 'var(--bg-secondary)',
                        border: '1px solid var(--border-color)',
                        borderRadius: '8px',
                        color: 'var(--text-primary)'
                      }}
                      formatter={(value, name) => [`$${value}`, 'P&L']}
                      labelFormatter={(value) => `Stock Price: $${value}`}
                    />
                    <ReferenceLine y={0} stroke="var(--text-muted)" strokeDasharray="2 2" />
                    <ReferenceLine x={analysis.currentPrice} stroke="var(--accent-primary)" strokeDasharray="2 2" />
                    <Line 
                      type="monotone" 
                      dataKey="payoff" 
                      stroke="var(--accent-primary)" 
                      strokeWidth={3}
                      dot={false}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>

          {/* Greeks and Risk Metrics */}
          <Card className="trading-card">
            <CardHeader>
              <CardTitle className="text-foreground">Greeks & Risk Metrics</CardTitle>
              <CardDescription>Sensitivity analysis for your position</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div className="text-center p-3 rounded-lg bg-secondary/30">
                  <div className="text-sm text-muted-foreground">Delta</div>
                  <div className="text-lg font-semibold text-foreground">0.65</div>
                </div>
                <div className="text-center p-3 rounded-lg bg-secondary/30">
                  <div className="text-sm text-muted-foreground">Gamma</div>
                  <div className="text-lg font-semibold text-foreground">0.08</div>
                </div>
                <div className="text-center p-3 rounded-lg bg-secondary/30">
                  <div className="text-sm text-muted-foreground">Theta</div>
                  <div className="text-lg font-semibold text-foreground">-0.12</div>
                </div>
                <div className="text-center p-3 rounded-lg bg-secondary/30">
                  <div className="text-sm text-muted-foreground">Vega</div>
                  <div className="text-lg font-semibold text-foreground">0.23</div>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}