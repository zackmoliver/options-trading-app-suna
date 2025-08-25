'use client';

import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { DollarSign, Pencil, Plus, Minus } from 'lucide-react';
import { usePortfolio } from '@/components/PortfolioProvider';

export default function Dashboard() {
  const { portfolio, setStartingBalance, deposit, withdraw, reset } = usePortfolio();
  const [start, setStart] = useState<number>(portfolio?.starting_balance ?? 10000);
  const [dep, setDep] = useState<number>(0);
  const [wd, setWd] = useState<number>(0);
  const [open, setOpen] = useState(false);
  const cash = portfolio?.cash ?? 0;

  return (
    <div className="space-y-6">
      {/* Top cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card className="trading-card">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-muted-foreground flex items-center gap-2">
              <DollarSign className="w-4 h-4 text-primary" />
              Portfolio Value
            </CardTitle>
          </CardHeader>
          <CardContent className="flex items-end justify-between">
            <div className="text-3xl font-bold text-foreground">${cash.toLocaleString(undefined, { maximumFractionDigits: 2 })}</div>
            <Dialog open={open} onOpenChange={(v) => {
              setOpen(v);
              if (v) setStart(portfolio?.starting_balance ?? 10000);
            }}>
              <DialogTrigger asChild>
                <Button variant="outline" size="sm" className="gap-2">
                  <Pencil className="w-4 h-4" /> Edit
                </Button>
              </DialogTrigger>
              <DialogContent className="sm:max-w-[480px]">
                <DialogHeader>
                  <DialogTitle>Portfolio Controls</DialogTitle>
                </DialogHeader>

                {/* Set starting balance */}
                <div className="space-y-2">
                  <Label>Starting Balance</Label>
                  <div className="flex gap-2">
                    <Input
                      type="number"
                      min="0"
                      value={start}
                      onChange={(e) => setStart(parseFloat(e.target.value))}
                    />
                    <Button
                      onClick={async () => {
                        try {
                          await setStartingBalance(isFinite(start) ? start : 0);
                          setOpen(false);
                        } catch (e: any) {
                          alert(e?.toString() ?? 'Failed to set starting balance');
                        }
                      }}
                    >
                      Apply
                    </Button>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Sets both the starting balance and current cash to this amount (resets deposits/withdrawals).
                  </p>
                </div>

                {/* Deposit / Withdraw */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div className="space-y-2">
                    <Label>Deposit</Label>
                    <div className="flex gap-2">
                      <Input
                        type="number"
                        min="0"
                        value={dep}
                        onChange={(e) => setDep(parseFloat(e.target.value))}
                      />
                      <Button
                        variant="default"
                        className="gap-2"
                        onClick={async () => {
                          try {
                            await deposit(isFinite(dep) ? dep : 0);
                            setDep(0);
                          } catch (e: any) {
                            alert(e?.toString() ?? 'Deposit failed');
                          }
                        }}
                      >
                        <Plus className="w-4 h-4" /> Add
                      </Button>
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label>Withdraw</Label>
                    <div className="flex gap-2">
                      <Input
                        type="number"
                        min="0"
                        value={wd}
                        onChange={(e) => setWd(parseFloat(e.target.value))}
                      />
                      <Button
                        variant="secondary"
                        className="gap-2"
                        onClick={async () => {
                          try {
                            await withdraw(isFinite(wd) ? wd : 0);
                            setWd(0);
                          } catch (e: any) {
                            alert(e?.toString() ?? 'Withdraw failed');
                          }
                        }}
                      >
                        <Minus className="w-4 h-4" /> Remove
                      </Button>
                    </div>
                  </div>
                </div>

                {/* Reset */}
                <div className="pt-2">
                  <Button
                    variant="outline"
                    onClick={async () => {
                      try {
                        await reset();
                        setOpen(false);
                      } catch (e: any) {
                        alert(e?.toString() ?? 'Reset failed');
                      }
                    }}
                  >
                    Reset to Starting Balance
                  </Button>
                </div>
              </DialogContent>
            </Dialog>
          </CardContent>
        </Card>

        {/* Placeholder KPI cards (you can wire real data later) */}
        <Card className="trading-card"><CardContent className="p-4"><div className="text-sm text-muted-foreground">Today&apos;s P&amp;L</div><div className="text-2xl font-bold text-foreground">$0</div></CardContent></Card>
        <Card className="trading-card"><CardContent className="p-4"><div className="text-sm text-muted-foreground">Open Positions</div><div className="text-2xl font-bold text-foreground">0</div></CardContent></Card>
        <Card className="trading-card"><CardContent className="p-4"><div className="text-sm text-muted-foreground">Win Rate</div><div className="text-2xl font-bold text-foreground">—</div></CardContent></Card>
      </div>

      {/* You can keep/add your performance chart + watchlist below */}
    </div>
  );
}
