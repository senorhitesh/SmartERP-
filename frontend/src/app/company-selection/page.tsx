'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { apiFetch, clearAuthSession, getSavedUser, setSelectedCompanyId } from '@/lib/api';
import { useKeyboardForm } from '@/hooks/useKeyboardForm';

interface Company {
  id: string;
  name: string;
  address?: string;
  gst_number?: string;
  financial_year: string;
  contact_info?: string;
  state?: string;
  owner_id: string;
}

export default function CompanySelectionPage() {
  const router = useRouter();
  const [companies, setCompanies] = useState<Company[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [error, setError] = useState<string | null>(null);

  // Modals state
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showAlterModal, setShowAlterModal] = useState(false);

  // Form fields
  const [name, setName] = useState('');
  const [address, setAddress] = useState('');
  const [gstNumber, setGstNumber] = useState('');
  const [financialYear, setFinancialYear] = useState('2026-2027');
  const [contactInfo, setContactInfo] = useState('');
  const [state, setState] = useState('');

  const companyFields = [
    'comp_name',
    'comp_fin_year',
    'comp_state',
    'comp_gst',
    'comp_contact',
    'comp_address',
  ];

  // Fetch companies
  const fetchCompanies = async () => {
    setLoading(true);
    try {
      const data = await apiFetch('/companies');
      setCompanies(data);
      if (data.length > 0) {
        setSelectedIndex(0);
      }
    } catch (err: any) {
      setError(err.message || 'Failed to load companies.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCompanies();
  }, []);

  // Handle company selection
  const selectCompany = (company: Company) => {
    setSelectedCompanyId(company.id);
    // Also save financial year and name for displaying in gateway
    localStorage.setItem('smarterp_company_name', company.name);
    localStorage.setItem('smarterp_financial_year', company.financial_year);
    router.push('/gateway');
  };

  // Keyboard controls for the selection list
  useEffect(() => {
    if (showCreateModal || showAlterModal) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        setSelectedIndex((prev) => (companies.length > 0 ? Math.min(prev + 1, companies.length - 1) : 0));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setSelectedIndex((prev) => Math.max(prev - 1, 0));
      } else if (e.key === 'Enter') {
        e.preventDefault();
        if (companies.length > 0 && companies[selectedIndex]) {
          selectCompany(companies[selectedIndex]);
        }
      } else if (e.key === 'Escape') {
        e.preventDefault();
        // Logout
        clearAuthSession();
        router.push('/login');
      } else if (e.altKey && e.key.toLowerCase() === 'c') {
        e.preventDefault();
        openCreate();
      } else if (e.altKey && e.key.toLowerCase() === 'a') {
        e.preventDefault();
        if (companies.length > 0 && companies[selectedIndex]) {
          openAlter(companies[selectedIndex]);
        }
      } else if (e.altKey && e.key.toLowerCase() === 'd') {
        e.preventDefault();
        if (companies.length > 0 && companies[selectedIndex]) {
          handleDelete(companies[selectedIndex]);
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [companies, selectedIndex, showCreateModal, showAlterModal]);

  // Create Form helpers
  const openCreate = () => {
    if (companies.length >= 5) {
      setError('Limit reached: You can manage up to 5 companies.');
      return;
    }
    setError(null);
    setName('');
    setAddress('');
    setGstNumber('');
    setFinancialYear('2026-2027');
    setContactInfo('');
    setState('');
    setShowCreateModal(true);
    focusForm();
  };

  const handleCreateSubmit = async () => {
    if (!name || !financialYear) {
      setError('Company Name and Financial Year are required.');
      return;
    }
    try {
      await apiFetch('/companies', {
        method: 'POST',
        body: JSON.stringify({
          name,
          address,
          gst_number: gstNumber,
          financial_year: financialYear,
          contact_info: contactInfo,
          state,
        }),
      });
      setShowCreateModal(false);
      fetchCompanies();
    } catch (err: any) {
      setError(err.message || 'Failed to create company.');
    }
  };

  // Alter Form helpers
  const openAlter = (company: Company) => {
    setError(null);
    setName(company.name);
    setAddress(company.address || '');
    setGstNumber(company.gst_number || '');
    setFinancialYear(company.financial_year);
    setContactInfo(company.contact_info || '');
    setState(company.state || '');
    setShowAlterModal(true);
    focusForm();
  };

  const handleAlterSubmit = async () => {
    if (!companies[selectedIndex]) return;
    try {
      await apiFetch(`/companies/${companies[selectedIndex].id}`, {
        method: 'PUT',
        body: JSON.stringify({
          name,
          address,
          gst_number: gstNumber,
          financial_year: financialYear,
          contact_info: contactInfo,
          state,
        }),
      });
      setShowAlterModal(false);
      fetchCompanies();
    } catch (err: any) {
      setError(err.message || 'Failed to update company.');
    }
  };

  const handleDelete = async (company: Company) => {
    if (window.confirm(`Are you sure you want to delete "${company.name}"? This action is irreversible.`)) {
      try {
        await apiFetch(`/companies/${company.id}`, {
          method: 'DELETE',
        });
        fetchCompanies();
      } catch (err: any) {
        setError(err.message || 'Failed to delete company.');
      }
    }
  };

  const focusForm = () => {
    setTimeout(() => {
      const el = document.getElementById('comp_name');
      if (el) {
        el.focus();
      }
    }, 50);
  };

  // Setup keyboard forms for modals
  useKeyboardForm({
    onSubmit: showCreateModal ? handleCreateSubmit : handleAlterSubmit,
    onEscape: () => {
      setShowCreateModal(false);
      setShowAlterModal(false);
    },
    fields: companyFields,
  });

  return (
    <div className="min-h-screen bg-neutral-50 dark:bg-neutral-950 flex flex-col justify-between font-mono text-neutral-800 dark:text-neutral-200">
      {/* Header */}
      <header className="border-b border-neutral-200 dark:border-neutral-800 px-6 py-3 flex justify-between items-center bg-white dark:bg-neutral-900 text-xs">
        <span className="font-semibold uppercase tracking-wider">SmartERP v1.0.0</span>
        <span className="text-neutral-400 dark:text-neutral-500 uppercase">Company Selection</span>
      </header>

      {/* Main Layout */}
      <main className="flex-grow flex items-center justify-center p-4">
        {showCreateModal || showAlterModal ? (
          /* Form UI (Minimalist clean panel) */
          <div className="w-full max-w-xl border border-neutral-300 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-6 shadow-sm">
            <h2 className="text-sm font-bold uppercase tracking-wide border-b border-neutral-200 dark:border-neutral-800 pb-2 mb-4">
              {showCreateModal ? 'Create Company' : 'Alter Company'}
            </h2>

            {error && (
              <div className="mb-4 p-2 border border-red-200 dark:border-red-950 bg-red-50 dark:bg-red-950/20 text-red-600 dark:text-red-400 text-xs">
                [ERROR]: {error}
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
              <div>
                <label className="block text-neutral-400 dark:text-neutral-500 uppercase font-semibold mb-1" htmlFor="comp_name">
                  Company Name *
                </label>
                <input
                  id="comp_name"
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full bg-neutral-50 dark:bg-neutral-950 border border-neutral-300 dark:border-neutral-800 p-2.5 rounded-none outline-none focus:border-neutral-950 dark:focus:border-neutral-200"
                  autoComplete="off"
                />
              </div>

              <div>
                <label className="block text-neutral-400 dark:text-neutral-500 uppercase font-semibold mb-1" htmlFor="comp_fin_year">
                  Financial Year *
                </label>
                <input
                  id="comp_fin_year"
                  type="text"
                  value={financialYear}
                  onChange={(e) => setFinancialYear(e.target.value)}
                  className="w-full bg-neutral-50 dark:bg-neutral-950 border border-neutral-300 dark:border-neutral-800 p-2.5 rounded-none outline-none focus:border-neutral-950 dark:focus:border-neutral-200"
                  placeholder="e.g. 2026-2027"
                  autoComplete="off"
                />
              </div>

              <div>
                <label className="block text-neutral-400 dark:text-neutral-500 uppercase font-semibold mb-1" htmlFor="comp_state">
                  State / Region
                </label>
                <input
                  id="comp_state"
                  type="text"
                  value={state}
                  onChange={(e) => setState(e.target.value)}
                  className="w-full bg-neutral-50 dark:bg-neutral-950 border border-neutral-300 dark:border-neutral-800 p-2.5 rounded-none outline-none focus:border-neutral-950 dark:focus:border-neutral-200"
                  autoComplete="off"
                />
              </div>

              <div>
                <label className="block text-neutral-400 dark:text-neutral-500 uppercase font-semibold mb-1" htmlFor="comp_gst">
                  GST Number
                </label>
                <input
                  id="comp_gst"
                  type="text"
                  value={gstNumber}
                  onChange={(e) => setGstNumber(e.target.value)}
                  className="w-full bg-neutral-50 dark:bg-neutral-950 border border-neutral-300 dark:border-neutral-800 p-2.5 rounded-none outline-none focus:border-neutral-950 dark:focus:border-neutral-200"
                  autoComplete="off"
                />
              </div>

              <div className="md:col-span-2">
                <label className="block text-neutral-400 dark:text-neutral-500 uppercase font-semibold mb-1" htmlFor="comp_contact">
                  Contact Information
                </label>
                <input
                  id="comp_contact"
                  type="text"
                  value={contactInfo}
                  onChange={(e) => setContactInfo(e.target.value)}
                  className="w-full bg-neutral-50 dark:bg-neutral-950 border border-neutral-300 dark:border-neutral-800 p-2.5 rounded-none outline-none focus:border-neutral-950 dark:focus:border-neutral-200"
                  autoComplete="off"
                />
              </div>

              <div className="md:col-span-2">
                <label className="block text-neutral-400 dark:text-neutral-500 uppercase font-semibold mb-1" htmlFor="comp_address">
                  Address
                </label>
                <textarea
                  id="comp_address"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  rows={2}
                  className="w-full bg-neutral-50 dark:bg-neutral-950 border border-neutral-300 dark:border-neutral-800 p-2.5 rounded-none outline-none focus:border-neutral-950 dark:focus:border-neutral-200 font-mono"
                />
              </div>
            </div>

            <div className="mt-6 flex justify-end gap-3 text-xs">
              <button
                onClick={() => { setShowCreateModal(false); setShowAlterModal(false); }}
                className="px-4 py-2 border border-neutral-300 dark:border-neutral-700 uppercase font-bold"
              >
                Cancel (Esc)
              </button>
              <button
                onClick={showCreateModal ? handleCreateSubmit : handleAlterSubmit}
                className="px-4 py-2 bg-neutral-900 hover:bg-neutral-800 dark:bg-neutral-100 dark:hover:bg-neutral-200 text-white dark:text-neutral-900 uppercase font-bold"
              >
                Save Company (Enter)
              </button>
            </div>
          </div>
        ) : (
          /* Selection Screen List (Classic Tally Selection Box) */
          <div className="w-full max-w-2xl border border-neutral-350 dark:border-neutral-800 bg-white dark:bg-neutral-900 shadow-sm">
            {/* Header in selection box */}
            <div className="bg-neutral-900 text-white dark:bg-neutral-800 dark:text-neutral-100 p-3 text-xs font-bold uppercase tracking-wider flex justify-between">
              <span>List of Companies</span>
              <span>Select / Create / Alter</span>
            </div>

            {/* Error notifications */}
            {error && (
              <div className="p-3 border-b border-red-200 bg-red-50 dark:bg-red-950/20 text-red-600 dark:text-red-400 text-xs">
                [ERROR]: {error}
              </div>
            )}

            {/* List */}
            {loading ? (
              <div className="p-10 text-center text-xs text-neutral-400 uppercase">
                Loading database details...
              </div>
            ) : companies.length === 0 ? (
              <div className="p-10 text-center text-xs flex flex-col gap-3 items-center">
                <span className="text-neutral-400 uppercase">No companies found in this account.</span>
                <button
                  onClick={openCreate}
                  className="px-4 py-2 bg-neutral-900 dark:bg-neutral-100 text-white dark:text-neutral-900 uppercase font-bold text-[10px]"
                >
                  Create First Company (Alt + C)
                </button>
              </div>
            ) : (
              <div className="max-h-80 overflow-y-auto">
                <table className="w-full text-xs text-left border-collapse">
                  <thead>
                    <tr className="border-b border-neutral-200 dark:border-neutral-800 text-[10px] text-neutral-400 uppercase font-bold">
                      <th className="p-3 w-16 text-center">No.</th>
                      <th className="p-3">Company Name</th>
                      <th className="p-3 w-32">Financial Year</th>
                      <th className="p-3 w-32">State</th>
                    </tr>
                  </thead>
                  <tbody>
                    {companies.map((company, index) => (
                      <tr
                        key={company.id}
                        onClick={() => selectCompany(company)}
                        onMouseEnter={() => setSelectedIndex(index)}
                        className={`cursor-pointer transition-all border-b border-neutral-100 dark:border-neutral-900 ${
                          index === selectedIndex
                            ? 'bg-neutral-900 text-white dark:bg-neutral-100 dark:text-neutral-900 font-bold'
                            : 'hover:bg-neutral-50 dark:hover:bg-neutral-950'
                        }`}
                      >
                        <td className="p-3 text-center">{index + 1}</td>
                        <td className="p-3 uppercase">{company.name}</td>
                        <td className="p-3">{company.financial_year}</td>
                        <td className="p-3 uppercase">{company.state || 'N/A'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {/* Selection actions panel */}
            <div className="border-t border-neutral-200 dark:border-neutral-800 p-3 bg-neutral-50 dark:bg-neutral-950/50 flex justify-between items-center text-[10px]">
              <span className="text-neutral-400 uppercase">
                {companies.length} of 5 Companies Created
              </span>
              <div className="flex gap-2.5">
                <button
                  onClick={openCreate}
                  disabled={companies.length >= 5}
                  className="px-2.5 py-1 border border-neutral-300 dark:border-neutral-700 uppercase font-bold hover:bg-neutral-200 dark:hover:bg-neutral-800 disabled:opacity-50"
                >
                  Create (Alt+C)
                </button>
                <button
                  onClick={() => companies[selectedIndex] && openAlter(companies[selectedIndex])}
                  disabled={companies.length === 0}
                  className="px-2.5 py-1 border border-neutral-300 dark:border-neutral-700 uppercase font-bold hover:bg-neutral-200 dark:hover:bg-neutral-800 disabled:opacity-50"
                >
                  Alter (Alt+A)
                </button>
                <button
                  onClick={() => companies[selectedIndex] && handleDelete(companies[selectedIndex])}
                  disabled={companies.length === 0}
                  className="px-2.5 py-1 border border-red-300 dark:border-red-900 text-red-600 dark:text-red-400 uppercase font-bold hover:bg-red-50 dark:hover:bg-red-950/20 disabled:opacity-50"
                >
                  Delete (Alt+D)
                </button>
              </div>
            </div>
          </div>
        )}
      </main>

      {/* Footer bar shortcuts */}
      <footer className="border-t border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 text-[10px] text-neutral-500 dark:text-neutral-400 py-2.5 px-4">
        <div className="max-w-6xl mx-auto flex flex-wrap gap-x-6 gap-y-1 justify-center md:justify-start">
          {showCreateModal || showAlterModal ? (
            <>
              <span><kbd className="bg-neutral-100 dark:bg-neutral-800 px-1 border border-neutral-300 dark:border-neutral-700 rounded-sm">Tab</kbd> Next Field</span>
              <span><kbd className="bg-neutral-100 dark:bg-neutral-800 px-1 border border-neutral-300 dark:border-neutral-700 rounded-sm">Enter</kbd> Save / Submit</span>
              <span><kbd className="bg-neutral-100 dark:bg-neutral-800 px-1 border border-neutral-300 dark:border-neutral-700 rounded-sm">Esc</kbd> Cancel / Back</span>
            </>
          ) : (
            <>
              <span><kbd className="bg-neutral-100 dark:bg-neutral-800 px-1 border border-neutral-300 dark:border-neutral-700 rounded-sm">↑ / ↓</kbd> Move selection</span>
              <span><kbd className="bg-neutral-100 dark:bg-neutral-800 px-1 border border-neutral-300 dark:border-neutral-700 rounded-sm">Enter</kbd> Select Company</span>
              <span><kbd className="bg-neutral-100 dark:bg-neutral-800 px-1 border border-neutral-300 dark:border-neutral-700 rounded-sm">Alt + C</kbd> Create Company</span>
              <span><kbd className="bg-neutral-100 dark:bg-neutral-800 px-1 border border-neutral-300 dark:border-neutral-700 rounded-sm">Alt + A</kbd> Alter Company</span>
              <span><kbd className="bg-neutral-100 dark:bg-neutral-800 px-1 border border-neutral-300 dark:border-neutral-700 rounded-sm">Alt + D</kbd> Delete Company</span>
              <span><kbd className="bg-neutral-100 dark:bg-neutral-800 px-1 border border-neutral-300 dark:border-neutral-700 rounded-sm">Esc</kbd> Logout / Back</span>
            </>
          )}
        </div>
      </footer>
    </div>
  );
}
