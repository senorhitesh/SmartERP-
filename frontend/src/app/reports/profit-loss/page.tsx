'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { apiFetch } from '@/lib/api';

interface ProfitLossData {
  sales: number;
  purchases: number;
  gross_profit: number;
  other_income: number;
  other_expenses: number;
  net_profit: number;
}

export default function ProfitLossPage() {
  const router = useRouter();
  const [data, setData] = useState<ProfitLossData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchPL = async () => {
      try {
        const result = await apiFetch('/reports/profit-loss');
        setData(result);
      } catch (err: any) {
        setError(err.message || 'Failed to load Profit & Loss statement.');
      } finally {
        setLoading(false);
      }
    };
    fetchPL();
  }, []);

  // Keyboard navigation back
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        router.push('/gateway');
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [router]);

  return (
    <div className="min-h-screen bg-neutral-50 dark:bg-neutral-950 flex flex-col justify-between font-mono text-neutral-800 dark:text-neutral-200">
      {/* Header */}
      <header className="border-b border-neutral-200 dark:border-neutral-800 px-6 py-3 bg-white dark:bg-neutral-900 flex justify-between items-center text-xs">
        <span className="font-semibold uppercase tracking-wider text-neutral-900 dark:text-white">Profit & Loss Statement</span>
        <span className="text-neutral-400 dark:text-neutral-500 uppercase">Financial Reports</span>
      </header>

      {/* Report Card */}
      <main className="flex-grow p-6 flex justify-center items-start">
        <div className="w-full max-w-3xl border border-neutral-350 dark:border-neutral-800 bg-white dark:bg-neutral-900 shadow-sm">
          {/* Tally title banner */}
          <div className="bg-neutral-900 text-white dark:bg-neutral-800 dark:text-neutral-100 p-3 text-xs font-bold uppercase tracking-wider flex justify-between">
            <span>Profit & Loss Account</span>
            <span>01-Apr-2026 to 31-Mar-2027</span>
          </div>

          {error && (
            <div className="p-3 border-b border-red-200 bg-red-50 dark:bg-red-950/20 text-red-600 dark:text-red-400 text-xs">
              [ERROR]: {error}
            </div>
          )}

          {loading ? (
            <div className="p-16 text-center text-xs text-neutral-400 uppercase">
              Calculating profit & loss values...
            </div>
          ) : !data ? (
            <div className="p-16 text-center text-xs text-neutral-400 uppercase">
              No financial data available.
            </div>
          ) : (
            <div className="divide-y divide-neutral-200 dark:divide-neutral-800 text-xs">
              
              {/* Trading Account Section */}
              <div className="p-4 grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <h3 className="font-bold text-[10px] text-neutral-400 uppercase tracking-widest mb-3">Trading debits</h3>
                  <div className="flex justify-between py-1.5 border-b border-neutral-100 dark:border-neutral-900">
                    <span className="uppercase">Purchase Accounts</span>
                    <span className="font-mono">₹ {data.purchases.toFixed(2)}</span>
                  </div>
                </div>

                <div>
                  <h3 className="font-bold text-[10px] text-neutral-400 uppercase tracking-widest mb-3">Trading credits</h3>
                  <div className="flex justify-between py-1.5 border-b border-neutral-100 dark:border-neutral-900">
                    <span className="uppercase">Sales Accounts</span>
                    <span className="font-mono">₹ {data.sales.toFixed(2)}</span>
                  </div>
                </div>
              </div>

              {/* Gross Profit Summary */}
              <div className="p-4 bg-neutral-50 dark:bg-neutral-950/30 flex justify-between font-bold text-neutral-950 dark:text-white border-t border-b border-neutral-200 dark:border-neutral-800">
                <span className="uppercase">Gross Profit C/O:</span>
                <span className="font-mono">₹ {data.gross_profit.toFixed(2)}</span>
              </div>

              {/* Income/Expense Section */}
              <div className="p-4 grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <h3 className="font-bold text-[10px] text-neutral-400 uppercase tracking-widest mb-3">Indirect Expenses</h3>
                  <div className="flex justify-between py-1.5 border-b border-neutral-100 dark:border-neutral-900">
                    <span className="uppercase">Other Expenses</span>
                    <span className="font-mono">₹ {data.other_expenses.toFixed(2)}</span>
                  </div>
                </div>

                <div>
                  <h3 className="font-bold text-[10px] text-neutral-400 uppercase tracking-widest mb-3">Indirect Incomes</h3>
                  <div className="flex justify-between py-1.5 border-b border-neutral-100 dark:border-neutral-900">
                    <span className="uppercase">Other Incomes / GP B/F</span>
                    <span className="font-mono">₹ {(data.gross_profit + data.other_income).toFixed(2)}</span>
                  </div>
                </div>
              </div>

              {/* Net Profit Summary */}
              <div className="p-4 bg-neutral-900 text-white dark:bg-neutral-800 dark:text-neutral-100 flex justify-between font-bold text-xs uppercase tracking-wider">
                <span>Net Profit:</span>
                <span className="font-mono">₹ {data.net_profit.toFixed(2)}</span>
              </div>

            </div>
          )}
        </div>
      </main>

      {/* Footer shortcut bar */}
      <footer className="border-t border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 text-[10px] text-neutral-500 dark:text-neutral-400 py-2.5 px-4">
        <div className="max-w-6xl mx-auto flex flex-wrap gap-x-6 gap-y-1 justify-center md:justify-start">
          <span><kbd className="bg-neutral-100 dark:bg-neutral-800 px-1 border border-neutral-300 dark:border-neutral-700 rounded-sm">Esc</kbd> Back to Gateway</span>
        </div>
      </footer>
    </div>
  );
}
