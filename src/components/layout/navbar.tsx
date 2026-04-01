'use client';

import { useAuth } from '@/hooks/use-auth';
import { usePrivy } from '@privy-io/react-auth';
import Link from 'next/link';
import { useEffect, useState, useCallback } from 'react';
import SearchBar from './search-bar';

function useBalances() {
  const { authenticated } = usePrivy();
  const { getAccessToken } = useAuth();
  const [portfolio, setPortfolio] = useState<number | null>(null);
  const [cash, setCash] = useState<number | null>(null);

  const refresh = useCallback(async () => {
    if (!authenticated) return;
    try {
      const token = await getAccessToken();
      if (!token) return;
      const res = await fetch('/api/balances', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) return;
      const data = await res.json();
      setPortfolio(data.total ?? 0);
      setCash(data.available ?? 0);
    } catch {
      // silently fail
    }
  }, [authenticated, getAccessToken]);

  useEffect(() => {
    refresh();
    const interval = setInterval(refresh, 30000);
    return () => clearInterval(interval);
  }, [refresh]);

  return { portfolio, cash };
}

function formatUsd(val: number | null) {
  if (val === null) return '$—';
  return `$${val.toFixed(2)}`;
}

export default function Navbar() {
  const { ready, authenticated, truncatedAddress, login, logout } = useAuth();
  const { portfolio, cash } = useBalances();

  return (
    <nav className="sticky top-0 z-50 flex items-center justify-between h-14 px-4 border-b border-[#1a1a1a] bg-[#000000]">
      {/* Left: Logo */}
      <Link href="/" className="text-lg font-bold tracking-tight">
        <span className="text-[#D4A017]">Metric</span><span className="text-white"> Exchange</span>
      </Link>

      {/* Center: Search */}
      <SearchBar />

      {/* Right: Auth */}
      <div className="flex items-center gap-3">
        {!ready ? (
          <div className="w-20 h-8 bg-[#0a0a0a] rounded-lg animate-pulse" />
        ) : authenticated ? (
          <>
            <Link
              href="/portfolio"
              className="flex items-center gap-4 hover:opacity-80 transition-opacity"
            >
              <div className="text-right">
                <div className="text-[11px] text-[#8b949e] leading-tight">Portfolio</div>
                <div className="text-sm font-semibold text-white leading-tight">{formatUsd(portfolio)}</div>
              </div>
              <div className="text-right">
                <div className="text-[11px] text-[#8b949e] leading-tight">Cash</div>
                <div className="text-sm font-semibold text-[#3fb950] leading-tight">{formatUsd(cash)}</div>
              </div>
            </Link>
            <Link
              href="/deposit"
              className="px-3 py-1.5 text-sm font-medium bg-[#D4A017] text-white rounded-lg hover:bg-[#B8891A] transition-colors"
            >
              Deposit
            </Link>
            <button
              onClick={logout}
              className="text-sm text-[#8b949e] hover:text-white transition-colors font-mono"
            >
              {truncatedAddress}
            </button>
          </>
        ) : (
          <button
            onClick={login}
            className="px-4 py-1.5 text-sm font-medium bg-white text-black rounded-lg hover:bg-gray-200 transition-colors"
          >
            Log In
          </button>
        )}
      </div>
    </nav>
  );
}
