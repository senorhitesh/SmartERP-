'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { getAuthToken, getSavedUser, getSelectedCompanyId, clearAuthSession } from '@/lib/api';

export default function Home() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState<any>(null);

  useEffect(() => {
    const token = getAuthToken();
    const savedUser = getSavedUser();
    const companyId = getSelectedCompanyId();

    if (!token || !savedUser) {
      clearAuthSession();
      router.push('/login');
      return;
    }

    setUser(savedUser);

    if (!companyId) {
      router.push('/company-selection');
      return;
    }

    // If we have token, user, and company, go to Gateway dashboard
    router.push('/gateway');
  }, [router]);

  return (
    <div className="min-h-screen bg-neutral-50 dark:bg-neutral-950 flex items-center justify-center font-mono text-xs text-neutral-500">
      <div className="flex flex-col items-center gap-3">
        <div className="animate-spin rounded-full h-5 w-5 border-t-2 border-b-2 border-neutral-800 dark:border-neutral-200"></div>
        <span>INITIALIZING SmartERP SESSION...</span>
      </div>
    </div>
  );
}
