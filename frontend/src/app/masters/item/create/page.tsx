'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { apiFetch } from '@/lib/api';
import { useKeyboardForm } from '@/hooks/useKeyboardForm';

interface StockGroup {
  id: string;
  name: string;
}

interface Unit {
  id: string;
  name: string;
  description?: string;
}

export default function CreateStockItemPage() {
  const router = useRouter();
  const [stockGroups, setStockGroups] = useState<StockGroup[]>([]);
  const [units, setUnits] = useState<Unit[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  // Form Fields
  const [name, setName] = useState('');
  const [groupId, setGroupId] = useState('');
  const [unitId, setUnitId] = useState('');
  const [sku, setSku] = useState('');
  const [hsnCode, setHsnCode] = useState('');
  const [purchasePrice, setPurchasePrice] = useState('0.00');
  const [sellingPrice, setSellingPrice] = useState('0.00');
  const [quantity, setQuantity] = useState('0.00');
  const [gstPercentage, setGstPercentage] = useState('18.00');

  const formFields = [
    'item_name',
    'item_group',
    'item_unit',
    'item_sku',
    'item_hsn',
    'item_purch_rate',
    'item_sell_rate',
    'item_qty',
    'item_gst',
  ];

  useEffect(() => {
    const fetchMasterData = async () => {
      try {
        const [groupsData, unitsData] = await Promise.all([
          apiFetch('/inventory/groups'),
          apiFetch('/inventory/units'),
        ]);
        setStockGroups(groupsData);
        setUnits(unitsData);
        if (unitsData.length > 0) {
          setUnitId(unitsData[0].id);
        }
        if (groupsData.length > 0) {
          setGroupId(groupsData[0].id);
        }
      } catch (err: any) {
        setError(err.message || 'Failed to load master item parameters.');
      } finally {
        setLoading(false);
      }
    };
    fetchMasterData();
  }, []);

  const handleSubmit = async () => {
    setError(null);
    setSuccess(null);

    if (!name) {
      setError('Item Name is required.');
      return;
    }
    if (!unitId) {
      setError('Unit of Measure is required. Please create a Unit first.');
      return;
    }

    setSaving(true);
    try {
      await apiFetch('/inventory/items', {
        method: 'POST',
        body: JSON.stringify({
          name,
          group_id: groupId || null,
          unit_id: unitId,
          sku: sku.trim() || null,
          hsn_code: hsnCode.trim() || null,
          purchase_price: parseFloat(purchasePrice) || 0.00,
          selling_price: parseFloat(sellingPrice) || 0.00,
          quantity: parseFloat(quantity) || 0.00,
          gst_percentage: parseFloat(gstPercentage) || 0.00,
        }),
      });
      setSuccess(`Stock Item "${name}" created successfully!`);
      // Reset
      setName('');
      setSku('');
      setHsnCode('');
      setPurchasePrice('0.00');
      setSellingPrice('0.00');
      setQuantity('0.00');
      focusFirstField();
    } catch (err: any) {
      setError(err.message || 'Failed to create stock item.');
    } finally {
      setSaving(false);
    }
  };

  const handleEscape = () => {
    router.push('/gateway');
  };

  useKeyboardForm({
    onSubmit: handleSubmit,
    onEscape: handleEscape,
    fields: formFields,
  });

  const focusFirstField = () => {
    setTimeout(() => {
      const el = document.getElementById('item_name');
      if (el) {
        el.focus();
        if (el instanceof HTMLInputElement) el.select();
      }
    }, 50);
  };

  useEffect(() => {
    if (!loading) {
      focusFirstField();
    }
  }, [loading]);

  return (
    <div className="min-h-screen bg-neutral-50 dark:bg-neutral-950 flex flex-col justify-between font-mono text-neutral-800 dark:text-neutral-200">
      {/* Header */}
      <header className="border-b border-neutral-200 dark:border-neutral-800 px-6 py-3 bg-white dark:bg-neutral-900 flex justify-between items-center text-xs">
        <span className="font-semibold uppercase tracking-wider">SmartERP Masters</span>
        <span className="text-neutral-400 dark:text-neutral-500 uppercase">Stock Item Creation</span>
      </header>

      {/* Form Container */}
      <main className="flex-grow flex items-center justify-center p-4">
        <div className="w-full max-w-xl border border-neutral-350 dark:border-neutral-800 bg-white dark:bg-neutral-900 shadow-sm p-6">
          <div className="border-b border-neutral-200 dark:border-neutral-800 pb-2 mb-4 flex justify-between items-center">
            <h1 className="text-sm font-bold uppercase tracking-wide">Stock Item Creation</h1>
            <span className="text-[10px] text-neutral-400">Press [Esc] to exit</span>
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
              Loading inventory configurations...
            </div>
          ) : units.length === 0 ? (
            <div className="text-center text-xs p-10 flex flex-col gap-3 items-center">
              <span className="text-neutral-400 uppercase">You must create a Unit of Measure (e.g. PCS, KG) first.</span>
              <button
                onClick={() => router.push('/masters/unit/create')}
                className="px-4 py-2 bg-neutral-900 dark:bg-neutral-100 text-white dark:text-neutral-900 uppercase font-bold text-[10px]"
              >
                Create Unit (Alt+U)
              </button>
            </div>
          ) : (
            <form onSubmit={(e) => { e.preventDefault(); handleSubmit(); }} className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
              <div className="md:col-span-2">
                <label className="block text-neutral-400 dark:text-neutral-500 uppercase font-semibold mb-1" htmlFor="item_name">
                  Item Name *
                </label>
                <input
                  id="item_name"
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full bg-neutral-50 dark:bg-neutral-950 border border-neutral-300 dark:border-neutral-800 p-2.5 rounded-none outline-none focus:border-neutral-950 dark:focus:border-neutral-200"
                  autoComplete="off"
                  disabled={saving}
                />
              </div>

              <div>
                <label className="block text-neutral-400 dark:text-neutral-500 uppercase font-semibold mb-1" htmlFor="item_group">
                  Stock Group
                </label>
                <select
                  id="item_group"
                  value={groupId}
                  onChange={(e) => setGroupId(e.target.value)}
                  className="w-full bg-neutral-50 dark:bg-neutral-950 border border-neutral-300 dark:border-neutral-800 p-2.5 rounded-none outline-none focus:border-neutral-950 dark:focus:border-neutral-200"
                  disabled={saving}
                >
                  <option value="">Primary (No Group)</option>
                  {stockGroups.map((group) => (
                    <option key={group.id} value={group.id}>
                      {group.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-neutral-400 dark:text-neutral-500 uppercase font-semibold mb-1" htmlFor="item_unit">
                  Unit of Measure *
                </label>
                <select
                  id="item_unit"
                  value={unitId}
                  onChange={(e) => setUnitId(e.target.value)}
                  className="w-full bg-neutral-50 dark:bg-neutral-950 border border-neutral-300 dark:border-neutral-800 p-2.5 rounded-none outline-none focus:border-neutral-950 dark:focus:border-neutral-200"
                  disabled={saving}
                >
                  {units.map((unit) => (
                    <option key={unit.id} value={unit.id}>
                      {unit.name} {unit.description ? `(${unit.description})` : ''}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-neutral-400 dark:text-neutral-500 uppercase font-semibold mb-1" htmlFor="item_sku">
                  SKU / Barcode
                </label>
                <input
                  id="item_sku"
                  type="text"
                  value={sku}
                  onChange={(e) => setSku(e.target.value)}
                  className="w-full bg-neutral-50 dark:bg-neutral-950 border border-neutral-300 dark:border-neutral-800 p-2.5 rounded-none outline-none focus:border-neutral-950 dark:focus:border-neutral-200"
                  autoComplete="off"
                  disabled={saving}
                />
              </div>

              <div>
                <label className="block text-neutral-400 dark:text-neutral-500 uppercase font-semibold mb-1" htmlFor="item_hsn">
                  HSN / SAC Code
                </label>
                <input
                  id="item_hsn"
                  type="text"
                  value={hsnCode}
                  onChange={(e) => setHsnCode(e.target.value)}
                  className="w-full bg-neutral-50 dark:bg-neutral-950 border border-neutral-300 dark:border-neutral-800 p-2.5 rounded-none outline-none focus:border-neutral-950 dark:focus:border-neutral-200"
                  autoComplete="off"
                  disabled={saving}
                />
              </div>

              <div>
                <label className="block text-neutral-400 dark:text-neutral-500 uppercase font-semibold mb-1" htmlFor="item_purch_rate">
                  Purchase Rate
                </label>
                <input
                  id="item_purch_rate"
                  type="text"
                  value={purchasePrice}
                  onChange={(e) => setPurchasePrice(e.target.value)}
                  className="w-full bg-neutral-50 dark:bg-neutral-950 border border-neutral-300 dark:border-neutral-800 p-2.5 rounded-none outline-none focus:border-neutral-950 dark:focus:border-neutral-200 text-right"
                  autoComplete="off"
                  disabled={saving}
                />
              </div>

              <div>
                <label className="block text-neutral-400 dark:text-neutral-500 uppercase font-semibold mb-1" htmlFor="item_sell_rate">
                  Selling Rate
                </label>
                <input
                  id="item_sell_rate"
                  type="text"
                  value={sellingPrice}
                  onChange={(e) => setSellingPrice(e.target.value)}
                  className="w-full bg-neutral-50 dark:bg-neutral-950 border border-neutral-300 dark:border-neutral-800 p-2.5 rounded-none outline-none focus:border-neutral-950 dark:focus:border-neutral-200 text-right"
                  autoComplete="off"
                  disabled={saving}
                />
              </div>

              <div>
                <label className="block text-neutral-400 dark:text-neutral-500 uppercase font-semibold mb-1" htmlFor="item_qty">
                  Opening Balance (Qty)
                </label>
                <input
                  id="item_qty"
                  type="text"
                  value={quantity}
                  onChange={(e) => setQuantity(e.target.value)}
                  className="w-full bg-neutral-50 dark:bg-neutral-950 border border-neutral-300 dark:border-neutral-800 p-2.5 rounded-none outline-none focus:border-neutral-950 dark:focus:border-neutral-200 text-right"
                  autoComplete="off"
                  disabled={saving}
                />
              </div>

              <div>
                <label className="block text-neutral-400 dark:text-neutral-500 uppercase font-semibold mb-1" htmlFor="item_gst">
                  GST Percentage (%)
                </label>
                <input
                  id="item_gst"
                  type="text"
                  value={gstPercentage}
                  onChange={(e) => setGstPercentage(e.target.value)}
                  className="w-full bg-neutral-50 dark:bg-neutral-950 border border-neutral-300 dark:border-neutral-800 p-2.5 rounded-none outline-none focus:border-neutral-950 dark:focus:border-neutral-200 text-right"
                  autoComplete="off"
                  disabled={saving}
                />
              </div>

              <div className="md:col-span-2 pt-4 flex justify-end gap-3">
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
                  {saving ? 'Saving...' : 'Accept Item (Enter)'}
                </button>
              </div>
            </form>
          )}
        </div>
      </main>

      {/* Footer shortcut bar */}
      <footer className="border-t border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 text-[10px] text-neutral-500 dark:text-neutral-400 py-2.5 px-4">
        <div className="max-w-6xl mx-auto flex flex-wrap gap-x-6 gap-y-1 justify-center md:justify-start">
          <span><kbd className="bg-neutral-100 dark:bg-neutral-800 px-1 border border-neutral-300 dark:border-neutral-700 rounded-sm">Tab</kbd> Navigate fields</span>
          <span><kbd className="bg-neutral-100 dark:bg-neutral-800 px-1 border border-neutral-300 dark:border-neutral-700 rounded-sm">Enter</kbd> Save / Accept</span>
          <span><kbd className="bg-neutral-100 dark:bg-neutral-800 px-1 border border-neutral-300 dark:border-neutral-700 rounded-sm">Esc</kbd> Back to Gateway</span>
        </div>
      </footer>
    </div>
  );
}
