'use client';

import { usePrivy } from '@privy-io/react-auth';
import { useCallback } from 'react';

/**
 * Hook that provides authenticated fetch calls to our API.
 */
export function useApi() {
  const { getAccessToken } = usePrivy();

  const apiFetch = useCallback(
    async (path: string, options: RequestInit = {}) => {
      const token = await getAccessToken();
      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
        ...(options.headers as Record<string, string>),
      };
      if (token) {
        headers['Authorization'] = `Bearer ${token}`;
      }

      const res = await fetch(path, { ...options, headers });
      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || 'API request failed');
      }

      return data;
    },
    [getAccessToken]
  );

  return { apiFetch };
}
