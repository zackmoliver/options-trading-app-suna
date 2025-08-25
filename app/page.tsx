'use client';

import { useState } from 'react';
import {
  BarChart3, Calculator, Layers, TrendingUp, BookOpen, Settings,
  Search, Bell, User, ChevronDown, Lightbulb
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';

import Dashboard from '@/components/tabs/Dashboard';
import Analyzer from '@/components/tabs/Analyzer';
import StrategyBuilder from '@/components/tabs/StrategyBuilder';
import Backtesting from '@/components/tabs/Backtesting';
import TradeJournal from '@/components/tabs/TradeJournal';
import Automation from '@/components/tabs/Automation';
import Ideas from '@/components/tabs/Ideas';           // ⬅ new
import DebugPanel from '@/components/DebugPanel';
import PortfolioProvider from '@/components/PortfolioProvider';

const tabs = [
  { id: 'dashboard', label: 'Dashboard', icon: BarChart3, component: Dashboard },
  { id: 'analyzer', label: 'Analyzer', icon: Calculator, component: Analyzer },
  { id: 'ideas', label: 'Ideas', icon: Lightbulb, component: Ideas },        // ⬅ new
  { id: 'strategy', label: 'Strategy Builder', icon: Layers, component: StrategyBuilder },
  { id: 'backtest', label: 'Backtesting', icon: TrendingUp, component: Backtesting },
  { id: 'journal', label: 'Trade Journal', icon: BookOpen, component: TradeJournal },
  { id: 'automation', label: 'Automation', icon: Settings, component: Automation },
];

export default function TradingPlatform() {
  const [activeTab, setActiveTab] = useState('analyzer');
  const ActiveComponent = tabs.find((t) => t.id === activeTab)?.component || Dashboard;

  return (
    <PortfolioProvider>
      <div className="flex h-screen bg-background">
        {/* Sidebar */}
        <div className="w-72 bg-card border-r border-border flex flex-col">
          <div className="p-6 border-b border-border">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 bg-primary rounded-lg flex items-center justify-center">
                <BarChart3 className="w-5 h-5 text-primary-foreground" />
              </div>
              <div>
                <h1 className="text-xl font-bold text-foreground">TradePro</h1>
                <p className="text-xs text-muted-foreground">Options Trading Platform</p>
              </div>
            </div>
          </div>

          <nav className="flex-1 p-4">
            <div className="space-y-2">
              {tabs.map((tab) => {
                const Icon = tab.icon;
                const isActive = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id)}
                    className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg text-left transition-all duration-200
                      ${isActive ? 'bg-primary text-primary-foreground shadow-sm'
                                 : 'text-muted-foreground hover:text-foreground hover:bg-secondary'}
                    `}
                  >
                    <Icon className="w-5 h-5" />
                    <span className="font-medium">{tab.label}</span>
                  </button>
                );
              })}
            </div>
          </nav>

          <div className="p-4 border-t border-border">
            <div className="flex items-center gap-3 p-3 rounded-lg bg-secondary">
              <div className="w-8 h-8 bg-primary rounded-full flex items-center justify-center">
                <User className="w-4 h-4 text-primary-foreground" />
              </div>
              <div className="flex-1">
                <p className="text-sm font-medium text-foreground">Trading Account</p>
                <p className="text-xs text-muted-foreground">Portfolio controls on Dashboard</p>
              </div>
              <ChevronDown className="w-4 h-4 text-muted-foreground" />
            </div>
          </div>
        </div>

        {/* Main */}
        <div className="flex-1 flex flex-col">
          <header className="h-16 bg-card border-b border-border flex items-center justify-between px-6">
            <div className="flex items-center gap-4">
              <h2 className="text-lg font-semibold text-foreground">
                {tabs.find((t) => t.id === activeTab)?.label}
              </h2>
              <Badge variant="secondary" className="bg-primary/10 text-primary">Live Market</Badge>
            </div>
            <div className="flex items-center gap-4">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input placeholder="Search symbols..." className="pl-10 w-64 bg-background" />
              </div>
              <Button variant="ghost" size="icon">
                <Bell className="w-5 h-5" />
              </Button>
              <div className="flex items-center gap-2 text-sm">
                <div className="w-2 h-2 bg-green-400 rounded-full animate-pulse" />
                <span className="text-muted-foreground">Market Open</span>
              </div>
            </div>
          </header>

          <main className="flex-1 overflow-auto p-4">
            <ActiveComponent />
            <div className="mt-6"><DebugPanel /></div>
          </main>
        </div>
      </div>
    </PortfolioProvider>
  );
}
