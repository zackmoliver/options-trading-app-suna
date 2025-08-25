'use client';

import { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { 
  Layers, 
  Plus, 
  Minus, 
  Save, 
  Play,
  TrendingUp,
  AlertTriangle,
  Target,
  DollarSign
} from 'lucide-react';
import { invoke } from '@tauri-apps/api/core';

interface StrategyLeg {
  id: string;
  type: 'call' | 'put';
  action: 'buy' | 'sell';
  strike: number;
  premium: number;
  quantity: number;
  expiration: string;
}

interface Strategy {
  name: string;
  symbol: string;
  legs: StrategyLeg[];
  maxRisk: number;
  maxReward: number | 'Unlimited';
  breakevens: number[];
}

const predefinedStrategies = [
  {
    name: 'Long Call',
    description: 'Bullish strategy with unlimited upside potential',
    legs: [{ type: 'call', action: 'buy', strike: 190, premium: 3.50, quantity: 1 }]
  },
  {
    name: 'Bull Call Spread',
    description: 'Limited risk, limited reward bullish strategy',
    legs: [
      { type: 'call', action: 'buy', strike: 185, premium: 5.20, quantity: 1 },
      { type: 'call', action: 'sell', strike: 195, premium: 2.10, quantity: 1 }
    ]
  },
  {
    name: 'Iron Condor',
    description: 'Neutral strategy profiting from low volatility',
    legs: [
      { type: 'put', action: 'sell', strike: 175, premium: 1.80, quantity: 1 },
      { type: 'put', action: 'buy', strike: 170, premium: 0.90, quantity: 1 },
      { type: 'call', action: 'sell', strike: 195, premium: 2.10, quantity: 1 },
      { type: 'call', action: 'buy', strike: 200, premium: 1.20, quantity: 1 }
    ]
  },
  {
    name: 'Long Straddle',
    description: 'Volatility play expecting large price movement',
    legs: [
      { type: 'call', action: 'buy', strike: 185, premium: 5.20, quantity: 1 },
      { type: 'put', action: 'buy', strike: 185, premium: 4.80, quantity: 1 }
    ]
  }
];

export default function StrategyBuilder() {
  const [currentStrategy, setCurrentStrategy] = useState<Strategy>({
    name: 'Custom Strategy',
    symbol: 'AAPL',
    legs: [],
    maxRisk: 0,
    maxReward: 0,
    breakevens: []
  });

  const [selectedTemplate, setSelectedTemplate] = useState('');
  const [newLeg, setNewLeg] = useState<Partial<StrategyLeg>>({
    type: 'call',
    action: 'buy',
    strike: 185,
    premium: 3.50,
    quantity: 1,
    expiration: '2024-09-20'
  });

  const addLeg = () => {
    const leg: StrategyLeg = {
      id: Date.now().toString(),
      type: newLeg.type as 'call' | 'put',
      action: newLeg.action as 'buy' | 'sell',
      strike: newLeg.strike || 0,
      premium: newLeg.premium || 0,
      quantity: newLeg.quantity || 1,
      expiration: newLeg.expiration || '2024-09-20'
    };

    setCurrentStrategy(prev => ({
      ...prev,
      legs: [...prev.legs, leg]
    }));
  };

  const removeLeg = (id: string) => {
    setCurrentStrategy(prev => ({
      ...prev,
      legs: prev.legs.filter(leg => leg.id !== id)
    }));
  };

  const loadTemplate = (templateName: string) => {
    const template = predefinedStrategies.find(s => s.name === templateName);
    if (template) {
      const legs: StrategyLeg[] = template.legs.map((leg, index) => ({
        id: Date.now().toString() + index,
        type: leg.type as 'call' | 'put',
        action: leg.action as 'buy' | 'sell',
        strike: leg.strike,
        premium: leg.premium,
        quantity: leg.quantity,
        expiration: '2024-09-20'
      }));

      setCurrentStrategy(prev => ({
        ...prev,
        name: template.name,
        legs
      }));
    }
  };

  const calculateMetrics = () => {
    let totalCost = 0;
    let totalCredit = 0;

    currentStrategy.legs.forEach(leg => {
      const cost = leg.premium * leg.quantity * 100;
      if (leg.action === 'buy') totalCost += cost;
      else totalCredit += cost;
    });

    const netDebit = totalCost - totalCredit;
    return {
      netDebit,
      totalCost,
      totalCredit,
      maxRisk: netDebit > 0 ? netDebit : 0,
      maxReward: netDebit < 0 ? Math.abs(netDebit) : ('Unlimited' as const)
    };
  };

  const metrics = calculateMetrics();

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Strategy Builder</h1>
          <p className="text-muted-foreground">Build and customize complex options strategies</p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            className="gap-2"
            onClick={async () => {
              try {
                await invoke('save_strategy', { strategy: currentStrategy });
                alert('Strategy saved.');
              } catch (e) {
                console.error(e);
                alert('Failed to save strategy.');
              }
            }}
          >
            <Save className="w-4 h-4" />
            Save Strategy
          </Button>
          <Button className="trading-button-primary gap-2">
            <Play className="w-4 h-4" />
            Execute
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Strategy Configuration */}
        <div className="lg:col-span-1 space-y-6">
          {/* Basic Settings */}
          <Card className="trading-card overflow-visible">
            <CardHeader>
              <CardTitle className="text-foreground">Strategy Settings</CardTitle>
              <CardDescription>Configure basic strategy parameters</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="strategyName">Strategy Name</Label>
                <Input
                  id="strategyName"
                  value={currentStrategy.name}
                  onChange={(e) => setCurrentStrategy(prev => ({...prev, name: e.target.value}))}
                  className="trading-input"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="symbol">Underlying Symbol</Label>
                <Input
                  id="symbol"
                  value={currentStrategy.symbol}
                  onChange={(e) => setCurrentStrategy(prev => ({...prev, symbol: e.target.value.toUpperCase()}))}
                  className="trading-input"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="template">Load Template</Label>
                <Select
                  value={selectedTemplate}
                  onValueChange={(value) => {
                    setSelectedTemplate(value);
                    loadTemplate(value);
                  }}
                >
                  <SelectTrigger className="trading-input">
                    <SelectValue placeholder="Choose a template..." />
                  </SelectTrigger>
                  {/* Portal + high z-index so it doesn't get hidden */}
                  <SelectContent className="z-[1000]" position="popper">
                    {predefinedStrategies.map((strategy) => (
                      <SelectItem key={strategy.name} value={strategy.name}>
                        {strategy.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </CardContent>
          </Card>

          {/* Add New Leg */}
          <Card className="trading-card overflow-visible">
            <CardHeader>
              <CardTitle className="text-foreground">Add Option Leg</CardTitle>
              <CardDescription>Configure a new option leg for your strategy</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-2">
                <div className="space-y-2">
                  <Label>Type</Label>
                  <Select
                    value={newLeg.type}
                    onValueChange={(value) => setNewLeg(prev => ({...prev, type: value as 'call' | 'put'}))}
                  >
                    <SelectTrigger className="trading-input">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent className="z-[1000]" position="popper">
                      <SelectItem value="call">Call</SelectItem>
                      <SelectItem value="put">Put</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>Action</Label>
                  <Select
                    value={newLeg.action}
                    onValueChange={(value) => setNewLeg(prev => ({...prev, action: value as 'buy' | 'sell'}))}
                  >
                    <SelectTrigger className="trading-input">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent className="z-[1000]" position="popper">
                      <SelectItem value="buy">Buy</SelectItem>
                      <SelectItem value="sell">Sell</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div className="space-y-2">
                  <Label>Strike</Label>
                  <Input
                    type="number"
                    step="0.50"
                    value={newLeg.strike}
                    onChange={(e) => setNewLeg(prev => ({...prev, strike: parseFloat(e.target.value)}))}
                    className="trading-input"
                  />
                </div>
                <div className="space-y-2">
                  <Label>Premium</Label>
                  <Input
                    type="number"
                    step="0.01"
                    value={newLeg.premium}
                    onChange={(e) => setNewLeg(prev => ({...prev, premium: parseFloat(e.target.value)}))}
                    className="trading-input"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div className="space-y-2">
                  <Label>Quantity</Label>
                  <Input
                    type="number"
                    min="1"
                    value={newLeg.quantity}
                    onChange={(e) => setNewLeg(prev => ({...prev, quantity: parseInt(e.target.value)}))}
                    className="trading-input"
                  />
                </div>
                <div className="space-y-2">
                  <Label>Expiration</Label>
                  <Input
                    type="date"
                    value={newLeg.expiration}
                    onChange={(e) => setNewLeg(prev => ({...prev, expiration: e.target.value}))}
                    className="trading-input"
                  />
                </div>
              </div>

              <Button onClick={addLeg} className="w-full trading-button-primary">
                <Plus className="w-4 h-4 mr-2" />
                Add Leg
              </Button>
            </CardContent>
          </Card>
        </div>

        {/* Strategy Overview */}
        <div className="lg:col-span-2 space-y-6">
          {/* Strategy Metrics */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <Card className="trading-card">
              <CardContent className="p-4">
                <div className="flex items-center gap-2">
                  <DollarSign className="w-4 h-4 text-primary" />
                  <span className="text-sm text-muted-foreground">Net Debit</span>
                </div>
                <div className="text-xl font-bold text-foreground">
                  ${Math.abs(metrics.netDebit).toLocaleString()}
                </div>
                <div className="text-xs text-muted-foreground">
                  {metrics.netDebit > 0 ? 'Debit' : 'Credit'}
                </div>
              </CardContent>
            </Card>

            <Card className="trading-card">
              <CardContent className="p-4">
                <div className="flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 text-red-400" />
                  <span className="text-sm text-muted-foreground">Max Risk</span>
                </div>
                <div className="text-xl font-bold loss-text">
                  ${metrics.maxRisk.toLocaleString()}
                </div>
              </CardContent>
            </Card>

            <Card className="trading-card">
              <CardContent className="p-4">
                <div className="flex items-center gap-2">
                  <TrendingUp className="w-4 h-4 text-green-400" />
                  <span className="text-sm text-muted-foreground">Max Reward</span>
                </div>
                <div className="text-xl font-bold profit-text">
                  {typeof metrics.maxReward === 'string' ? metrics.maxReward : `$${metrics.maxReward.toLocaleString()}`}
                </div>
              </CardContent>
            </Card>

            <Card className="trading-card">
              <CardContent className="p-4">
                <div className="flex items-center gap-2">
                  <Target className="w-4 h-4 text-primary" />
                  <span className="text-sm text-muted-foreground">Legs</span>
                </div>
                <div className="text-xl font-bold text-foreground">
                  {currentStrategy.legs.length}
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Strategy Legs */}
          <Card className="trading-card">
            <CardHeader>
              <CardTitle className="text-foreground">Strategy Legs</CardTitle>
              <CardDescription>
                Current legs in your {currentStrategy.name} strategy
              </CardDescription>
            </CardHeader>
            <CardContent>
              {currentStrategy.legs.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  <Layers className="w-12 h-12 mx-auto mb-4 opacity-50" />
                  <p>No legs added yet. Add your first option leg to get started.</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {currentStrategy.legs.map((leg, index) => (
                    <div key={leg.id} className="flex items-center justify-between p-4 rounded-lg bg-secondary/30 border border-border">
                      <div className="flex items-center gap-4">
                        <div className="text-lg font-semibold text-foreground">
                          #{index + 1}
                        </div>
                        <div>
                          <div className="flex items-center gap-2">
                            <Badge variant={leg.action === 'buy' ? 'default' : 'secondary'}>
                              {leg.action.toUpperCase()}
                            </Badge>
                            <Badge variant="outline">
                              {leg.type.toUpperCase()}
                            </Badge>
                            <span className="font-medium text-foreground">
                              ${leg.strike} Strike
                            </span>
                          </div>
                          <div className="text-sm text-muted-foreground mt-1">
                            {leg.quantity} contracts @ ${leg.premium} • Exp: {leg.expiration}
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <div className="text-right">
                          <div className="font-semibold text-foreground">
                            ${(leg.premium * leg.quantity * 100).toLocaleString()}
                          </div>
                          <div className="text-xs text-muted-foreground">
                            {leg.action === 'buy' ? 'Debit' : 'Credit'}
                          </div>
                        </div>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => removeLeg(leg.id)}
                          className="text-red-400 hover:text-red-300 hover:bg-red-400/10"
                        >
                          <Minus className="w-4 h-4" />
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Strategy Templates */}
          <Card className="trading-card">
            <CardHeader>
              <CardTitle className="text-foreground">Popular Strategy Templates</CardTitle>
              <CardDescription>Quick start with proven options strategies</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {predefinedStrategies.map((strategy) => (
                  <div
                    key={strategy.name}
                    className="p-4 rounded-lg border border-border hover:bg-secondary/30 transition-colors cursor-pointer"
                    onClick={() => loadTemplate(strategy.name)}
                  >
                    <div className="font-semibold text-foreground mb-1">{strategy.name}</div>
                    <div className="text-sm text-muted-foreground mb-2">{strategy.description}</div>
                    <div className="flex items-center gap-2">
                      <Badge variant="outline" className="text-xs">
                        {strategy.legs.length} legs
                      </Badge>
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
