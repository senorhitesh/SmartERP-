'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { apiFetch } from '@/lib/api';

interface TrialBalanceItem {
  ledger_id: string;
  ledger_name: string;
  group_name: string;
  opening_balance: number;
  opening_balance_type: string;
  debit_transactions: number;
  credit_transactions: number;
  closing_balance: number;
  closing_balance_type: string;
}

export default function TrialBalancePage() {
  const router = useRouter();
  const [data, setData] = useState<TrialBalanceItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchTrialBalance = async () => {
      try {
        const result = await apiFetch('/reports/trial-balance');
        setData(result);
      } catch (err: any) {
        setError(err.message || 'Failed to load trial balance.');
      } finally {
        setLoading(false);
      }
    };
    fetchTrialBalance();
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

  // Calculate Column Totals
  const totalDebit = data.reduce((sum, item) => {
    return sum + (item.closing_balance_type === 'Dr' ? item.closing_balance : 0);
  }, 0);

  const totalCredit = data.reduce((sum, item) => {
    return sum + (item.closing_balance_type === 'Cr' ? item.closing_balance : 0);
  }, 0);

  return (
    <div className="min-h-screen bg-neutral-50 dark:bg-neutral-950 flex flex-col justify-between font-mono text-neutral-800 dark:text-neutral-200">
      {/* Header */}
      <header className="border-b border-neutral-200 dark:border-neutral-800 px-6 py-3 bg-white dark:bg-neutral-900 flex justify-between items-center text-xs">
        <span className="font-semibold uppercase tracking-wider text-neutral-900 dark:text-white">Trial Balance Report</span>
        <span className="text-neutral-400 dark:text-neutral-500 uppercase">Financial Reports</span>
      </header>

      {/* Main Report Table Container */}
      <main className="flex-grow p-6 flex justify-center items-start">
        <div className="w-full max-w-4xl border border-neutral-350 dark:border-neutral-800 bg-white dark:bg-neutral-900 shadow-sm">
          {/* Tally-style header */}
          <div className="bg-neutral-900 text-white dark:bg-neutral-800 dark:text-neutral-100 p-3 text-xs font-bold uppercase tracking-wider flex justify-between">
            <span>Trial Balance</span>
            <span>01-Apr-2026 to 31-Mar-2027</span>
          </div>

          {error && (
            <div className="p-3 border-b border-red-200 bg-red-50 dark:bg-red-950/20 text-red-600 dark:text-red-400 text-xs">
              [ERROR]: {error}
            </div>
          )}

          {loading ? (
            <div className="p-16 text-center text-xs text-neutral-400 uppercase">
              Calculating trial balance values...
            </div>
          ) : data.length === 0 ? (
            <div className="p-16 text-center text-xs text-neutral-400 uppercase">
              No ledger entries recorded.
            </div>
          ) : (
            <div>
              <table className="w-full text-xs text-left border-collapse">
                <thead>
                  <tr className="border-b border-neutral-200 dark:border-neutral-800 text-[10px] text-neutral-400 uppercase font-bold bg-neutral-50 dark:bg-neutral-950/50">
                    <th className="p-3">Particulars (Ledger Name)</th>
                    <th className="p-3 w-44">Under Group</th>
                    <th className="p-3 w-36 text-right">Debit Balance (₹)</th>
                    <th className="p-3 w-36 text-right">Credit Balance (₹)</th>
                  </tr>
                </thead>
                <tbody>
                  {data.map((item) => (
                    <tr
                      key={item.ledger_id}
                      className="border-b border-neutral-100 dark:border-neutral-900 hover:bg-neutral-50 dark:hover:bg-neutral-950"
                    >
                      <td className="p-3 uppercase font-bold">{item.ledger_name}</td>
                      <td className="p-3 uppercase text-neutral-500">{item.group_name}</td>
                      <td className="p-3 text-right font-mono">
                        {item.closing_balance_type === 'Dr' ? item.closing_balance.toFixed(2) : ''}
                      </td>
                      <td className="p-3 text-right font-mono">
                        {item.closing_balance_type === 'Cr' ? item.closing_balance.toFixed(2) : ''}
                      </td>
                    </tr>
                  ))}
                  {/* Totals row */}
                  <tr className="border-t-2 border-b-2 border-neutral-900 dark:border-neutral-100 font-bold bg-neutral-50 dark:bg-neutral-950/20 text-neutral-950 dark:text-white">
                    <td className="p-3 uppercase" colSpan={2}>Grand Total</td>
                    <td className="p-3 text-right font-mono">₹ {totalDebit.toFixed(2)}</td>
                    <td className="p-3 text-right font-mono">₹ {totalCredit.toFixed(2)}</td>
                  </tr>
                </tbody>
              </table>

              {/* Accounting double-entry verification status alert */}
              <div className="p-3 border-t border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-950/10 flex justify-between items-center text-[10px]">
                <span className="uppercase text-neutral-400">Balance check:</span>
                {Math.abs(totalDebit - totalCredit) < 0.01 ? (
                  <span className="text-green-600 dark:text-green-400 font-bold uppercase">[✓] LEDGERS BALANCED SECURELY</span>
                ) : (
                  <span className="text-red-600 dark:text-red-400 font-bold uppercase">[!] UNEQUAL BALANCES DETECTED</span>
                )}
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
