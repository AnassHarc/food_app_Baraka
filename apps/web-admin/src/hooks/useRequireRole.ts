'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { getStoredUser, getToken, type StoredUser } from '@shared/auth/index';

/**
 * Redirects to /login when the visitor is not signed in or does not have the
 * expected role. Returns `true` once the session has been verified so pages can
 * avoid flashing protected content.
 */
export function useRequireRole(role: StoredUser['role']) {
  const router = useRouter();
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const token = getToken();
    const user = getStoredUser();

    if (!token || !user || user.role !== role) {
      router.replace('/login');
      return;
    }

    setReady(true);
  }, [role, router]);

  return ready;
}
