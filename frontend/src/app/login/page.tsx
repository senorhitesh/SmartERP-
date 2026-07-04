'use client';

import React, { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { apiFetch, setAuthSession } from '@/lib/api';
import { useKeyboardForm } from '@/hooks/useKeyboardForm';

export default function LoginPage() {
  const router = useRouter();
  const [isRegister, setIsRegister] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // Field IDs for keyboard navigation
  const loginFields = ['email_input', 'password_input'];
  const registerFields = ['name_input', 'email_input', 'password_input'];

  const currentFields = isRegister ? registerFields : loginFields;

  const handleSubmit = async () => {
    setError(null);
    setSuccessMsg(null);

    if (!email || !password || (isRegister && !name)) {
      setError('Please fill in all fields.');
      // Refocus first empty field
      focusFirstField();
      return;
    }

    setLoading(true);
    try {
      if (isRegister) {
        const response = await apiFetch('/auth/register', {
          method: 'POST',
          body: JSON.stringify({ email, password, name }),
        });
        setSuccessMsg(response.message || 'Registration successful!');
        // Automatically switch to login tab after brief delay
        setTimeout(() => {
          setIsRegister(false);
          setPassword('');
          setError(null);
          setSuccessMsg(null);
        }, 2000);
      } else {
        const session = await apiFetch('/auth/login', {
          method: 'POST',
          body: JSON.stringify({ email, password }),
        });
        setAuthSession(session);
        router.push('/');
      }
    } catch (err: any) {
      setError(err.message || 'Authentication failed. Please try again.');
      focusFirstField();
    } finally {
      setLoading(false);
    }
  };

  const handleEscape = () => {
    setEmail('');
    setPassword('');
    setName('');
    setError(null);
    setSuccessMsg(null);
    focusFirstField();
  };

  useKeyboardForm({
    onSubmit: handleSubmit,
    onEscape: handleEscape,
    fields: currentFields,
  });

  const focusFirstField = () => {
    setTimeout(() => {
      const firstFieldId = currentFields[0];
      const el = document.getElementById(firstFieldId);
      if (el) {
        el.focus();
        if (el instanceof HTMLInputElement) {
          el.select();
        }
      }
    }, 50);
  };

  // Focus on mount and when switching tabs
  useEffect(() => {
    focusFirstField();
  }, [isRegister]);

  // Handle global shortcuts like Alt+R to toggle mode
  useEffect(() => {
    const handleShortcuts = (e: KeyboardEvent) => {
      if (e.altKey && e.key.toLowerCase() === 'r') {
        e.preventDefault();
        setIsRegister((prev) => !prev);
        setError(null);
        setSuccessMsg(null);
      }
    };
    window.addEventListener('keydown', handleShortcuts);
    return () => window.removeEventListener('keydown', handleShortcuts);
  }, []);

  return (
    <div className="min-h-screen bg-neutral-50 dark:bg-neutral-950 flex flex-col justify-between font-mono text-neutral-800 dark:text-neutral-200">
      {/* Header bar */}
      <header className="border-b border-neutral-200 dark:border-neutral-800 px-6 py-3 flex justify-between items-center bg-white dark:bg-neutral-900 text-xs">
        <span className="font-semibold tracking-wider uppercase">SmartERP v1.0.0</span>
        <span className="text-neutral-400 dark:text-neutral-500">GATEWAY TO ACCOUNTING</span>
      </header>

      {/* Main Login Card */}
      <main className="flex-grow flex items-center justify-center p-4">
        <div className="w-full max-w-md border border-neutral-300 dark:border-neutral-800 bg-white dark:bg-neutral-900 shadow-sm rounded-none p-6">
          {/* System Title */}
          <div className="text-center mb-6">
            <h1 className="text-lg font-bold tracking-tight uppercase mb-1">Company Login</h1>
            <p className="text-xs text-neutral-400 dark:text-neutral-500">
              Select transaction mode and enter authorization credentials
            </p>
          </div>

          {/* Navigation Tabs */}
          <div className="flex border-b border-neutral-200 dark:border-neutral-800 mb-6 text-xs text-center font-bold">
            <button
              onClick={() => setIsRegister(false)}
              className={`flex-1 pb-2 border-b-2 uppercase transition-all ${
                !isRegister
                  ? 'border-neutral-900 dark:border-neutral-100 text-neutral-900 dark:text-neutral-100'
                  : 'border-transparent text-neutral-400 dark:text-neutral-500 hover:text-neutral-600'
              }`}
            >
              Login (Alt+L)
            </button>
            <button
              onClick={() => setIsRegister(true)}
              className={`flex-1 pb-2 border-b-2 uppercase transition-all ${
                isRegister
                  ? 'border-neutral-900 dark:border-neutral-100 text-neutral-900 dark:text-neutral-100'
                  : 'border-transparent text-neutral-400 dark:text-neutral-500 hover:text-neutral-600'
              }`}
            >
              Register (Alt+R)
            </button>
          </div>

          {/* Alerts */}
          {error && (
            <div className="mb-4 p-2 border border-red-200 dark:border-red-900 bg-red-50 dark:bg-red-950/20 text-red-600 dark:text-red-400 text-xs">
              [ERROR]: {error}
            </div>
          )}
          {successMsg && (
            <div className="mb-4 p-2 border border-green-200 dark:border-green-900 bg-green-50 dark:bg-green-950/20 text-green-600 dark:text-green-400 text-xs">
              [SUCCESS]: {successMsg}
            </div>
          )}

          {/* Form */}
          <form onSubmit={(e) => { e.preventDefault(); handleSubmit(); }} className="space-y-4 text-xs">
            {isRegister && (
              <div>
                <label className="block text-neutral-400 dark:text-neutral-500 uppercase font-semibold mb-1" htmlFor="name_input">
                  Full Name
                </label>
                <input
                  id="name_input"
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full bg-neutral-50 dark:bg-neutral-950 border border-neutral-300 dark:border-neutral-800 p-2.5 rounded-none outline-none focus:border-neutral-900 dark:focus:border-neutral-100 transition-all font-mono"
                  placeholder="e.g. John Doe"
                  autoComplete="off"
                  disabled={loading}
                />
              </div>
            )}

            <div>
              <label className="block text-neutral-400 dark:text-neutral-500 uppercase font-semibold mb-1" htmlFor="email_input">
                Email Address
              </label>
              <input
                id="email_input"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full bg-neutral-50 dark:bg-neutral-950 border border-neutral-300 dark:border-neutral-800 p-2.5 rounded-none outline-none focus:border-neutral-900 dark:focus:border-neutral-100 transition-all font-mono"
                placeholder="email@example.com"
                autoComplete="off"
                disabled={loading}
              />
            </div>

            <div>
              <label className="block text-neutral-400 dark:text-neutral-500 uppercase font-semibold mb-1" htmlFor="password_input">
                Password
              </label>
              <input
                id="password_input"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full bg-neutral-50 dark:bg-neutral-950 border border-neutral-300 dark:border-neutral-800 p-2.5 rounded-none outline-none focus:border-neutral-900 dark:focus:border-neutral-100 transition-all font-mono"
                placeholder="******"
                disabled={loading}
              />
            </div>

            <div className="pt-2">
              <button
                type="submit"
                disabled={loading}
                className="w-full bg-neutral-900 hover:bg-neutral-850 dark:bg-neutral-100 dark:hover:bg-neutral-200 text-white dark:text-neutral-900 uppercase font-bold p-3 transition-all flex items-center justify-center gap-2"
              >
                {loading ? 'Processing...' : isRegister ? 'Register Account' : 'Login to SmartERP'}
              </button>
            </div>
          </form>
        </div>
      </main>

      {/* Footer shortcut bar */}
      <footer className="border-t border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 text-[10px] text-neutral-500 dark:text-neutral-400 py-2.5 px-4">
        <div className="max-w-6xl mx-auto flex flex-wrap gap-x-6 gap-y-1 justify-center md:justify-start">
          <span><kbd className="bg-neutral-100 dark:bg-neutral-800 px-1 border border-neutral-300 dark:border-neutral-700 rounded-sm">Tab</kbd> Navigate</span>
          <span><kbd className="bg-neutral-100 dark:bg-neutral-800 px-1 border border-neutral-300 dark:border-neutral-700 rounded-sm">Enter</kbd> Next / Submit</span>
          <span><kbd className="bg-neutral-100 dark:bg-neutral-800 px-1 border border-neutral-300 dark:border-neutral-700 rounded-sm">Esc</kbd> Clear fields</span>
          <span><kbd className="bg-neutral-100 dark:bg-neutral-800 px-1 border border-neutral-300 dark:border-neutral-700 rounded-sm">Alt + R</kbd> Toggle Login/Register</span>
        </div>
      </footer>
    </div>
  );
}
