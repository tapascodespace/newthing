'use client';

import { usePrivy } from '@privy-io/react-auth';
import { useEffect, useRef, useCallback } from 'react';

export function useAuth() {
  const { ready, authenticated, user, login, logout, getAccessToken } = usePrivy();
  const synced = useRef(false);

  const syncUser = useCallback(async () => {
    if (!authenticated || synced.current) return;
    try {
      const token = await getAccessToken();
      if (!token) return;
      await fetch('/api/auth/login', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      });
      synced.current = true;
    } catch (err) {
      console.error('Failed to sync user:', err);
    }
  }, [authenticated, getAccessToken]);

  useEffect(() => {
    syncUser();
  }, [syncUser]);

  // Reset sync flag on logout
  useEffect(() => {
    if (!authenticated) {
      synced.current = false;
    }
  }, [authenticated]);

  const walletAddress = user?.wallet?.address;
  const truncatedAddress = walletAddress
    ? `${walletAddress.slice(0, 6)}...${walletAddress.slice(-4)}`
    : null;

  return {
    ready,
    authenticated,
    user,
    walletAddress,
    truncatedAddress,
    login,
    logout,
    getAccessToken,
  };
}
