'use client';

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { 
  TrendingUp, 
  TrendingDown, 
  DollarSign, 
  Activity, 
  Target,
  AlertTriangle,
  Clock,
  BarChart3
} from 'lucide-react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, AreaChart, Area } from 'recharts';

// Mock data for charts
const portfolioData = [
  { date: '2024-01', value: 10000 },
  { date: '2024-02', value: 10500 },
  { date: '2024-03', value: 9800 },
  { date: '2024-04', value: 11200 },
  { date: '2024-05', value: 10900 },
  { date: '2024-06', value: 12100 },
  { date: '2024-07', value: 11800 },
  { date: '2024-08', value: 13200 },
];

const recentTrades = [
  { id: 1, symbol: 'AAPL', strategy: 'Bull Call Spread', pnl: 245, status: 'closed', date: '2024-08-20' },
  { id: 2, symbol: 'TSLA', strategy: 'Iron Condor', pnl: -120, status: 'open', date: '2024-08-19' },
  { id: 3, symbol: 'MSFT', strategy: 'Covered Call', pnl: 180, status: 'closed', date: '2024-08-18' },
  { id: 4, symbol: 'GOOGL', strategy: 'Long Straddle', pnl: 320, status: 'open', date: '2024-08-17' },
];

const watchlist = [
  { symbol: 'AAPL', price: 185.35, change: 2.45, changePercent: 1.34, iv: 28.5 },
  { symbol: 'TSLA', price: 242.68, change: -5.12, changePercent: -2.07, iv: 45.2 },
  { symbol: 'MSFT', price: 428.90, change: 8.23, changePercent: 1.96, iv: 22.1 },
  { symbol: 'GOOGL', price: 165.42, change: -1.85, changePercent: -1.11, iv: 31.8 },
];

export default function Dashboard() {
  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Dashboard</h1>
          <p className="text-muted-foreground">Overview of your trading performance and positions</p>
        </div>
        <div className="flex items-center gap-2">
          <Badge variant="outline" className="text-primary border-primary">
            <Activity className="w-3 h-3 mr-1" />
            Live Market
          </Badge>
        </div>
      </div>

      {/* Key Metrics Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <Card className="trading-card">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Portfolio Value</CardTitle>
            <DollarSign className="h-4 w-4 text-primary" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-foreground">$13,247</div>
            <div className="flex items-center text-sm">
              <TrendingUp className="w-3 h-3 mr-1 text-green-400" />
              <span className="profit-text">+8.2% ($1,005)</span>
            </div>
          </CardContent>
        </Card>

        <Card className="trading-card">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Today's P&L</CardTitle>
            <Activity className="h-4 w-4 text-primary" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-foreground">+$245</div>
            <div className="flex items-center text-sm">
              <TrendingUp className="w-3 h-3 mr-1 text-green-400" />
              <span className="profit-text">+1.9%</span>
            </div>
          </CardContent>
        </Card>

        <Card className="trading-card">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Open Positions</CardTitle>
            <Target className="h-4 w-4 text-primary" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-foreground">7</div>
            <div className="flex items-center text-sm">
              <span className="text-muted-foreground">$2,450 at risk</span>
            </div>
          </CardContent>
        </Card>

        <Card className="trading-card">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Win Rate</CardTitle>
            <BarChart3 className="h-4 w-4 text-primary" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-foreground">68%</div>
            <div className="flex items-center text-sm">
              <span className="text-muted-foreground">Last 30 days</span>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Charts and Tables Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Portfolio Performance Chart */}
        <Card className="trading-card">
          <CardHeader>
            <CardTitle className="text-foreground">Portfolio Performance</CardTitle>
            <CardDescription>Your portfolio value over time</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="h-80">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={portfolioData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border-color)" />
                  <XAxis 
                    dataKey="date" 
                    stroke="var(--text-muted)"
                    fontSize={12}
                  />
                  <YAxis 
                    stroke="var(--text-muted)"
                    fontSize={12}
                    tickFormatter={(value) => `$${(value / 1000).toFixed(0)}k`}
                  />
                  <Tooltip 
                    contentStyle={{
                      backgroundColor: 'var(--bg-secondary)',
                      border: '1px solid var(--border-color)',
                      borderRadius: '8px',
                      color: 'var(--text-primary)'
                    }}
                    formatter={(value) => [`$${value.toLocaleString()}`, 'Portfolio Value']}
                  />
                  <Area 
                    type="monotone" 
                    dataKey="value" 
                    stroke="var(--accent-primary)" 
                    fill="var(--accent-primary)"
                    fillOpacity={0.1}
                    strokeWidth={2}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        {/* Watchlist */}
        <Card className="trading-card">
          <CardHeader>
            <CardTitle className="text-foreground">Watchlist</CardTitle>
            <CardDescription>Stocks you're monitoring</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {watchlist.map((stock) => (
                <div key={stock.symbol} className="flex items-center justify-between p-3 rounded-lg bg-secondary/50">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 bg-primary/10 rounded-full flex items-center justify-center">
                      <span className="text-xs font-semibold text-primary">{stock.symbol.charAt(0)}</span>
                    </div>
                    <div>
                      <div className="font-semibold text-foreground">{stock.symbol}</div>
                      <div className="text-xs text-muted-foreground">IV: {stock.iv}%</div>
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="font-semibold text-foreground">${stock.price}</div>
                    <div className={`text-xs flex items-center ${stock.change >= 0 ? 'profit-text' : 'loss-text'}`}>
                      {stock.change >= 0 ? (
                        <TrendingUp className="w-3 h-3 mr-1" />
                      ) : (
                        <TrendingDown className="w-3 h-3 mr-1" />
                      )}
                      {stock.change >= 0 ? '+' : ''}{stock.change} ({stock.changePercent >= 0 ? '+' : ''}{stock.changePercent}%)
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Recent Trades */}
      <Card className="trading-card">
        <CardHeader>
          <CardTitle className="text-foreground">Recent Trades</CardTitle>
          <CardDescription>Your latest trading activity</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {recentTrades.map((trade) => (
              <div key={trade.id} className="flex items-center justify-between p-4 rounded-lg bg-secondary/30 border border-border">
                <div className="flex items-center gap-4">
                  <div className="w-10 h-10 bg-primary/10 rounded-lg flex items-center justify-center">
                    <span className="font-semibold text-primary">{trade.symbol}</span>
                  </div>
                  <div>
                    <div className="font-semibold text-foreground">{trade.strategy}</div>
                    <div className="text-sm text-muted-foreground">{trade.date}</div>
                  </div>
                </div>
                <div className="flex items-center gap-4">
                  <Badge variant={trade.status === 'open' ? 'default' : 'secondary'}>
                    {trade.status === 'open' ? (
                      <>
                        <Clock className="w-3 h-3 mr-1" />
                        Open
                      </>
                    ) : (
                      'Closed'
                    )}
                  </Badge>
                  <div className={`font-semibold ${trade.pnl >= 0 ? 'profit-text' : 'loss-text'}`}>
                    {trade.pnl >= 0 ? '+' : ''}${trade.pnl}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}