'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { apiFetch } from '@/lib/api';
import { useKeyboardForm } from '@/hooks/useKeyboardForm';

interface Ledger {
  id: string;
  name: string;
  group_id: string;
  opening_balance: number;
  balance_type: string;
  is_system: boolean;
}

interface Group {
  id: string;
  name: string;
}

export default function AlterLedgerPage() {
  const router = useRouter();
  const [ledgers, setLedgers] = useState<Ledger[]>([]);
  const [groups, setGroups] = useState<Group[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [error, setError] = useState<string | null>(null);

  // Altering mode state
  const [showAlterForm, setShowAlterForm] = useState(false);
  const [name, setName] = useState('');
  const [groupId, setGroupId] = useState('');
  const [openingBalance, setOpeningBalance] = useState('0.00');
  const [balanceType, setBalanceType] = useState('Dr');
  const [saving, setSaving] = useState(false);

  const formFields = ['alter_name', 'alter_group', 'alter_bal', 'alter_bal_type'];

  const fetchLedgerData = async () => {
    setLoading(true);
    setError(null);
    try {
      const [ledgersData, groupsData] = await Promise.all([
        apiFetch('/ledgers'),
        apiFetch('/ledgers/groups'),
      ]);
      setLedgers(ledgersData);
      setGroups(groupsData);
      if (ledgersData.length > 0) {
        setSelectedIndex(0);
      }
    } catch (err: any) {
      setError(err.message || 'Failed to fetch ledger information.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLedgerData();
  }, []);

  // Keyboard navigation for the Ledger List
  useEffect(() => {
    if (showAlterForm) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        setSelectedIndex((prev) => (ledgers.length > 0 ? Math.min(prev + 1, ledgers.length - 1) : 0));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setSelectedIndex((prev) => Math.max(prev - 1, 0));
      } else if (e.key === 'Enter') {
        e.preventDefault();
        if (ledgers.length > 0 && ledgers[selectedIndex]) {
          openAlter(ledgers[selectedIndex]);
        }
      } else if (e.key === 'Escape') {
        e.preventDefault();
        router.push('/gateway');
      } else if (e.altKey && e.key.toLowerCase() === 'd') {
        e.preventDefault();
        if (ledgers.length > 0 && ledgers[selectedIndex]) {
          handleDelete(ledgers[selectedIndex]);
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [ledgers, selectedIndex, showAlterForm]);

  const openAlter = (ledger: Ledger) => {
    setError(null);
    setName(ledger.name);
    setGroupId(ledger.group_id);
    setOpeningBalance(ledger.opening_balance.toFixed(2));
    setBalanceType(ledger.balance_type);
    setShowAlterForm(true);
    setTimeout(() => {
      const el = document.getElementById('alter_name');
      if (el) el.focus();
    }, 50);
  };

  const handleAlterSubmit = async () => {
    const selectedLedger = ledgers[selectedIndex];
    if (!selectedLedger) return;

    if (!name || !groupId) {
      setError('Ledger name and group are required.');
      return;
    }

    setSaving(true);
    try {
      await apiFetch(`/ledgers/${selectedLedger.id}`, {
        method: 'PUT',
        body: JSON.stringify({
          name,
          group_id: groupId,
          opening_balance: parseFloat(openingBalance) || 0.00,
          balance_type: balanceType,
        }),
      });
      setShowAlterForm(false);
      fetchLedgerData();
    } catch (err: any) {
      setError(err.message || 'Failed to update ledger.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (ledger: Ledger) => {
    if (ledger.is_system) {
      setError(`System ledger "${ledger.name}" cannot be deleted.`);
      return;
    }

    if (window.confirm(`Are you sure you want to delete ledger "${ledger.name}"?`)) {
      try {
        await apiFetch(`/ledgers/${ledger.id}`, {
          method: 'DELETE',
        });
        fetchLedgerData();
      } catch (err: any) {
        setError(err.message || 'Failed to delete ledger.');
      }
    }
  };

  useKeyboardForm({
    onSubmit: handleAlterSubmit,
    onEscape: () => setShowAlterForm(false),
    fields: formFields,
  });

  const getGroupName = (id: string) => {
    const group = groups.find((g) => g.id === id);
    return group ? group.name : 'Unknown Group';
  };

  return (
    <div className="min-h-screen bg-neutral-50 dark:bg-neutral-950 flex flex-col justify-between font-mono text-neutral-800 dark:text-neutral-200">
      {/* Header */}
      <header className="border-b border-neutral-200 dark:border-neutral-800 px-6 py-3 bg-white dark:bg-neutral-900 flex justify-between items-center text-xs">
        <span className="font-semibold uppercase tracking-wider">SmartERP Masters</span>
        <span className="text-neutral-400 dark:text-neutral-500 uppercase">Alter / Delete Ledger</span>
      </header>

      {/* Main Grid View */}
      <main className="flex-grow flex items-center justify-center p-4">
        {showAlterForm ? (
          /* Inline Alter Form Box */
          <div className="w-full max-w-lg border border-neutral-300 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-6 shadow-sm">
            <h2 className="text-xs font-bold uppercase tracking-wide border-b border-neutral-200 dark:border-neutral-800 pb-2 mb-4">
              Alter Ledger: {ledgers[selectedIndex]?.name}
            </h2>

            {error && (
              <div className="mb-4 p-2 border border-red-200 bg-red-50 dark:bg-red-950/20 text-red-600 dark:text-red-400 text-xs">
                [ERROR]: {error}
              </div>
            )}

            <form onSubmit={(e) => { e.preventDefault(); handleAlterSubmit(); }} className="space-y-4 text-xs">
              <div>
                <label className="block text-neutral-400 dark:text-neutral-500 uppercase font-semibold mb-1" htmlFor="alter_name">
                  Ledger Name *
                </label>
                <input
                  id="alter_name"
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  disabled={ledgers[selectedIndex]?.is_system || saving}
                  className="w-full bg-neutral-50 dark:bg-neutral-950 border border-neutral-300 dark:border-neutral-800 p-2.5 rounded-none outline-none focus:border-neutral-950 dark:focus:border-neutral-200 disabled:opacity-60"
                  autoComplete="off"
                />
                {ledgers[selectedIndex]?.is_system && (
                  <p className="text-[10px] text-yellow-600 dark:text-yellow-500 mt-1">System ledger names cannot be altered.</p>
                )}
              </div>

              <div>
                <label className="block text-neutral-400 dark:text-neutral-500 uppercase font-semibold mb-1" htmlFor="alter_group">
                  Under Group *
                </label>
                <select
                  id="alter_group"
                  value={groupId}
                  onChange={(e) => setGroupId(e.target.value)}
                  disabled={saving}
                  className="w-full bg-neutral-50 dark:bg-neutral-950 border border-neutral-300 dark:border-neutral-800 p-2.5 rounded-none outline-none focus:border-neutral-950 dark:focus:border-neutral-200"
                >
                  {groups.map((group) => (
                    <option key={group.id} value={group.id}>
                      {group.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-neutral-400 dark:text-neutral-500 uppercase font-semibold mb-1" htmlFor="alter_bal">
                    Opening Balance
                  </label>
                  <input
                    id="alter_bal"
                    type="text"
                    value={openingBalance}
                    onChange={(e) => setOpeningBalance(e.target.value)}
                    disabled={saving}
                    className="w-full bg-neutral-50 dark:bg-neutral-950 border border-neutral-300 dark:border-neutral-800 p-2.5 rounded-none outline-none focus:border-neutral-950 dark:focus:border-neutral-200 text-right"
                    autoComplete="off"
                  />
                </div>

                <div>
                  <label className="block text-neutral-400 dark:text-neutral-500 uppercase font-semibold mb-1" htmlFor="alter_bal_type">
                    Balance Type
                  </label>
                  <select
                    id="alter_bal_type"
                    value={balanceType}
                    onChange={(e) => setBalanceType(e.target.value)}
                    disabled={saving}
                    className="w-full bg-neutral-50 dark:bg-neutral-950 border border-neutral-300 dark:border-neutral-800 p-2.5 rounded-none outline-none focus:border-neutral-950 dark:focus:border-neutral-200"
                  >
                    <option value="Dr">Dr</option>
                    <option value="Cr">Cr</option>
                  </select>
                </div>
              </div>

              <div className="pt-4 flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setShowAlterForm(false)}
                  className="px-4 py-2 border border-neutral-300 dark:border-neutral-700 uppercase font-bold"
                >
                  Cancel (Esc)
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-4 py-2 bg-neutral-900 hover:bg-neutral-850 dark:bg-neutral-100 dark:hover:bg-neutral-200 text-white dark:text-neutral-900 uppercase font-bold"
                >
                  {saving ? 'Updating...' : 'Accept Changes (Enter)'}
                </button>
              </div>
            </form>
          </div>
        ) : (
          /* Ledger Selection list UI */
          <div className="w-full max-w-2xl border border-neutral-350 dark:border-neutral-800 bg-white dark:bg-neutral-900 shadow-sm">
            <div className="bg-neutral-900 text-white dark:bg-neutral-800 dark:text-neutral-100 p-3 text-xs font-bold uppercase tracking-wider flex justify-between">
              <span>List of Ledgers</span>
              <span>Alter / Delete</span>
            </div>

            {error && (
              <div className="p-3 border-b border-red-200 bg-red-50 dark:bg-red-950/20 text-red-600 dark:text-red-400 text-xs">
                [ERROR]: {error}
              </div>
            )}

            {loading ? (
              <div className="p-10 text-center text-xs text-neutral-400 uppercase">
                Loading ledgers...
              </div>
            ) : ledgers.length === 0 ? (
              <div className="p-10 text-center text-xs text-neutral-400 uppercase">
                No ledgers found. Press [Esc] to exit.
              </div>
            ) : (
              <div className="max-h-80 overflow-y-auto">
                <table className="w-full text-xs text-left border-collapse">
                  <thead>
                    <tr className="border-b border-neutral-200 dark:border-neutral-800 text-[10px] text-neutral-400 uppercase font-bold">
                      <th className="p-3 w-12 text-center">No.</th>
                      <th className="p-3">Ledger Name</th>
                      <th className="p-3 w-40">Group</th>
                      <th className="p-3 w-32 text-right">Opening Bal</th>
                    </tr>
                  </thead>
                  <tbody>
                    {ledgers.map((ledger, index) => (
                      <tr
                        key={ledger.id}
                        onClick={() => openAlter(ledger)}
                        onMouseEnter={() => setSelectedIndex(index)}
                        className={`cursor-pointer transition-all border-b border-neutral-100 dark:border-neutral-900 ${
                          index === selectedIndex
                            ? 'bg-neutral-900 text-white dark:bg-neutral-100 dark:text-neutral-900 font-bold'
                            : 'hover:bg-neutral-50 dark:hover:bg-neutral-950'
                        }`}
                      >
                        <td className="p-3 text-center">{index + 1}</td>
                        <td className="p-3 uppercase">
                          {ledger.name} {ledger.is_system && <span className="text-[9px] text-neutral-400 font-normal">[SYSTEM]</span>}
                        </td>
                        <td className="p-3 uppercase">{getGroupName(ledger.group_id)}</td>
                        <td className="p-3 text-right uppercase">
                          {ledger.opening_balance.toFixed(2)} {ledger.balance_type}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            <div className="border-t border-neutral-200 dark:border-neutral-800 p-3 bg-neutral-50 dark:bg-neutral-950/50 flex justify-between items-center text-[10px]">
              <span className="text-neutral-400 uppercase">
                {ledgers.length} Ledgers Active
              </span>
              <div className="flex gap-2.5">
                <button
                  onClick={() => ledgers[selectedIndex] && openAlter(ledgers[selectedIndex])}
                  disabled={ledgers.length === 0}
                  className="px-2.5 py-1 border border-neutral-300 dark:border-neutral-700 uppercase font-bold hover:bg-neutral-200 dark:hover:bg-neutral-800"
                >
                  Alter (Enter)
                </button>
                <button
                  onClick={() => ledgers[selectedIndex] && handleDelete(ledgers[selectedIndex])}
                  disabled={ledgers.length === 0 || ledgers[selectedIndex]?.is_system}
                  className="px-2.5 py-1 border border-red-300 dark:border-red-900 text-red-600 dark:text-red-400 uppercase font-bold hover:bg-red-50 dark:hover:bg-red-950/20 disabled:opacity-50"
                >
                  Delete (Alt+D)
                </button>
              </div>
            </div>
          </div>
        )}
      </main>

      {/* Footer shortcut bar */}
      <footer className="border-t border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 text-[10px] text-neutral-500 dark:text-neutral-400 py-2.5 px-4">
        <div className="max-w-6xl mx-auto flex flex-wrap gap-x-6 gap-y-1 justify-center md:justify-start">
          {showAlterForm ? (
            <>
              <span><kbd className="bg-neutral-100 dark:bg-neutral-800 px-1 border border-neutral-300 dark:border-neutral-700 rounded-sm">Tab</kbd> Next Field</span>
              <span><kbd className="bg-neutral-100 dark:bg-neutral-800 px-1 border border-neutral-300 dark:border-neutral-700 rounded-sm">Enter</kbd> Save / Accept</span>
              <span><kbd className="bg-neutral-100 dark:bg-neutral-800 px-1 border border-neutral-300 dark:border-neutral-700 rounded-sm">Esc</kbd> Cancel</span>
            </>
          ) : (
            <>
              <span><kbd className="bg-neutral-100 dark:bg-neutral-800 px-1 border border-neutral-300 dark:border-neutral-700 rounded-sm">↑ / ↓</kbd> Move selection</span>
              <span><kbd className="bg-neutral-100 dark:bg-neutral-800 px-1 border border-neutral-300 dark:border-neutral-700 rounded-sm">Enter</kbd> Alter Selected</span>
              <span><kbd className="bg-neutral-100 dark:bg-neutral-800 px-1 border border-neutral-300 dark:border-neutral-700 rounded-sm">Alt + D</kbd> Delete Selected</span>
              <span><kbd className="bg-neutral-100 dark:bg-neutral-800 px-1 border border-neutral-300 dark:border-neutral-700 rounded-sm">Esc</kbd> Back to Gateway</span>
            </>
          )}
        </div>
      </footer>
    </div>
  );
}
