'use client';

import { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Progress } from '@/components/ui/progress';
import { 
  TrendingUp, 
  Play, 
  BarChart3, 
  Calendar,
  DollarSign,
  Target,
  AlertTriangle,
  Activity,
  Download,
  Settings
} from 'lucide-react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, AreaChart, Area, BarChart, Bar } from 'recharts';

interface BacktestConfig {
  strategy: string;
  symbol: string;
  startDate: string;
  endDate: string;
  initialCapital: number;
  commission: number;
  slippage: number;
}

interface BacktestResults {
  totalReturn: number;
  annualizedReturn: number;
  maxDrawdown: number;
  sharpeRatio: number;
  winRate: number;
  profitFactor: number;
  totalTrades: number;
  avgWin: number;
  avgLoss: number;
  largestWin: number;
  largestLoss: number;
}

// Mock backtest data
const equityCurveData = [
  { date: '2024-01', equity: 10000, drawdown: 0 },
  { date: '2024-02', equity: 10500, drawdown: -2.1 },
  { date: '2024-03', equity: 9800, drawdown: -6.7 },
  { date: '2024-04', equity: 11200, drawdown: 0 },
  { date: '2024-05', equity: 10900, drawdown: -2.7 },
  { date: '2024-06', equity: 12100, drawdown: 0 },
  { date: '2024-07', equity: 11800, drawdown: -2.5 },
  { date: '2024-08', equity: 13200, drawdown: 0 },
];

const monthlyReturns = [
  { month: 'Jan', return: 5.0 },
  { month: 'Feb', return: -6.7 },
  { month: 'Mar', return: 14.3 },
  { month: 'Apr', return: -2.7 },
  { month: 'May', return: 11.0 },
  { month: 'Jun', return: -2.5 },
  { month: 'Jul', return: 11.9 },
  { month: 'Aug', return: 8.2 },
];

const tradeHistory = [
  { id: 1, date: '2024-08-20', symbol: 'AAPL', strategy: 'Bull Call Spread', pnl: 245, duration: 5 },
  { id: 2, date: '2024-08-15', symbol: 'TSLA', strategy: 'Iron Condor', pnl: -120, duration: 12 },
  { id: 3, date: '2024-08-10', symbol: 'MSFT', strategy: 'Covered Call', pnl: 180, duration: 8 },
  { id: 4, date: '2024-08-05', symbol: 'GOOGL', strategy: 'Long Straddle', pnl: 320, duration: 15 },
  { id: 5, date: '2024-07-28', symbol: 'AAPL', strategy: 'Bull Call Spread', pnl: -85, duration: 7 },
];

export default function Backtesting() {
  const [config, setConfig] = useState<BacktestConfig>({
    strategy: 'bull_call_spread',
    symbol: 'AAPL',
    startDate: '2024-01-01',
    endDate: '2024-08-23',
    initialCapital: 10000,
    commission: 1.0,
    slippage: 0.01
  });

  const [isRunning, setIsRunning] = useState(false);
  const [progress, setProgress] = useState(0);
  const [results, setResults] = useState<BacktestResults>({
    totalReturn: 32.0,
    annualizedReturn: 48.5,
    maxDrawdown: -6.7,
    sharpeRatio: 1.85,
    winRate: 68.4,
    profitFactor: 2.34,
    totalTrades: 47,
    avgWin: 185,
    avgLoss: -95,
    largestWin: 520,
    largestLoss: -280
  });

  const runBacktest = async () => {
    setIsRunning(true);
    setProgress(0);

    // Simulate backtest progress
    const interval = setInterval(() => {
      setProgress(prev => {
        if (prev >= 100) {
          clearInterval(interval);
          setIsRunning(false);
          return 100;
        }
        return prev + 10;
      });
    }, 200);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Backtesting</h1>
          <p className="text-muted-foreground">Test your strategies against historical market data</p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" className="gap-2">
            <Download className="w-4 h-4" />
            Export Results
          </Button>
          <Button 
            onClick={runBacktest} 
            disabled={isRunning}
            className="trading-button-primary gap-2"
          >
            <Play className="w-4 h-4" />
            {isRunning ? 'Running...' : 'Run Backtest'}
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        {/* Configuration Panel */}
        <div className="lg:col-span-1 space-y-6">
          <Card className="trading-card">
            <CardHeader>
              <CardTitle className="text-foreground">Backtest Configuration</CardTitle>
              <CardDescription>Set up your backtest parameters</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="strategy">Strategy</Label>
                <Select value={config.strategy} onValueChange={(value) => setConfig(prev => ({...prev, strategy: value}))}>
                  <SelectTrigger className="trading-input">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="bull_call_spread">Bull Call Spread</SelectItem>
                    <SelectItem value="iron_condor">Iron Condor</SelectItem>
                    <SelectItem value="covered_call">Covered Call</SelectItem>
                    <SelectItem value="long_straddle">Long Straddle</SelectItem>
                    <SelectItem value="butterfly">Butterfly</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="symbol">Symbol</Label>
                <Input
                  id="symbol"
                  value={config.symbol}
                  onChange={(e) => setConfig(prev => ({...prev, symbol: e.target.value.toUpperCase()}))}
                  className="trading-input"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div className="space-y-2">
                  <Label htmlFor="startDate">Start Date</Label>
                  <Input
                    id="startDate"
                    type="date"
                    value={config.startDate}
                    onChange={(e) => setConfig(prev => ({...prev, startDate: e.target.value}))}
                    className="trading-input"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="endDate">End Date</Label>
                  <Input
                    id="endDate"
                    type="date"
                    value={config.endDate}
                    onChange={(e) => setConfig(prev => ({...prev, endDate: e.target.value}))}
                    className="trading-input"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="initialCapital">Initial Capital</Label>
                <Input
                  id="initialCapital"
                  type="number"
                  value={config.initialCapital}
                  onChange={(e) => setConfig(prev => ({...prev, initialCapital: parseFloat(e.target.value)}))}
                  className="trading-input"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div className="space-y-2">
                  <Label htmlFor="commission">Commission</Label>
                  <Input
                    id="commission"
                    type="number"
                    step="0.01"
                    value={config.commission}
                    onChange={(e) => setConfig(prev => ({...prev, commission: parseFloat(e.target.value)}))}
                    className="trading-input"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="slippage">Slippage %</Label>
                  <Input
                    id="slippage"
                    type="number"
                    step="0.001"
                    value={config.slippage}
                    onChange={(e) => setConfig(prev => ({...prev, slippage: parseFloat(e.target.value)}))}
                    className="trading-input"
                  />
                </div>
              </div>

              {isRunning && (
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-muted-foreground">Progress</span>
                    <span className="text-foreground">{progress}%</span>
                  </div>
                  <Progress value={progress} className="w-full" />
                </div>
              )}
            </CardContent>
          </Card>

          {/* Quick Stats */}
          <Card className="trading-card">
            <CardHeader>
              <CardTitle className="text-foreground">Quick Stats</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-sm text-muted-foreground">Period</span>
                <span className="text-sm font-medium text-foreground">8 months</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm text-muted-foreground">Total Trades</span>
                <span className="text-sm font-medium text-foreground">{results.totalTrades}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm text-muted-foreground">Win Rate</span>
                <span className="text-sm font-medium profit-text">{results.winRate}%</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm text-muted-foreground">Profit Factor</span>
                <span className="text-sm font-medium text-foreground">{results.profitFactor}</span>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Results Panel */}
        <div className="lg:col-span-3 space-y-6">
          {/* Performance Metrics */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <Card className="trading-card">
              <CardContent className="p-4">
                <div className="flex items-center gap-2">
                  <TrendingUp className="w-4 h-4 text-green-400" />
                  <span className="text-sm text-muted-foreground">Total Return</span>
                </div>
                <div className="text-2xl font-bold profit-text">
                  {results.totalReturn}%
                </div>
                <div className="text-xs text-muted-foreground">
                  ${(config.initialCapital * (1 + results.totalReturn / 100)).toLocaleString()}
                </div>
              </CardContent>
            </Card>

            <Card className="trading-card">
              <CardContent className="p-4">
                <div className="flex items-center gap-2">
                  <BarChart3 className="w-4 h-4 text-primary" />
                  <span className="text-sm text-muted-foreground">Sharpe Ratio</span>
                </div>
                <div className="text-2xl font-bold text-foreground">
                  {results.sharpeRatio}
                </div>
                <div className="text-xs text-muted-foreground">
                  Risk-adjusted return
                </div>
              </CardContent>
            </Card>

            <Card className="trading-card">
              <CardContent className="p-4">
                <div className="flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 text-red-400" />
                  <span className="text-sm text-muted-foreground">Max Drawdown</span>
                </div>
                <div className="text-2xl font-bold loss-text">
                  {results.maxDrawdown}%
                </div>
                <div className="text-xs text-muted-foreground">
                  Largest peak-to-trough decline
                </div>
              </CardContent>
            </Card>

            <Card className="trading-card">
              <CardContent className="p-4">
                <div className="flex items-center gap-2">
                  <Target className="w-4 h-4 text-primary" />
                  <span className="text-sm text-muted-foreground">Win Rate</span>
                </div>
                <div className="text-2xl font-bold text-foreground">
                  {results.winRate}%
                </div>
                <div className="text-xs text-muted-foreground">
                  {Math.round(results.totalTrades * results.winRate / 100)} winning trades
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Charts */}
          <Tabs defaultValue="equity" className="space-y-4">
            <TabsList className="grid w-full grid-cols-3">
              <TabsTrigger value="equity">Equity Curve</TabsTrigger>
              <TabsTrigger value="drawdown">Drawdown</TabsTrigger>
              <TabsTrigger value="returns">Monthly Returns</TabsTrigger>
            </TabsList>

            <TabsContent value="equity" className="space-y-4">
              <Card className="trading-card">
                <CardHeader>
                  <CardTitle className="text-foreground">Equity Curve</CardTitle>
                  <CardDescription>Portfolio value over time</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="h-80">
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={equityCurveData}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                        <XAxis dataKey="date" stroke="#8892b0" />
                        <YAxis stroke="#8892b0" />
                        <Tooltip 
                          contentStyle={{ 
                            backgroundColor: '#1a1f2e', 
                            border: '1px solid #334155',
                            borderRadius: '8px'
                          }}
                        />
                        <Area 
                          type="monotone" 
                          dataKey="equity" 
                          stroke="#00d4aa" 
                          fill="#00d4aa" 
                          fillOpacity={0.1}
                        />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="drawdown" className="space-y-4">
              <Card className="trading-card">
                <CardHeader>
                  <CardTitle className="text-foreground">Drawdown Analysis</CardTitle>
                  <CardDescription>Peak-to-trough declines over time</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="h-80">
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={equityCurveData}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                        <XAxis dataKey="date" stroke="#8892b0" />
                        <YAxis stroke="#8892b0" />
                        <Tooltip 
                          contentStyle={{ 
                            backgroundColor: '#1a1f2e', 
                            border: '1px solid #334155',
                            borderRadius: '8px'
                          }}
                        />
                        <Area 
                          type="monotone" 
                          dataKey="drawdown" 
                          stroke="#ef4444" 
                          fill="#ef4444" 
                          fillOpacity={0.2}
                        />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="returns" className="space-y-4">
              <Card className="trading-card">
                <CardHeader>
                  <CardTitle className="text-foreground">Monthly Returns</CardTitle>
                  <CardDescription>Month-by-month performance breakdown</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="h-80">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={monthlyReturns}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                        <XAxis dataKey="month" stroke="#8892b0" />
                        <YAxis stroke="#8892b0" />
                        <Tooltip 
                          contentStyle={{ 
                            backgroundColor: '#1a1f2e', 
                            border: '1px solid #334155',
                            borderRadius: '8px'
                          }}
                        />
                        <Bar
                          dataKey="return"
                          fill="#00d4aa"
                        />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>

          {/* Trade History */}
          <Card className="trading-card">
            <CardHeader>
              <CardTitle className="text-foreground">Trade History</CardTitle>
              <CardDescription>Detailed breakdown of individual trades</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {tradeHistory.map((trade) => (
                  <div key={trade.id} className="flex items-center justify-between p-3 rounded-lg bg-secondary/30 border border-border">
                    <div className="flex items-center gap-4">
                      <div className="text-sm font-medium text-foreground">
                        {trade.date}
                      </div>
                      <Badge variant="outline">
                        {trade.symbol}
                      </Badge>
                      <div className="text-sm text-muted-foreground">
                        {trade.strategy}
                      </div>
                    </div>
                    <div className="flex items-center gap-4">
                      <div className="text-sm text-muted-foreground">
                        {trade.duration} days
                      </div>
                      <div className={`text-sm font-semibold ${trade.pnl > 0 ? 'profit-text' : 'loss-text'}`}>
                        {trade.pnl > 0 ? '+' : ''}${trade.pnl}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}