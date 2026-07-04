'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { apiFetch } from '@/lib/api';

interface BalanceSheetItem {
  name: string;
  amount: number;
}

interface BalanceSheetData {
  liabilities: BalanceSheetItem[];
  assets: BalanceSheetItem[];
  total_liabilities: number;
  total_assets: number;
  net_profit: number;
  closing_stock: number;
}

export default function BalanceSheetPage() {
  const router = useRouter();
  const [data, setData] = useState<BalanceSheetData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchBalanceSheet = async () => {
      try {
        const result = await apiFetch('/reports/balance-sheet');
        setData(result);
      } catch (err: any) {
        setError(err.message || 'Failed to load balance sheet.');
      } finally {
        setLoading(false);
      }
    };
    fetchBalanceSheet();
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
        <span className="font-semibold uppercase tracking-wider text-neutral-900 dark:text-white">Balance Sheet Report</span>
        <span className="text-neutral-400 dark:text-neutral-500 uppercase">Financial Reports</span>
      </header>

      {/* Main Container */}
      <main className="flex-grow p-6 flex justify-center items-start">
        <div className="w-full max-w-4xl border border-neutral-350 dark:border-neutral-800 bg-white dark:bg-neutral-900 shadow-sm">
          {/* Tally title banner */}
          <div className="bg-neutral-900 text-white dark:bg-neutral-800 dark:text-neutral-100 p-3 text-xs font-bold uppercase tracking-wider flex justify-between">
            <span>Balance Sheet</span>
            <span>As on 31-Mar-2027</span>
          </div>

          {error && (
            <div className="p-3 border-b border-red-200 bg-red-50 dark:bg-red-950/20 text-red-600 dark:text-red-400 text-xs">
              [ERROR]: {error}
            </div>
          )}

          {loading ? (
            <div className="p-16 text-center text-xs text-neutral-400 uppercase">
              Calculating balance sheet values...
            </div>
          ) : !data ? (
            <div className="p-16 text-center text-xs text-neutral-400 uppercase">
              No financial data available.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-neutral-200 dark:divide-neutral-800 text-xs">
              
              {/* Liabilities Column */}
              <div className="p-4 flex flex-col justify-between min-h-[300px]">
                <div>
                  <h3 className="font-bold text-[10px] text-neutral-400 uppercase tracking-widest mb-3">Liabilities (Capital & Liabilities)</h3>
                  <div className="space-y-2">
                    {data.liabilities.map((item, index) => (
                      <div key={index} className="flex justify-between py-1 border-b border-neutral-100 dark:border-neutral-900">
                        <span className="uppercase">{item.name}</span>
                        <span className="font-mono">₹ {item.amount.toFixed(2)}</span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="pt-4 border-t-2 border-neutral-900 dark:border-neutral-100 flex justify-between font-bold text-neutral-950 dark:text-white">
                  <span className="uppercase">Total Liabilities:</span>
                  <span className="font-mono">₹ {data.total_liabilities.toFixed(2)}</span>
                </div>
              </div>

              {/* Assets Column */}
              <div className="p-4 flex flex-col justify-between min-h-[300px]">
                <div>
                  <h3 className="font-bold text-[10px] text-neutral-400 uppercase tracking-widest mb-3">Assets (Property & Assets)</h3>
                  <div className="space-y-2">
                    {data.assets.map((item, index) => (
                      <div key={index} className="flex justify-between py-1 border-b border-neutral-100 dark:border-neutral-900">
                        <span className="uppercase">{item.name}</span>
                        <span className="font-mono">₹ {item.amount.toFixed(2)}</span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="pt-4 border-t-2 border-neutral-900 dark:border-neutral-100 flex justify-between font-bold text-neutral-950 dark:text-white">
                  <span className="uppercase">Total Assets:</span>
                  <span className="font-mono">₹ {data.total_assets.toFixed(2)}</span>
                </div>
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
