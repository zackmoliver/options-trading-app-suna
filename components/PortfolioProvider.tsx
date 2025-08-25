'use client';

import React, {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { invoke } from '@tauri-apps/api/core';
import { listen } from '@tauri-apps/api/event';

export type Transaction = {
  ts_ms: number;
  kind: 'adjust' | 'deposit' | 'withdraw' | string;
  amount: number;
  note?: string | null;
};

export type Portfolio = {
  starting_balance: number;
  cash: number;
  transactions: Transaction[];
};

type Ctx = {
  portfolio: Portfolio | null;
  refresh: () => Promise<void>;
  setStartingBalance: (amount: number) => Promise<void>;
  deposit: (amount: number, note?: string) => Promise<void>;
  withdraw: (amount: number, note?: string) => Promise<void>;
  reset: () => Promise<void>;
};

const PortfolioContext = createContext<Ctx | null>(null);

export function usePortfolio(): Ctx {
  const ctx = useContext(PortfolioContext);
  if (!ctx) throw new Error('usePortfolio must be used within PortfolioProvider');
  return ctx;
}

export default function PortfolioProvider({ children }: { children: React.ReactNode }) {
  const [portfolio, setPortfolio] = useState<Portfolio | null>(null);

  async function refresh() {
    const p = await invoke<Portfolio>('portfolio_get');
    setPortfolio(p);
  }

  async function setStartingBalance(amount: number) {
    const p = await invoke<Portfolio>('portfolio_set_start', { amount });
    setPortfolio(p);
  }

  async function deposit(amount: number, note?: string) {
    const p = await invoke<Portfolio>('portfolio_deposit', { amount, note });
    setPortfolio(p);
  }

  async function withdraw(amount: number, note?: string) {
    const p = await invoke<Portfolio>('portfolio_withdraw', { amount, note });
    setPortfolio(p);
  }

  async function reset() {
    const p = await invoke<Portfolio>('portfolio_reset');
    setPortfolio(p);
  }

  useEffect(() => {
    // initial load
    refresh();

    // live updates from backend
    const un = listen<Portfolio>('portfolio_updated', (e) => setPortfolio(e.payload));
    return () => {
      // cleanup the event listener
      un.then((dispose) => dispose());
    };
  }, []);

  const value = useMemo(
    () => ({ portfolio, refresh, setStartingBalance, deposit, withdraw, reset }),
    [portfolio]
  );

  return (
    <PortfolioContext.Provider value={value}>
      {children}
    </PortfolioContext.Provider>
  );
}
