'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { clearAuthSession, getAuthToken, getSelectedCompanyId } from '@/lib/api';

interface MenuItem {
  id: string;
  label: string;
  hotkey: string; // The character that triggers it (underlined in UI)
  category: 'Masters' | 'Transactions' | 'Utilities' | 'Reports';
  route: string;
}

export default function GatewayPage() {
  const router = useRouter();
  const [companyName, setCompanyName] = useState('No Company Selected');
  const [financialYear, setFinancialYear] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);

  // Define Gateway menu items in TallyPrime style
  const menuItems: MenuItem[] = [
    // Masters
    { id: 'c_ledger', label: 'Create Ledger', hotkey: 'L', category: 'Masters', route: '/masters/ledger/create' },
    { id: 'a_ledger', label: 'Alter Ledger', hotkey: 'A', category: 'Masters', route: '/masters/ledger/alter' },
    { id: 'c_group', label: 'Create Group', hotkey: 'G', category: 'Masters', route: '/masters/group/create' },
    { id: 'c_item', label: 'Create Stock Item', hotkey: 'I', category: 'Masters', route: '/masters/item/create' },
    { id: 'c_unit', label: 'Create Unit', hotkey: 'U', category: 'Masters', route: '/masters/unit/create' },
    
    // Transactions
    { id: 'v_payment', label: 'Vouchers - Payment', hotkey: 'P', category: 'Transactions', route: '/vouchers/payment' },
    { id: 'v_receipt', label: 'Vouchers - Receipt', hotkey: 'R', category: 'Transactions', route: '/vouchers/receipt' },
    { id: 'v_sales', label: 'Vouchers - Sales / Invoice', hotkey: 'S', category: 'Transactions', route: '/vouchers/sales' },
    { id: 'v_purchase', label: 'Vouchers - Purchase / Entry', hotkey: 'H', category: 'Transactions', route: '/vouchers/purchase' },
    
    // Reports
    { id: 'r_balance', label: 'Balance Sheet', hotkey: 'B', category: 'Reports', route: '/reports/balance-sheet' },
    { id: 'r_pl', label: 'Profit & Loss A/c', hotkey: 'O', category: 'Reports', route: '/reports/profit-loss' },
    { id: 'r_trial', label: 'Trial Balance', hotkey: 'T', category: 'Reports', route: '/reports/trial-balance' },
    { id: 'r_stock', label: 'Stock Summary', hotkey: 'Y', category: 'Reports', route: '/reports/stock-summary' },
    { id: 'r_gst', label: 'GST Reports', hotkey: 'X', category: 'Reports', route: '/reports/gst' },
  ];

  useEffect(() => {
    // Auth and Company validation
    const token = getAuthToken();
    const companyId = getSelectedCompanyId();

    if (!token) {
      router.push('/login');
      return;
    }
    if (!companyId) {
      router.push('/company-selection');
      return;
    }

    setCompanyName(localStorage.getItem('smarterp_company_name') || 'SmartERP Company');
    setFinancialYear(localStorage.getItem('smarterp_financial_year') || '2026-2027');
  }, [router]);

  // Handle execution of selected menu action
  const executeItem = (item: MenuItem) => {
    router.push(item.route);
  };

  // Keyboard navigation & shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // 1. Arrow navigation
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        setSelectedIndex((prev) => Math.min(prev + 1, menuItems.length - 1));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setSelectedIndex((prev) => Math.max(prev - 1, 0));
      } else if (e.key === 'Enter') {
        e.preventDefault();
        executeItem(menuItems[selectedIndex]);
      } else if (e.key === 'Escape') {
        e.preventDefault();
        // Go back to company selection
        router.push('/company-selection');
      }

      // 2. F-keys (Global shortcuts)
      if (e.key === 'F1') {
        e.preventDefault();
        router.push('/company-selection');
      } else if (e.key === 'F5') {
        e.preventDefault();
        router.push('/vouchers/payment');
      } else if (e.key === 'F6') {
        e.preventDefault();
        router.push('/vouchers/receipt');
      } else if (e.key === 'F7') {
        e.preventDefault();
        router.push('/vouchers/journal');
      } else if (e.key === 'F8') {
        e.preventDefault();
        router.push('/vouchers/sales');
      } else if (e.key === 'F9') {
        e.preventDefault();
        router.push('/vouchers/purchase');
      }

      // 3. Alt hotkeys (Masters and Reports)
      if (e.altKey) {
        const key = e.key.toLowerCase();
        if (key === 'l') { e.preventDefault(); router.push('/masters/ledger/create'); }
        else if (key === 'a') { e.preventDefault(); router.push('/masters/ledger/alter'); }
        else if (key === 'g') { e.preventDefault(); router.push('/masters/group/create'); }
        else if (key === 's') { e.preventDefault(); router.push('/masters/item/create'); }
        else if (key === 'u') { e.preventDefault(); router.push('/masters/unit/create'); }
        else if (key === 'b') { e.preventDefault(); router.push('/reports/balance-sheet'); }
        else if (key === 'p') { e.preventDefault(); router.push('/reports/profit-loss'); }
        else if (key === 't') { e.preventDefault(); router.push('/reports/trial-balance'); }
        else if (key === 'r') { e.preventDefault(); router.push('/reports/stock-summary'); }
        else if (key === 'x') { e.preventDefault(); router.push('/reports/gst'); }
      }

      // 4. Ctrl shortcuts
      if (e.ctrlKey && e.key.toLowerCase() === 'q') {
        e.preventDefault();
        clearAuthSession();
        router.push('/login');
      }

      // 5. Plain Character Hotkeys (when not in input)
      if (!e.ctrlKey && !e.altKey && document.activeElement?.tagName !== 'INPUT' && document.activeElement?.tagName !== 'TEXTAREA') {
        const char = e.key.toUpperCase();
        const matchedItem = menuItems.find((item) => item.hotkey === char);
        if (matchedItem) {
          e.preventDefault();
          executeItem(matchedItem);
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [selectedIndex, router]);

  // Helper to render hotkey letter underlined
  const renderLabel = (label: string, hotkey: string) => {
    const index = label.toUpperCase().indexOf(hotkey);
    if (index === -1) return label;
    return (
      <>
        {label.substring(0, index)}
        <span className="underline font-bold text-red-600 dark:text-red-400">{label[index]}</span>
        {label.substring(index + 1)}
      </>
    );
  };

  const renderCategoryGroup = (category: 'Masters' | 'Transactions' | 'Utilities' | 'Reports') => {
    const items = menuItems.filter((i) => i.category === category);
    return (
      <div className="mb-4">
        <h3 className="text-neutral-400 dark:text-neutral-500 uppercase tracking-widest text-[9px] font-bold border-b border-neutral-100 dark:border-neutral-800 pb-1 mb-2">
          {category}
        </h3>
        <div className="flex flex-col">
          {items.map((item) => {
            const globalIndex = menuItems.findIndex((mi) => mi.id === item.id);
            const isSelected = globalIndex === selectedIndex;
            return (
              <div
                key={item.id}
                onClick={() => executeItem(item)}
                onMouseEnter={() => setSelectedIndex(globalIndex)}
                className={`px-3 py-1.5 cursor-pointer uppercase transition-all flex justify-between ${
                  isSelected
                    ? 'bg-neutral-900 text-white dark:bg-neutral-100 dark:text-neutral-900 font-bold'
                    : 'hover:bg-neutral-50 dark:hover:bg-neutral-950'
                }`}
              >
                <span>{renderLabel(item.label, item.hotkey)}</span>
                <span className={`text-[9px] ${isSelected ? 'text-white/70 dark:text-neutral-600' : 'text-neutral-400 dark:text-neutral-600'}`}>
                  Press [{item.hotkey}]
                </span>
              </div>
            );
          })}
        </div>
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-neutral-50 dark:bg-neutral-950 flex flex-col justify-between font-mono text-neutral-800 dark:text-neutral-200">
      {/* Header */}
      <header className="border-b border-neutral-200 dark:border-neutral-800 px-6 py-3 bg-white dark:bg-neutral-900 flex justify-between items-center text-xs">
        <span className="font-semibold uppercase tracking-wider">Gateway of SmartERP</span>
        <div className="flex gap-4">
          <span className="uppercase text-neutral-500">Company: <strong className="text-neutral-800 dark:text-neutral-200">{companyName}</strong></span>
          <span className="uppercase text-neutral-500">FY: <strong className="text-neutral-800 dark:text-neutral-200">{financialYear}</strong></span>
        </div>
      </header>

      {/* Main split dashboard view */}
      <main className="flex-grow flex flex-col lg:flex-row">
        {/* Left Side: Active Company & Period Details */}
        <section className="flex-1 p-6 border-b lg:border-b-0 lg:border-r border-neutral-200 dark:border-neutral-800 flex flex-col justify-between text-xs space-y-6">
          <div className="border border-neutral-300 dark:border-neutral-800 bg-white dark:bg-neutral-900/50 p-4">
            <h2 className="text-[10px] text-neutral-400 dark:text-neutral-500 uppercase tracking-widest font-bold border-b border-neutral-200 dark:border-neutral-800 pb-2 mb-3">
              CURRENT COMPANY INFORMATION
            </h2>
            <div className="grid grid-cols-2 gap-y-3 font-semibold">
              <span className="text-neutral-400 dark:text-neutral-500 uppercase">Active Company:</span>
              <span className="uppercase text-neutral-900 dark:text-white">{companyName}</span>

              <span className="text-neutral-400 dark:text-neutral-500 uppercase">Current Period:</span>
              <span>01-Apr-2026 to 31-Mar-2027</span>

              <span className="text-neutral-400 dark:text-neutral-500 uppercase">Date of Last Entry:</span>
              <span className="text-neutral-500">No Vouchers Entered</span>
            </div>
          </div>

          <div className="text-[10px] text-neutral-400 dark:text-neutral-500 space-y-1 border-t border-neutral-200 dark:border-neutral-800 pt-4">
            <p className="font-bold">SYSTEM TIPS:</p>
            <p>• Avoid using a mouse to build maximum execution speed.</p>
            <p>• Press the red-highlighted letter on your keyboard to instantly open any option.</p>
            <p>• F1-F9 keys map directly to voucher categories from any screen.</p>
          </div>
        </section>

        {/* Center: The actual Tally Gateway Menu Box */}
        <section className="flex-1 p-6 flex justify-center items-center">
          <div className="w-full max-w-md border border-neutral-300 dark:border-neutral-800 bg-white dark:bg-neutral-900 shadow-sm">
            <div className="bg-neutral-900 text-white dark:bg-neutral-800 dark:text-neutral-100 p-2.5 text-xs font-bold uppercase tracking-wider text-center">
              Gateway of SmartERP
            </div>
            <div className="p-4 text-xs">
              {renderCategoryGroup('Masters')}
              {renderCategoryGroup('Transactions')}
              {renderCategoryGroup('Reports')}
            </div>
          </div>
        </section>

        {/* Right Sidebar: Shortcuts Button Bar (Very TallyPrime style) */}
        <section className="w-full lg:w-48 bg-neutral-100 dark:bg-neutral-900/50 border-t lg:border-t-0 lg:border-l border-neutral-200 dark:border-neutral-800 text-[10px] flex flex-col">
          <div className="p-2 border-b border-neutral-200 dark:border-neutral-800 font-bold text-center uppercase tracking-widest text-neutral-400">
            Shortcuts
          </div>
          <div className="flex flex-row lg:flex-col divide-x lg:divide-x-0 lg:divide-y divide-neutral-200 dark:divide-neutral-800 overflow-x-auto lg:overflow-x-visible">
            <button onClick={() => router.push('/company-selection')} className="flex-1 p-3 text-left hover:bg-neutral-200 dark:hover:bg-neutral-800 uppercase font-bold flex justify-between gap-2 min-w-32 lg:min-w-0">
              <span>Select Comp</span>
              <kbd className="bg-white dark:bg-neutral-800 px-1 border border-neutral-300 dark:border-neutral-700 rounded-sm text-[9px]">F1</kbd>
            </button>
            <button className="flex-1 p-3 text-left hover:bg-neutral-200 dark:hover:bg-neutral-800 uppercase font-bold flex justify-between gap-2 min-w-32 lg:min-w-0">
              <span>Chg Period</span>
              <kbd className="bg-white dark:bg-neutral-800 px-1 border border-neutral-300 dark:border-neutral-700 rounded-sm text-[9px]">F2</kbd>
            </button>
            <button onClick={() => router.push('/vouchers/payment')} className="flex-1 p-3 text-left hover:bg-neutral-200 dark:hover:bg-neutral-800 uppercase font-bold flex justify-between gap-2 min-w-32 lg:min-w-0">
              <span>Payment</span>
              <kbd className="bg-white dark:bg-neutral-800 px-1 border border-neutral-300 dark:border-neutral-700 rounded-sm text-[9px]">F5</kbd>
            </button>
            <button onClick={() => router.push('/vouchers/receipt')} className="flex-1 p-3 text-left hover:bg-neutral-200 dark:hover:bg-neutral-800 uppercase font-bold flex justify-between gap-2 min-w-32 lg:min-w-0">
              <span>Receipt</span>
              <kbd className="bg-white dark:bg-neutral-800 px-1 border border-neutral-300 dark:border-neutral-700 rounded-sm text-[9px]">F6</kbd>
            </button>
            <button onClick={() => router.push('/vouchers/journal')} className="flex-1 p-3 text-left hover:bg-neutral-200 dark:hover:bg-neutral-800 uppercase font-bold flex justify-between gap-2 min-w-32 lg:min-w-0">
              <span>Journal</span>
              <kbd className="bg-white dark:bg-neutral-800 px-1 border border-neutral-300 dark:border-neutral-700 rounded-sm text-[9px]">F7</kbd>
            </button>
            <button onClick={() => router.push('/vouchers/sales')} className="flex-1 p-3 text-left hover:bg-neutral-200 dark:hover:bg-neutral-800 uppercase font-bold flex justify-between gap-2 min-w-32 lg:min-w-0">
              <span>Sales</span>
              <kbd className="bg-white dark:bg-neutral-800 px-1 border border-neutral-300 dark:border-neutral-700 rounded-sm text-[9px]">F8</kbd>
            </button>
            <button onClick={() => router.push('/vouchers/purchase')} className="flex-1 p-3 text-left hover:bg-neutral-200 dark:hover:bg-neutral-800 uppercase font-bold flex justify-between gap-2 min-w-32 lg:min-w-0">
              <span>Purchase</span>
              <kbd className="bg-white dark:bg-neutral-800 px-1 border border-neutral-300 dark:border-neutral-700 rounded-sm text-[9px]">F9</kbd>
            </button>
            <button onClick={() => { clearAuthSession(); router.push('/login'); }} className="flex-1 p-3 text-left hover:bg-neutral-250 dark:hover:bg-red-950/20 text-red-600 dark:text-red-400 uppercase font-bold flex justify-between gap-2 min-w-32 lg:min-w-0 border-t border-neutral-200 dark:border-neutral-800">
              <span>Logout</span>
              <kbd className="bg-white dark:bg-neutral-800 px-1 border border-neutral-300 dark:border-neutral-700 rounded-sm text-[9px]">Ctrl+Q</kbd>
            </button>
          </div>
        </section>
      </main>

      {/* Footer shortcut bar */}
      <footer className="border-t border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 text-[10px] text-neutral-500 dark:text-neutral-400 py-2.5 px-4">
        <div className="max-w-6xl mx-auto flex flex-wrap gap-x-6 gap-y-1 justify-center md:justify-start">
          <span><kbd className="bg-neutral-100 dark:bg-neutral-800 px-1 border border-neutral-300 dark:border-neutral-700 rounded-sm">↑ / ↓</kbd> Move selection</span>
          <span><kbd className="bg-neutral-100 dark:bg-neutral-800 px-1 border border-neutral-300 dark:border-neutral-700 rounded-sm">Enter</kbd> Open selection</span>
          <span><kbd className="bg-neutral-100 dark:bg-neutral-800 px-1 border border-neutral-300 dark:border-neutral-700 rounded-sm">Esc</kbd> Selection screen</span>
          <span><kbd className="bg-neutral-100 dark:bg-neutral-800 px-1 border border-neutral-300 dark:border-neutral-700 rounded-sm">Alt + [Letter]</kbd> Open direct master/report</span>
        </div>
      </footer>
    </div>
  );
}
