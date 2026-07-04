'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { apiFetch } from '@/lib/api';

interface StockSummaryItem {
  item_id: string;
  item_name: string;
  sku?: string;
  hsn_code?: string;
  quantity: number;
  unit: string;
  purchase_rate: number;
  selling_rate: number;
  valuation: number;
}

export default function StockSummaryPage() {
  const router = useRouter();
  const [data, setData] = useState<StockSummaryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchStockSummary = async () => {
      try {
        const result = await apiFetch('/reports/stock-summary');
        setData(result);
      } catch (err: any) {
        setError(err.message || 'Failed to load stock summary.');
      } finally {
        setLoading(false);
      }
    };
    fetchStockSummary();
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

  const totalValuation = data.reduce((sum, item) => sum + item.valuation, 0);

  return (
    <div className="min-h-screen bg-neutral-50 dark:bg-neutral-950 flex flex-col justify-between font-mono text-neutral-800 dark:text-neutral-200">
      {/* Header */}
      <header className="border-b border-neutral-200 dark:border-neutral-800 px-6 py-3 bg-white dark:bg-neutral-900 flex justify-between items-center text-xs">
        <span className="font-semibold uppercase tracking-wider text-neutral-900 dark:text-white">Stock Summary Report</span>
        <span className="text-neutral-400 dark:text-neutral-500 uppercase">Inventory Reports</span>
      </header>

      {/* Main Table */}
      <main className="flex-grow p-6 flex justify-center items-start">
        <div className="w-full max-w-4xl border border-neutral-350 dark:border-neutral-800 bg-white dark:bg-neutral-900 shadow-sm">
          {/* Tally title banner */}
          <div className="bg-neutral-900 text-white dark:bg-neutral-800 dark:text-neutral-100 p-3 text-xs font-bold uppercase tracking-wider flex justify-between">
            <span>Stock Summary</span>
            <span>As on 31-Mar-2027</span>
          </div>

          {error && (
            <div className="p-3 border-b border-red-200 bg-red-50 dark:bg-red-950/20 text-red-600 dark:text-red-400 text-xs">
              [ERROR]: {error}
            </div>
          )}

          {loading ? (
            <div className="p-16 text-center text-xs text-neutral-400 uppercase">
              Calculating inventory valuation...
            </div>
          ) : data.length === 0 ? (
            <div className="p-16 text-center text-xs text-neutral-400 uppercase">
              No stock items found.
            </div>
          ) : (
            <div>
              <table className="w-full text-xs text-left border-collapse">
                <thead>
                  <tr className="border-b border-neutral-200 dark:border-neutral-800 text-[10px] text-neutral-400 uppercase font-bold bg-neutral-50 dark:bg-neutral-950/50">
                    <th className="p-3">Stock Item Name</th>
                    <th className="p-3 w-32">SKU / Code</th>
                    <th className="p-3 w-32 text-right">Quantity</th>
                    <th className="p-3 w-28 text-center">Unit</th>
                    <th className="p-3 w-32 text-right">Purchase Rate (₹)</th>
                    <th className="p-3 w-36 text-right">Value (₹)</th>
                  </tr>
                </thead>
                <tbody>
                  {data.map((item) => (
                    <tr
                      key={item.item_id}
                      className="border-b border-neutral-100 dark:border-neutral-900 hover:bg-neutral-50 dark:hover:bg-neutral-950"
                    >
                      <td className="p-3 uppercase font-bold">{item.item_name}</td>
                      <td className="p-3 uppercase text-neutral-500">{item.sku || 'N/A'}</td>
                      <td className="p-3 text-right font-mono">{item.quantity.toFixed(2)}</td>
                      <td className="p-3 text-center uppercase text-neutral-500">{item.unit}</td>
                      <td className="p-3 text-right font-mono">{item.purchase_rate.toFixed(2)}</td>
                      <td className="p-3 text-right font-mono font-bold">{item.valuation.toFixed(2)}</td>
                    </tr>
                  ))}
                  {/* Totals row */}
                  <tr className="border-t-2 border-b-2 border-neutral-900 dark:border-neutral-100 font-bold bg-neutral-50 dark:bg-neutral-950/20 text-neutral-950 dark:text-white">
                    <td className="p-3 uppercase" colSpan={2}>Grand Total</td>
                    <td className="p-3 text-right font-mono">
                      {data.reduce((sum, item) => sum + item.quantity, 0).toFixed(2)}
                    </td>
                    <td className="p-3" colSpan={2}></td>
                    <td className="p-3 text-right font-mono">₹ {totalValuation.toFixed(2)}</td>
                  </tr>
                </tbody>
              </table>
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
