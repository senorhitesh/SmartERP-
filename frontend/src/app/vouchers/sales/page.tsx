'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { apiFetch } from '@/lib/api';
import { useKeyboardForm } from '@/hooks/useKeyboardForm';

interface Ledger {
  id: string;
  name: string;
}

interface StockItem {
  id: string;
  name: string;
  quantity: number;
  selling_price: number;
  gst_percentage: number;
}

export default function SalesVoucherPage() {
  const router = useRouter();
  const [ledgers, setLedgers] = useState<Ledger[]>([]);
  const [stockItems, setStockItems] = useState<StockItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  // Form Fields
  const [voucherNumber, setVoucherNumber] = useState('');
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [customerLedgerId, setCustomerLedgerId] = useState('');
  const [salesLedgerId, setSalesLedgerId] = useState('');
  const [itemId, setItemId] = useState('');
  const [quantity, setQuantity] = useState('1.00');
  const [rate, setRate] = useState('0.00');
  const [narration, setNarration] = useState('');

  // Calculations
  const [subtotal, setSubtotal] = useState(0.0);
  const [gstRate, setGstRate] = useState(0.0);
  const [cgst, setCgst] = useState(0.0);
  const [sgst, setSgst] = useState(0.0);
  const [total, setTotal] = useState(0.0);

  const formFields = [
    'v_num',
    'v_date',
    'cust_ledger',
    'sales_ledger',
    'item_select',
    'item_qty',
    'item_rate',
    'v_narr',
  ];

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [ledgersData, itemsData] = await Promise.all([
          apiFetch('/ledgers'),
          apiFetch('/inventory/items'),
        ]);
        
        setLedgers(ledgersData);
        setStockItems(itemsData);
        
        if (ledgersData.length > 0) {
          // Pre-select Customer (under Sundry Debtors) and Sales (under Income) if exists
          const cust = ledgersData.find((l: any) => l.name.toLowerCase().includes('customer') || l.group_id === ledgersData[0].group_id);
          const sales = ledgersData.find((l: any) => l.name.toLowerCase().includes('sales'));
          setCustomerLedgerId(cust ? cust.id : ledgersData[0].id);
          setSalesLedgerId(sales ? sales.id : ledgersData[0].id);
        }

        if (itemsData.length > 0) {
          setItemId(itemsData[0].id);
          setRate(itemsData[0].selling_price.toFixed(2));
          setGstRate(itemsData[0].gst_percentage);
        }

        setVoucherNumber(`SAL-${Date.now().toString().slice(-6)}`);
      } catch (err: any) {
        setError(err.message || 'Failed to load details.');
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  // Update calculations when qty, rate, or item change
  useEffect(() => {
    const qtyVal = parseFloat(quantity) || 0;
    const rateVal = parseFloat(rate) || 0;
    const sub = qtyVal * rateVal;
    const tax = sub * (gstRate / 100);
    const halfTax = tax / 2;

    setSubtotal(sub);
    setCgst(halfTax);
    setSgst(halfTax);
    setTotal(sub + tax);
  }, [quantity, rate, gstRate]);

  // Update rates when active stock item changes
  const handleItemChange = (selectedId: string) => {
    setItemId(selectedId);
    const item = stockItems.find((i) => i.id === selectedId);
    if (item) {
      setRate(item.selling_price.toFixed(2));
      setGstRate(item.gst_percentage);
    }
  };

  const handleSubmit = async () => {
    setError(null);
    setSuccess(null);

    if (!customerLedgerId || !salesLedgerId || !itemId || parseFloat(quantity) <= 0 || parseFloat(rate) <= 0) {
      setError('Please complete all form fields with valid items and amounts.');
      return;
    }

    setSaving(true);
    try {
      // Find default CGST / SGST ledgers or create them dynamically if needed.
      // For simplicity, we assign the tax split to the Sales/Income ledger or split it.
      // Tally vouchers post Dr Customer (Total), Cr Sales (Subtotal), Cr CGST, Cr SGST
      const ledgerEntries = [
        { ledger_id: customerLedgerId, amount: total, entry_type: 'Dr' },
        { ledger_id: salesLedgerId, amount: subtotal, entry_type: 'Cr' },
      ];

      // Add default tax post entries to Sales/Income ledger if no separate GST ledger is specified
      if (cgst > 0 || sgst > 0) {
        // Post CGST and SGST to sales ledger as well, or a system tax account if found
        const taxLedger = ledgers.find((l) => l.name.toLowerCase().includes('tax') || l.name.toLowerCase().includes('gst'));
        const targetTaxLedgerId = taxLedger ? taxLedger.id : salesLedgerId;
        
        ledgerEntries.push({ ledger_id: targetTaxLedgerId, amount: cgst + sgst, entry_type: 'Cr' });
      }

      await apiFetch('/vouchers', {
        method: 'POST',
        body: JSON.stringify({
          voucher_type: 'Sales',
          voucher_number: voucherNumber,
          date,
          narration,
          ledger_entries: ledgerEntries,
          inventory_entries: [
            {
              stock_item_id: itemId,
              quantity: parseFloat(quantity),
              rate: parseFloat(rate),
              amount: subtotal,
            },
          ],
        }),
      });

      setSuccess(`Sales Voucher / Invoice ${voucherNumber} generated successfully!`);
      setVoucherNumber(`SAL-${Date.now().toString().slice(-6)}`);
      setQuantity('1.00');
      setNarration('');
      focusFirstField();
    } catch (err: any) {
      setError(err.message || 'Failed to record sales voucher.');
    } finally {
      setSaving(false);
    }
  };

  const handleEscape = () => {
    router.push('/gateway');
  };

  // Bind global F-keys
  useEffect(() => {
    const handleGlobalShortcuts = (e: KeyboardEvent) => {
      if (e.key === 'F5') { e.preventDefault(); router.push('/vouchers/payment'); }
      else if (e.key === 'F6') { e.preventDefault(); router.push('/vouchers/receipt'); }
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
        <span className="font-semibold uppercase tracking-wider text-blue-600 dark:text-blue-400">Voucher Entry: Sales (Customer Bill)</span>
        <span className="text-neutral-400 dark:text-neutral-500 uppercase">Billing Voucher</span>
      </header>

      {/* Main split */}
      <main className="flex-grow flex flex-col lg:flex-row">
        {/* Form area */}
        <section className="flex-grow p-6 flex justify-center items-center">
          <div className="w-full max-w-2xl border border-neutral-350 dark:border-neutral-800 bg-white dark:bg-neutral-900 shadow-sm p-6">
            <div className="border-b border-neutral-200 dark:border-neutral-800 pb-2 mb-4 flex justify-between items-center">
              <h1 className="text-sm font-bold uppercase tracking-wider text-neutral-950 dark:text-white">Sales Invoice Creation</h1>
              <span className="text-[10px] text-neutral-400">Voucher Type: SALES</span>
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
                Loading sales details...
              </div>
            ) : stockItems.length === 0 ? (
              <div className="text-center text-xs p-10 flex flex-col gap-3 items-center">
                <span className="text-neutral-400 uppercase">You must create a Stock Item (under Masters) before selling.</span>
                <button
                  onClick={() => router.push('/masters/item/create')}
                  className="px-4 py-2 bg-neutral-900 dark:bg-neutral-100 text-white dark:text-neutral-900 uppercase font-bold text-[10px]"
                >
                  Create Stock Item (Alt+S)
                </button>
              </div>
            ) : (
              <form onSubmit={(e) => { e.preventDefault(); handleSubmit(); }} className="space-y-4 text-xs">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-neutral-400 dark:text-neutral-500 uppercase font-semibold mb-1" htmlFor="v_num">
                      Invoice No. *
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

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-neutral-400 dark:text-neutral-500 uppercase font-semibold mb-1" htmlFor="cust_ledger">
                      Customer Ledger (Dr) *
                    </label>
                    <select
                      id="cust_ledger"
                      value={customerLedgerId}
                      onChange={(e) => setCustomerLedgerId(e.target.value)}
                      className="w-full bg-neutral-50 dark:bg-neutral-950 border border-neutral-300 dark:border-neutral-800 p-2.5 rounded-none outline-none focus:border-neutral-950 dark:focus:border-neutral-200"
                      disabled={saving}
                    >
                      {ledgers.map((l) => (
                        <option key={l.id} value={l.id}>{l.name.toUpperCase()}</option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-neutral-400 dark:text-neutral-500 uppercase font-semibold mb-1" htmlFor="sales_ledger">
                      Sales Ledger (Cr) *
                    </label>
                    <select
                      id="sales_ledger"
                      value={salesLedgerId}
                      onChange={(e) => setSalesLedgerId(e.target.value)}
                      className="w-full bg-neutral-50 dark:bg-neutral-950 border border-neutral-300 dark:border-neutral-800 p-2.5 rounded-none outline-none focus:border-neutral-950 dark:focus:border-neutral-200"
                      disabled={saving}
                    >
                      {ledgers.map((l) => (
                        <option key={l.id} value={l.id}>{l.name.toUpperCase()}</option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Inventory Item Area */}
                <div className="border border-neutral-250 dark:border-neutral-800 p-4 space-y-4 bg-neutral-50 dark:bg-neutral-950/20">
                  <span className="block text-[10px] text-neutral-400 uppercase tracking-wider font-bold">Billing Items (Inventory)</span>
                  
                  <div>
                    <label className="block text-neutral-400 dark:text-neutral-500 uppercase font-semibold mb-1" htmlFor="item_select">
                      Stock Item *
                    </label>
                    <select
                      id="item_select"
                      value={itemId}
                      onChange={(e) => handleItemChange(e.target.value)}
                      className="w-full bg-white dark:bg-neutral-900 border border-neutral-300 dark:border-neutral-800 p-2.5 rounded-none outline-none focus:border-neutral-950 dark:focus:border-neutral-200"
                      disabled={saving}
                    >
                      {stockItems.map((i) => (
                        <option key={i.id} value={i.id}>
                          {i.name.toUpperCase()} (Stock: {i.quantity})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-neutral-400 dark:text-neutral-500 uppercase font-semibold mb-1" htmlFor="item_qty">
                        Quantity *
                      </label>
                      <input
                        id="item_qty"
                        type="text"
                        value={quantity}
                        onChange={(e) => setQuantity(e.target.value)}
                        className="w-full bg-white dark:bg-neutral-900 border border-neutral-300 dark:border-neutral-800 p-2.5 rounded-none outline-none focus:border-neutral-950 dark:focus:border-neutral-200 text-right font-mono"
                        autoComplete="off"
                        disabled={saving}
                      />
                    </div>

                    <div>
                      <label className="block text-neutral-400 dark:text-neutral-500 uppercase font-semibold mb-1" htmlFor="item_rate">
                        Selling Rate (₹) *
                      </label>
                      <input
                        id="item_rate"
                        type="text"
                        value={rate}
                        onChange={(e) => setRate(e.target.value)}
                        className="w-full bg-white dark:bg-neutral-900 border border-neutral-300 dark:border-neutral-800 p-2.5 rounded-none outline-none focus:border-neutral-950 dark:focus:border-neutral-200 text-right font-mono"
                        autoComplete="off"
                        disabled={saving}
                      />
                    </div>
                  </div>
                </div>

                {/* Tax & Bill Summary Box */}
                <div className="border border-neutral-300 dark:border-neutral-800 bg-neutral-100 dark:bg-neutral-900/50 p-4 text-[11px] space-y-2 font-mono">
                  <div className="flex justify-between">
                    <span className="text-neutral-400 uppercase">Subtotal (Taxable Value):</span>
                    <span>₹ {subtotal.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-neutral-400 uppercase">CGST ({gstRate / 2}%):</span>
                    <span>₹ {cgst.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-neutral-400 uppercase">SGST ({gstRate / 2}%):</span>
                    <span>₹ {sgst.toFixed(2)}</span>
                  </div>
                  <div className="border-t border-neutral-200 dark:border-neutral-700 pt-2 flex justify-between font-bold text-neutral-950 dark:text-white text-xs">
                    <span className="uppercase">Total Invoice Amount:</span>
                    <span>₹ {total.toFixed(2)}</span>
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
                    {saving ? 'Saving...' : 'Accept Invoice (Enter)'}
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
            <button onClick={() => router.push('/vouchers/payment')} className="flex-1 p-3 text-left hover:bg-neutral-200 dark:hover:bg-neutral-800 uppercase font-bold flex justify-between gap-2 min-w-32 lg:min-w-0">
              <span>Payment</span>
              <kbd className="bg-white dark:bg-neutral-800 px-1 border border-neutral-300 dark:border-neutral-700 rounded-sm text-[9px]">F5</kbd>
            </button>
            <button onClick={() => router.push('/vouchers/receipt')} className="flex-1 p-3 text-left hover:bg-neutral-200 dark:hover:bg-neutral-800 uppercase font-bold flex justify-between gap-2 min-w-32 lg:min-w-0">
              <span>Receipt</span>
              <kbd className="bg-white dark:bg-neutral-800 px-1 border border-neutral-300 dark:border-neutral-700 rounded-sm text-[9px]">F6</kbd>
            </button>
            <button className="flex-1 p-3 text-left bg-neutral-900 text-white dark:bg-neutral-100 dark:text-neutral-900 uppercase font-bold flex justify-between gap-2 min-w-32 lg:min-w-0">
              <span>Sales</span>
              <kbd className="bg-neutral-800 dark:bg-neutral-200 px-1 border border-neutral-600 dark:border-neutral-400 rounded-sm text-[9px]">F8</kbd>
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
