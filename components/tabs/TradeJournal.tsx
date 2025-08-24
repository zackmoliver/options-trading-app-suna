'use client';

import { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { 
  BookOpen, 
  Plus, 
  Edit, 
  Trash2, 
  Filter,
  Download,
  Upload,
  Calendar,
  DollarSign,
  TrendingUp,
  TrendingDown,
  Target,
  Clock
} from 'lucide-react';

interface TradeEntry {
  id: string;
  date: string;
  symbol: string;
  strategy: string;
  action: 'open' | 'close';
  quantity: number;
  price: number;
  premium: number;
  pnl?: number;
  status: 'open' | 'closed' | 'expired';
  notes: string;
  tags: string[];
  entryReason: string;
  exitReason?: string;
  lessons?: string;
  rating: number; // 1-5 stars
}

const mockTrades: TradeEntry[] = [
  {
    id: '1',
    date: '2024-08-20',
    symbol: 'AAPL',
    strategy: 'Bull Call Spread',
    action: 'close',
    quantity: 1,
    price: 185.35,
    premium: 3.10,
    pnl: 245,
    status: 'closed',
    notes: 'Strong earnings beat, IV crush worked in our favor',
    tags: ['earnings', 'high-confidence'],
    entryReason: 'Expected earnings beat with IV crush opportunity',
    exitReason: 'Target profit reached at 50% max profit',
    lessons: 'IV crush strategies work well around earnings',
    rating: 5
  },
  {
    id: '2',
    date: '2024-08-19',
    symbol: 'TSLA',
    strategy: 'Iron Condor',
    action: 'open',
    quantity: 2,
    price: 242.68,
    premium: 2.40,
    status: 'open',
    notes: 'High IV environment, expecting sideways movement',
    tags: ['high-iv', 'neutral'],
    entryReason: 'High implied volatility with expected range-bound movement',
    rating: 4
  },
  {
    id: '3',
    date: '2024-08-18',
    symbol: 'MSFT',
    strategy: 'Covered Call',
    action: 'close',
    quantity: 1,
    price: 428.90,
    premium: 1.85,
    pnl: 180,
    status: 'closed',
    notes: 'Collected premium on existing stock position',
    tags: ['income', 'conservative'],
    entryReason: 'Generate income on existing stock position',
    exitReason: 'Option expired worthless',
    lessons: 'Covered calls work well in sideways markets',
    rating: 4
  }
];

export default function TradeJournal() {
  const [trades, setTrades] = useState<TradeEntry[]>(mockTrades);
  const [selectedTrade, setSelectedTrade] = useState<TradeEntry | null>(null);
  const [isAddingTrade, setIsAddingTrade] = useState(false);
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [filterSymbol, setFilterSymbol] = useState<string>('');

  const [newTrade, setNewTrade] = useState<Partial<TradeEntry>>({
    date: new Date().toISOString().split('T')[0],
    symbol: '',
    strategy: '',
    action: 'open',
    quantity: 1,
    price: 0,
    premium: 0,
    status: 'open',
    notes: '',
    tags: [],
    entryReason: '',
    rating: 3
  });

  const filteredTrades = trades.filter(trade => {
    if (filterStatus !== 'all' && trade.status !== filterStatus) return false;
    if (filterSymbol && !trade.symbol.toLowerCase().includes(filterSymbol.toLowerCase())) return false;
    return true;
  });

  const totalPnL = trades.reduce((sum, trade) => sum + (trade.pnl || 0), 0);
  const winningTrades = trades.filter(trade => (trade.pnl || 0) > 0).length;
  const totalTrades = trades.filter(trade => trade.pnl !== undefined).length;
  const winRate = totalTrades > 0 ? (winningTrades / totalTrades) * 100 : 0;

  const addTrade = () => {
    if (newTrade.symbol && newTrade.strategy) {
      const trade: TradeEntry = {
        id: Date.now().toString(),
        date: newTrade.date || new Date().toISOString().split('T')[0],
        symbol: newTrade.symbol.toUpperCase(),
        strategy: newTrade.strategy,
        action: newTrade.action || 'open',
        quantity: newTrade.quantity || 1,
        price: newTrade.price || 0,
        premium: newTrade.premium || 0,
        status: newTrade.status || 'open',
        notes: newTrade.notes || '',
        tags: newTrade.tags || [],
        entryReason: newTrade.entryReason || '',
        rating: newTrade.rating || 3
      };
      
      setTrades(prev => [trade, ...prev]);
      setNewTrade({
        date: new Date().toISOString().split('T')[0],
        symbol: '',
        strategy: '',
        action: 'open',
        quantity: 1,
        price: 0,
        premium: 0,
        status: 'open',
        notes: '',
        tags: [],
        entryReason: '',
        rating: 3
      });
      setIsAddingTrade(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Trade Journal</h1>
          <p className="text-muted-foreground">Track and analyze your trading performance</p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" className="gap-2">
            <Upload className="w-4 h-4" />
            Import
          </Button>
          <Button variant="outline" className="gap-2">
            <Download className="w-4 h-4" />
            Export
          </Button>
          <Dialog open={isAddingTrade} onOpenChange={setIsAddingTrade}>
            <DialogTrigger asChild>
              <Button className="trading-button-primary gap-2">
                <Plus className="w-4 h-4" />
                Add Trade
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-2xl">
              <DialogHeader>
                <DialogTitle>Add New Trade</DialogTitle>
                <DialogDescription>
                  Record a new trade entry in your journal
                </DialogDescription>
              </DialogHeader>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="date">Date</Label>
                  <Input
                    id="date"
                    type="date"
                    value={newTrade.date}
                    onChange={(e) => setNewTrade(prev => ({...prev, date: e.target.value}))}
                    className="trading-input"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="symbol">Symbol</Label>
                  <Input
                    id="symbol"
                    value={newTrade.symbol}
                    onChange={(e) => setNewTrade(prev => ({...prev, symbol: e.target.value.toUpperCase()}))}
                    className="trading-input"
                    placeholder="AAPL"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="strategy">Strategy</Label>
                  <Select value={newTrade.strategy} onValueChange={(value) => setNewTrade(prev => ({...prev, strategy: value}))}>
                    <SelectTrigger className="trading-input">
                      <SelectValue placeholder="Select strategy" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Long Call">Long Call</SelectItem>
                      <SelectItem value="Long Put">Long Put</SelectItem>
                      <SelectItem value="Bull Call Spread">Bull Call Spread</SelectItem>
                      <SelectItem value="Bear Put Spread">Bear Put Spread</SelectItem>
                      <SelectItem value="Iron Condor">Iron Condor</SelectItem>
                      <SelectItem value="Covered Call">Covered Call</SelectItem>
                      <SelectItem value="Cash Secured Put">Cash Secured Put</SelectItem>
                      <SelectItem value="Long Straddle">Long Straddle</SelectItem>
                      <SelectItem value="Long Strangle">Long Strangle</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="action">Action</Label>
                  <Select value={newTrade.action} onValueChange={(value: 'open' | 'close') => setNewTrade(prev => ({...prev, action: value}))}>
                    <SelectTrigger className="trading-input">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="open">Open Position</SelectItem>
                      <SelectItem value="close">Close Position</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="quantity">Quantity</Label>
                  <Input
                    id="quantity"
                    type="number"
                    value={newTrade.quantity}
                    onChange={(e) => setNewTrade(prev => ({...prev, quantity: parseInt(e.target.value)}))}
                    className="trading-input"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="price">Stock Price</Label>
                  <Input
                    id="price"
                    type="number"
                    step="0.01"
                    value={newTrade.price}
                    onChange={(e) => setNewTrade(prev => ({...prev, price: parseFloat(e.target.value)}))}
                    className="trading-input"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="premium">Premium</Label>
                  <Input
                    id="premium"
                    type="number"
                    step="0.01"
                    value={newTrade.premium}
                    onChange={(e) => setNewTrade(prev => ({...prev, premium: parseFloat(e.target.value)}))}
                    className="trading-input"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="rating">Rating (1-5)</Label>
                  <Select value={newTrade.rating?.toString()} onValueChange={(value) => setNewTrade(prev => ({...prev, rating: parseInt(value)}))}>
                    <SelectTrigger className="trading-input">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="1">1 - Poor</SelectItem>
                      <SelectItem value="2">2 - Below Average</SelectItem>
                      <SelectItem value="3">3 - Average</SelectItem>
                      <SelectItem value="4">4 - Good</SelectItem>
                      <SelectItem value="5">5 - Excellent</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="col-span-2 space-y-2">
                  <Label htmlFor="entryReason">Entry Reason</Label>
                  <Textarea
                    id="entryReason"
                    value={newTrade.entryReason}
                    onChange={(e) => setNewTrade(prev => ({...prev, entryReason: e.target.value}))}
                    className="trading-input"
                    placeholder="Why did you enter this trade?"
                  />
                </div>
                <div className="col-span-2 space-y-2">
                  <Label htmlFor="notes">Notes</Label>
                  <Textarea
                    id="notes"
                    value={newTrade.notes}
                    onChange={(e) => setNewTrade(prev => ({...prev, notes: e.target.value}))}
                    className="trading-input"
                    placeholder="Additional notes about this trade..."
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-4">
                <Button variant="outline" onClick={() => setIsAddingTrade(false)}>
                  Cancel
                </Button>
                <Button onClick={addTrade} className="trading-button-primary">
                  Add Trade
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      {/* Summary Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <Card className="trading-card">
          <CardContent className="p-4">
            <div className="flex items-center gap-2">
              <DollarSign className="w-4 h-4 text-primary" />
              <span className="text-sm text-muted-foreground">Total P&L</span>
            </div>
            <div className={`text-2xl font-bold ${totalPnL >= 0 ? 'profit-text' : 'loss-text'}`}>
              {totalPnL >= 0 ? '+' : ''}${totalPnL}
            </div>
            <div className="text-xs text-muted-foreground">
              Across {trades.length} trades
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
              {winRate.toFixed(1)}%
            </div>
            <div className="text-xs text-muted-foreground">
              {winningTrades} of {totalTrades} trades
            </div>
          </CardContent>
        </Card>

        <Card className="trading-card">
          <CardContent className="p-4">
            <div className="flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-green-400" />
              <span className="text-sm text-muted-foreground">Best Trade</span>
            </div>
            <div className="text-2xl font-bold profit-text">
              +$245
            </div>
            <div className="text-xs text-muted-foreground">
              AAPL Bull Call Spread
            </div>
          </CardContent>
        </Card>

        <Card className="trading-card">
          <CardContent className="p-4">
            <div className="flex items-center gap-2">
              <BookOpen className="w-4 h-4 text-primary" />
              <span className="text-sm text-muted-foreground">Total Trades</span>
            </div>
            <div className="text-2xl font-bold text-foreground">
              {trades.length}
            </div>
            <div className="text-xs text-muted-foreground">
              {trades.filter(t => t.status === 'open').length} open positions
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Filters and Trade List */}
      <Card className="trading-card">
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="text-foreground">Trade History</CardTitle>
              <CardDescription>Detailed record of all your trades</CardDescription>
            </div>
            <div className="flex items-center gap-2">
              <Select value={filterStatus} onValueChange={setFilterStatus}>
                <SelectTrigger className="w-32">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Status</SelectItem>
                  <SelectItem value="open">Open</SelectItem>
                  <SelectItem value="closed">Closed</SelectItem>
                  <SelectItem value="expired">Expired</SelectItem>
                </SelectContent>
              </Select>
              <Input
                placeholder="Filter by symbol..."
                value={filterSymbol}
                onChange={(e) => setFilterSymbol(e.target.value)}
                className="w-40 trading-input"
              />
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {filteredTrades.map((trade) => (
              <div key={trade.id} className="p-4 rounded-lg bg-secondary/30 border border-border hover:bg-secondary/50 transition-colors cursor-pointer"
                   onClick={() => setSelectedTrade(trade)}>
                <div className="flex items-center justify-between">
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
                    <Badge variant={trade.status === 'open' ? 'default' : trade.status === 'closed' ? 'secondary' : 'destructive'}>
                      {trade.status}
                    </Badge>
                    <div className="flex">
                      {[...Array(5)].map((_, i) => (
                        <span key={i} className={`text-xs ${i < trade.rating ? 'text-yellow-400' : 'text-muted-foreground'}`}>
                          ★
                        </span>
                      ))}
                    </div>
                  </div>
                  <div className="flex items-center gap-4">
                    <div className="text-sm text-muted-foreground">
                      {trade.quantity} contracts @ ${trade.premium}
                    </div>
                    {trade.pnl !== undefined && (
                      <div className={`text-sm font-semibold ${trade.pnl >= 0 ? 'profit-text' : 'loss-text'}`}>
                        {trade.pnl >= 0 ? '+' : ''}${trade.pnl}
                      </div>
                    )}
                  </div>
                </div>
                {trade.notes && (
                  <div className="mt-2 text-sm text-muted-foreground">
                    {trade.notes}
                  </div>
                )}
                {trade.tags.length > 0 && (
                  <div className="mt-2 flex gap-1">
                    {trade.tags.map((tag, index) => (
                      <Badge key={index} variant="outline" className="text-xs">
                        {tag}
                      </Badge>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Trade Detail Dialog */}
      {selectedTrade && (
        <Dialog open={!!selectedTrade} onOpenChange={() => setSelectedTrade(null)}>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle>Trade Details - {selectedTrade.symbol}</DialogTitle>
              <DialogDescription>
                {selectedTrade.strategy} • {selectedTrade.date}
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label className="text-sm text-muted-foreground">Symbol</Label>
                  <div className="font-medium text-foreground">{selectedTrade.symbol}</div>
                </div>
                <div>
                  <Label className="text-sm text-muted-foreground">Strategy</Label>
                  <div className="font-medium text-foreground">{selectedTrade.strategy}</div>
                </div>
                <div>
                  <Label className="text-sm text-muted-foreground">Quantity</Label>
                  <div className="font-medium text-foreground">{selectedTrade.quantity} contracts</div>
                </div>
                <div>
                  <Label className="text-sm text-muted-foreground">Premium</Label>
                  <div className="font-medium text-foreground">${selectedTrade.premium}</div>
                </div>
                <div>
                  <Label className="text-sm text-muted-foreground">Stock Price</Label>
                  <div className="font-medium text-foreground">${selectedTrade.price}</div>
                </div>
                <div>
                  <Label className="text-sm text-muted-foreground">Status</Label>
                  <Badge variant={selectedTrade.status === 'open' ? 'default' : 'secondary'}>
                    {selectedTrade.status}
                  </Badge>
                </div>
                {selectedTrade.pnl !== undefined && (
                  <div>
                    <Label className="text-sm text-muted-foreground">P&L</Label>
                    <div className={`font-medium ${selectedTrade.pnl >= 0 ? 'profit-text' : 'loss-text'}`}>
                      {selectedTrade.pnl >= 0 ? '+' : ''}${selectedTrade.pnl}
                    </div>
                  </div>
                )}
                <div>
                  <Label className="text-sm text-muted-foreground">Rating</Label>
                  <div className="flex">
                    {[...Array(5)].map((_, i) => (
                      <span key={i} className={`${i < selectedTrade.rating ? 'text-yellow-400' : 'text-muted-foreground'}`}>
                        ★
                      </span>
                    ))}
                  </div>
                </div>
              </div>
              
              <div>
                <Label className="text-sm text-muted-foreground">Entry Reason</Label>
                <div className="mt-1 p-3 bg-secondary/30 rounded-lg text-sm text-foreground">
                  {selectedTrade.entryReason}
                </div>
              </div>
              
              {selectedTrade.exitReason && (
                <div>
                  <Label className="text-sm text-muted-foreground">Exit Reason</Label>
                  <div className="mt-1 p-3 bg-secondary/30 rounded-lg text-sm text-foreground">
                    {selectedTrade.exitReason}
                  </div>
                </div>
              )}
              
              {selectedTrade.lessons && (
                <div>
                  <Label className="text-sm text-muted-foreground">Lessons Learned</Label>
                  <div className="mt-1 p-3 bg-secondary/30 rounded-lg text-sm text-foreground">
                    {selectedTrade.lessons}
                  </div>
                </div>
              )}
              
              <div>
                <Label className="text-sm text-muted-foreground">Notes</Label>
                <div className="mt-1 p-3 bg-secondary/30 rounded-lg text-sm text-foreground">
                  {selectedTrade.notes}
                </div>
              </div>
              
              {selectedTrade.tags.length > 0 && (
                <div>
                  <Label className="text-sm text-muted-foreground">Tags</Label>
                  <div className="mt-1 flex gap-1">
                    {selectedTrade.tags.map((tag, index) => (
                      <Badge key={index} variant="outline">
                        {tag}
                      </Badge>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
}