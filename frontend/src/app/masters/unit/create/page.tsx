'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { apiFetch } from '@/lib/api';
import { useKeyboardForm } from '@/hooks/useKeyboardForm';

export default function CreateUnitPage() {
  const router = useRouter();
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  // Form Fields
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');

  const formFields = ['unit_name', 'unit_desc'];

  const handleSubmit = async () => {
    setError(null);
    setSuccess(null);

    if (!name) {
      setError('Unit Symbol is required (e.g. PCS).');
      return;
    }

    setSaving(true);
    try {
      await apiFetch('/inventory/units', {
        method: 'POST',
        body: JSON.stringify({
          name: name.trim().toUpperCase(),
          description: description.trim(),
        }),
      });
      setSuccess(`Unit "${name.toUpperCase()}" created successfully!`);
      setName('');
      setDescription('');
      focusFirstField();
    } catch (err: any) {
      setError(err.message || 'Failed to create unit of measure.');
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
      const el = document.getElementById('unit_name');
      if (el) {
        el.focus();
        if (el instanceof HTMLInputElement) el.select();
      }
    }, 50);
  };

  useEffect(() => {
    focusFirstField();
  }, []);

  return (
    <div className="min-h-screen bg-neutral-50 dark:bg-neutral-950 flex flex-col justify-between font-mono text-neutral-800 dark:text-neutral-200">
      {/* Header */}
      <header className="border-b border-neutral-200 dark:border-neutral-800 px-6 py-3 bg-white dark:bg-neutral-900 flex justify-between items-center text-xs">
        <span className="font-semibold uppercase tracking-wider">SmartERP Masters</span>
        <span className="text-neutral-400 dark:text-neutral-500 uppercase">Unit Creation</span>
      </header>

      {/* Form Area */}
      <main className="flex-grow flex items-center justify-center p-4">
        <div className="w-full max-w-md border border-neutral-350 dark:border-neutral-800 bg-white dark:bg-neutral-900 shadow-sm p-6">
          <div className="border-b border-neutral-200 dark:border-neutral-800 pb-2 mb-4 flex justify-between items-center">
            <h1 className="text-sm font-bold uppercase tracking-wide">Unit Creation</h1>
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

          <form onSubmit={(e) => { e.preventDefault(); handleSubmit(); }} className="space-y-4 text-xs">
            <div>
              <label className="block text-neutral-400 dark:text-neutral-500 uppercase font-semibold mb-1" htmlFor="unit_name">
                Unit Symbol *
              </label>
              <input
                id="unit_name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. PCS, KG, BOX"
                className="w-full bg-neutral-50 dark:bg-neutral-950 border border-neutral-300 dark:border-neutral-800 p-2.5 rounded-none outline-none focus:border-neutral-950 dark:focus:border-neutral-200 uppercase"
                autoComplete="off"
                disabled={saving}
              />
            </div>

            <div>
              <label className="block text-neutral-400 dark:text-neutral-500 uppercase font-semibold mb-1" htmlFor="unit_desc">
                Formal Name / Description
              </label>
              <input
                id="unit_desc"
                type="text"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="e.g. Pieces, Kilograms"
                className="w-full bg-neutral-50 dark:bg-neutral-950 border border-neutral-300 dark:border-neutral-800 p-2.5 rounded-none outline-none focus:border-neutral-950 dark:focus:border-neutral-200"
                autoComplete="off"
                disabled={saving}
              />
            </div>

            <div className="pt-4 flex justify-end gap-3">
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
                {saving ? 'Saving...' : 'Accept Unit (Enter)'}
              </button>
            </div>
          </form>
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
