'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { apiFetch } from '@/lib/api';
import { useKeyboardForm } from '@/hooks/useKeyboardForm';

interface Ledger {
  id: string;
  name: string;
  group_id: string;
}

export default function PaymentVoucherPage() {
  const router = useRouter();
  const [ledgers, setLedgers] = useState<Ledger[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  // Form Fields
  const [voucherNumber, setVoucherNumber] = useState('');
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [drLedgerId, setDrLedgerId] = useState('');
  const [crLedgerId, setCrLedgerId] = useState('');
  const [amount, setAmount] = useState('');
  const [narration, setNarration] = useState('');

  const formFields = [
    'v_num',
    'v_date',
    'cr_ledger', // Cash/Bank
    'dr_ledger', // Expense/Supplier
    'v_amount',
    'v_narr',
  ];

  useEffect(() => {
    const fetchLedgers = async () => {
      try {
        const data = await apiFetch('/ledgers');
        setLedgers(data);
        if (data.length > 0) {
          // Find a cash/bank ledger for CR by default
          const cashLedger = data.find((l: any) => l.name.toLowerCase() === 'cash');
          setCrLedgerId(cashLedger ? cashLedger.id : data[0].id);
          setDrLedgerId(data[0].id);
        }
        // Auto-generate voucher number (timestamp based for unique index)
        setVoucherNumber(`PAY-${Date.now().toString().slice(-6)}`);
      } catch (err: any) {
        setError(err.message || 'Failed to load ledgers.');
      } finally {
        setLoading(false);
      }
    };
    fetchLedgers();
  }, []);

  const handleSubmit = async () => {
    setError(null);
    setSuccess(null);

    if (!drLedgerId || !crLedgerId || !amount || parseFloat(amount) <= 0) {
      setError('Please select ledgers and enter a valid positive amount.');
      return;
    }

    if (drLedgerId === crLedgerId) {
      setError('Debit and Credit ledgers cannot be the same.');
      return;
    }

    setSaving(true);
    try {
      const amtVal = parseFloat(amount);
      await apiFetch('/vouchers', {
        method: 'POST',
        body: JSON.stringify({
          voucher_type: 'Payment',
          voucher_number: voucherNumber,
          date,
          narration,
          ledger_entries: [
            { ledger_id: drLedgerId, amount: amtVal, entry_type: 'Dr' },
            { ledger_id: crLedgerId, amount: amtVal, entry_type: 'Cr' },
          ],
        }),
      });

      setSuccess(`Payment Voucher ${voucherNumber} recorded successfully!`);
      // Reset form
      setVoucherNumber(`PAY-${Date.now().toString().slice(-6)}`);
      setAmount('');
      setNarration('');
      focusFirstField();
    } catch (err: any) {
      setError(err.message || 'Failed to record voucher.');
    } finally {
      setSaving(false);
    }
  };

  const handleEscape = () => {
    router.push('/gateway');
  };

  // Bind global keys like F5-F9 inside this page
  useEffect(() => {
    const handleGlobalShortcuts = (e: KeyboardEvent) => {
      if (e.key === 'F6') { e.preventDefault(); router.push('/vouchers/receipt'); }
      else if (e.key === 'F8') { e.preventDefault(); router.push('/vouchers/sales'); }
      else if (e.key === 'F9') { e.preventDefault(); router.push('/vouchers/purchase'); }
    };
    window.addEventListener('keydown', handleGlobalShortcuts);
    return () => window.removeEventListener('keydown', handleGlobalShortcuts);
  }, [router]);

  useKeyboardForm({
    onSubmit: handleSubmit,
    onEscape: handleEscape,
    fields: formFields,
  });

  const focusFirstField = () => {
    setTimeout(() => {
      const el = document.getElementById('v_num');
      if (el) el.focus();
    }, 50);
  };

  useEffect(() => {
    if (!loading) focusFirstField();
  }, [loading]);

  return (
    <div className="min-h-screen bg-neutral-50 dark:bg-neutral-950 flex flex-col justify-between font-mono text-neutral-800 dark:text-neutral-200">
      {/* Header */}
      <header className="border-b border-neutral-200 dark:border-neutral-800 px-6 py-3 bg-white dark:bg-neutral-900 flex justify-between items-center text-xs">
        <span className="font-semibold uppercase tracking-wider text-red-600 dark:text-red-400">Voucher Entry: Payment</span>
        <span className="text-neutral-400 dark:text-neutral-500 uppercase">Accounting Voucher</span>
      </header>

      {/* Main container split */}
      <main className="flex-grow flex flex-col lg:flex-row">
        {/* Form area */}
        <section className="flex-grow p-6 flex justify-center items-center">
          <div className="w-full max-w-xl border border-neutral-350 dark:border-neutral-800 bg-white dark:bg-neutral-900 shadow-sm p-6">
            <div className="border-b border-neutral-200 dark:border-neutral-800 pb-2 mb-4 flex justify-between items-center">
              <h1 className="text-sm font-bold uppercase tracking-wider text-neutral-950 dark:text-white">Payment Voucher Creation</h1>
              <span className="text-[10px] text-neutral-400">Voucher Type: PAYMENT</span>
            </div>

            {error && (
              <div className="mb-4 p-2 border border-red-200 bg-red-50 dark:bg-red-950/20 text-red-600 dark:text-red-400 text-xs">
                [ERROR]: {error}
              </div>
            )}
            {success && (
              <div className="mb-4 p-2 border border-green-200 bg-green-50 dark:bg-green-950/20 text-green-600 dark:text-green-400 text-xs">
                [SUCCESS]: {success}
              </div>
            )}

            {loading ? (
              <div className="text-center text-xs p-10 text-neutral-400 uppercase">
                Loading accounts...
              </div>
            ) : (
              <form onSubmit={(e) => { e.preventDefault(); handleSubmit(); }} className="space-y-4 text-xs">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-neutral-400 dark:text-neutral-500 uppercase font-semibold mb-1" htmlFor="v_num">
                      Voucher No. *
                    </label>
                    <input
                      id="v_num"
                      type="text"
                      value={voucherNumber}
                      onChange={(e) => setVoucherNumber(e.target.value)}
                      className="w-full bg-neutral-50 dark:bg-neutral-950 border border-neutral-300 dark:border-neutral-800 p-2.5 rounded-none outline-none focus:border-neutral-950 dark:focus:border-neutral-200"
                      disabled={saving}
                    />
                  </div>

                  <div>
                    <label className="block text-neutral-400 dark:text-neutral-500 uppercase font-semibold mb-1" htmlFor="v_date">
                      Date *
                    </label>
                    <input
                      id="v_date"
                      type="date"
                      value={date}
                      onChange={(e) => setDate(e.target.value)}
                      className="w-full bg-neutral-50 dark:bg-neutral-950 border border-neutral-300 dark:border-neutral-800 p-2.5 rounded-none outline-none focus:border-neutral-950 dark:focus:border-neutral-200 font-mono"
                      disabled={saving}
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-neutral-400 dark:text-neutral-500 uppercase font-semibold mb-1" htmlFor="cr_ledger">
                    Account (Cr) - Cash or Bank *
                  </label>
                  <select
                    id="cr_ledger"
                    value={crLedgerId}
                    onChange={(e) => setCrLedgerId(e.target.value)}
                    className="w-full bg-neutral-50 dark:bg-neutral-950 border border-neutral-300 dark:border-neutral-800 p-2.5 rounded-none outline-none focus:border-neutral-950 dark:focus:border-neutral-200"
                    disabled={saving}
                  >
                    {ledgers.map((l) => (
                      <option key={l.id} value={l.id}>{l.name.toUpperCase()}</option>
                    ))}
                  </select>
                </div>

                <div className="border border-neutral-250 dark:border-neutral-800 p-4 space-y-4 bg-neutral-50 dark:bg-neutral-950/20">
                  <span className="block text-[10px] text-neutral-400 uppercase tracking-wider font-bold">Particulars (Dr)</span>
                  
                  <div>
                    <label className="block text-neutral-400 dark:text-neutral-500 uppercase font-semibold mb-1" htmlFor="dr_ledger">
                      Ledger (Dr) - Supplier or Expense *
                    </label>
                    <select
                      id="dr_ledger"
                      value={drLedgerId}
                      onChange={(e) => setDrLedgerId(e.target.value)}
                      className="w-full bg-white dark:bg-neutral-900 border border-neutral-300 dark:border-neutral-800 p-2.5 rounded-none outline-none focus:border-neutral-950 dark:focus:border-neutral-200"
                      disabled={saving}
                    >
                      {ledgers.map((l) => (
                        <option key={l.id} value={l.id}>{l.name.toUpperCase()}</option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-neutral-400 dark:text-neutral-500 uppercase font-semibold mb-1" htmlFor="v_amount">
                      Amount (₹) *
                    </label>
                    <input
                      id="v_amount"
                      type="text"
                      value={amount}
                      onChange={(e) => setAmount(e.target.value)}
                      placeholder="0.00"
                      className="w-full bg-white dark:bg-neutral-900 border border-neutral-300 dark:border-neutral-800 p-2.5 rounded-none outline-none focus:border-neutral-950 dark:focus:border-neutral-200 font-mono text-right"
                      autoComplete="off"
                      disabled={saving}
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-neutral-400 dark:text-neutral-500 uppercase font-semibold mb-1" htmlFor="v_narr">
                    Narration
                  </label>
                  <textarea
                    id="v_narr"
                    value={narration}
                    onChange={(e) => setNarration(e.target.value)}
                    rows={2}
                    className="w-full bg-neutral-50 dark:bg-neutral-950 border border-neutral-300 dark:border-neutral-800 p-2.5 rounded-none outline-none focus:border-neutral-950 dark:focus:border-neutral-200 font-mono"
                    disabled={saving}
                  />
                </div>

                <div className="pt-2 flex justify-end gap-3">
                  <button
                    type="button"
                    onClick={handleEscape}
                    className="px-4 py-2 border border-neutral-300 dark:border-neutral-700 uppercase font-bold"
                  >
                    Cancel (Esc)
                  </button>
                  <button
                    type="submit"
                    disabled={saving}
                    className="px-4 py-2 bg-neutral-900 hover:bg-neutral-800 dark:bg-neutral-100 dark:hover:bg-neutral-200 text-white dark:text-neutral-900 uppercase font-bold"
                  >
                    {saving ? 'Processing...' : 'Accept (Enter)'}
                  </button>
                </div>
              </form>
            )}
          </div>
        </section>

        {/* Sidebar button bar */}
        <section className="w-full lg:w-48 bg-neutral-100 dark:bg-neutral-900/50 border-t lg:border-t-0 lg:border-l border-neutral-200 dark:border-neutral-800 text-[10px] flex flex-col">
          <div className="p-2 border-b border-neutral-200 dark:border-neutral-800 font-bold text-center uppercase tracking-widest text-neutral-400">
            Voucher Types
          </div>
          <div className="flex flex-row lg:flex-col divide-x lg:divide-x-0 lg:divide-y divide-neutral-200 dark:divide-neutral-800 overflow-x-auto lg:overflow-x-visible">
            <button className="flex-1 p-3 text-left bg-neutral-900 text-white dark:bg-neutral-100 dark:text-neutral-900 uppercase font-bold flex justify-between gap-2 min-w-32 lg:min-w-0">
              <span>Payment</span>
              <kbd className="bg-neutral-800 dark:bg-neutral-200 px-1 border border-neutral-600 dark:border-neutral-400 rounded-sm text-[9px]">F5</kbd>
            </button>
            <button onClick={() => router.push('/vouchers/receipt')} className="flex-1 p-3 text-left hover:bg-neutral-200 dark:hover:bg-neutral-800 uppercase font-bold flex justify-between gap-2 min-w-32 lg:min-w-0">
              <span>Receipt</span>
              <kbd className="bg-white dark:bg-neutral-800 px-1 border border-neutral-300 dark:border-neutral-700 rounded-sm text-[9px]">F6</kbd>
            </button>
            <button onClick={() => router.push('/vouchers/sales')} className="flex-1 p-3 text-left hover:bg-neutral-200 dark:hover:bg-neutral-800 uppercase font-bold flex justify-between gap-2 min-w-32 lg:min-w-0">
              <span>Sales</span>
              <kbd className="bg-white dark:bg-neutral-800 px-1 border border-neutral-300 dark:border-neutral-700 rounded-sm text-[9px]">F8</kbd>
            </button>
            <button onClick={() => router.push('/vouchers/purchase')} className="flex-1 p-3 text-left hover:bg-neutral-200 dark:hover:bg-neutral-800 uppercase font-bold flex justify-between gap-2 min-w-32 lg:min-w-0">
              <span>Purchase</span>
              <kbd className="bg-white dark:bg-neutral-800 px-1 border border-neutral-300 dark:border-neutral-700 rounded-sm text-[9px]">F9</kbd>
            </button>
            <button onClick={handleEscape} className="flex-1 p-3 text-left hover:bg-neutral-200 dark:hover:bg-neutral-800 uppercase font-bold flex justify-between gap-2 min-w-32 lg:min-w-0 border-t border-neutral-200 dark:border-neutral-800">
              <span>Gateway</span>
              <kbd className="bg-white dark:bg-neutral-800 px-1 border border-neutral-300 dark:border-neutral-700 rounded-sm text-[9px]">Esc</kbd>
            </button>
          </div>
        </section>
      </main>

      {/* Footer shortcut bar */}
      <footer className="border-t border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 text-[10px] text-neutral-500 dark:text-neutral-400 py-2.5 px-4">
        <div className="max-w-6xl mx-auto flex flex-wrap gap-x-6 gap-y-1 justify-center md:justify-start">
          <span><kbd className="bg-neutral-100 dark:bg-neutral-800 px-1 border border-neutral-300 dark:border-neutral-700 rounded-sm">Tab</kbd> Navigate</span>
          <span><kbd className="bg-neutral-100 dark:bg-neutral-800 px-1 border border-neutral-300 dark:border-neutral-700 rounded-sm">Enter</kbd> Save / Accept</span>
          <span><kbd className="bg-neutral-100 dark:bg-neutral-800 px-1 border border-neutral-300 dark:border-neutral-700 rounded-sm">Esc</kbd> Back to Gateway</span>
        </div>
      </footer>
    </div>
  );
}
