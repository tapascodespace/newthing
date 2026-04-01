'use client';

import { useState, useRef, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';

interface SearchMarket {
  id: string;
  title: string;
  short_title: string;
  period_label: string;
  ticker: string;
  best_bid?: number | null;
  best_ask?: number | null;
  value_prefix: string;
  value_unit: string;
}

interface SearchResult {
  id: string;
  name: string;
  slug: string;
  subcategory: {
    name: string;
    category: { name: string; slug: string };
  };
  markets: SearchMarket[];
}

export default function SearchBar() {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<SearchResult[]>([]);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const router = useRouter();

  const search = useCallback(async (q: string) => {
    if (q.length < 1) {
      setResults([]);
      setOpen(false);
      return;
    }
    setLoading(true);
    try {
      const res = await fetch(`/api/search?q=${encodeURIComponent(q)}`);
      const data = await res.json();
      setResults(data.results || []);
      setOpen(true);
    } catch {
      setResults([]);
    } finally {
      setLoading(false);
    }
  }, []);

  const handleChange = (value: string) => {
    setQuery(value);
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => search(value), 200);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && query.trim()) {
      setOpen(false);
      router.push(`/search?q=${encodeURIComponent(query.trim())}`);
    }
    if (e.key === 'Escape') {
      setOpen(false);
      inputRef.current?.blur();
    }
  };

  // Close dropdown on outside click
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  return (
    <div ref={containerRef} className="relative hidden md:flex flex-1 max-w-md mx-8">
      {/* Input */}
      <div className="relative w-full">
        <svg
          className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#8b949e]"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
          strokeWidth={2}
        >
          <circle cx="11" cy="11" r="8" />
          <path d="m21 21-4.3-4.3" strokeLinecap="round" />
        </svg>
        <input
          ref={inputRef}
          type="text"
          value={query}
          onChange={(e) => handleChange(e.target.value)}
          onFocus={() => query.length > 0 && results.length > 0 && setOpen(true)}
          onKeyDown={handleKeyDown}
          placeholder="Search markets..."
          className="w-full pl-9 pr-3 py-1.5 text-sm bg-[#0a0a0a] border border-[#1a1a1a] rounded-lg text-[#e6edf3] placeholder:text-[#8b949e] focus:outline-none focus:border-[#1a1a1a]"
        />
        {loading && (
          <div className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 border-2 border-[#1a1a1a] border-t-transparent rounded-full animate-spin" />
        )}
      </div>

      {/* Dropdown */}
      {open && (
        <div className="absolute top-full left-0 right-0 mt-1 bg-[#0a0a0a] border border-[#1a1a1a] rounded-xl shadow-2xl overflow-hidden z-50">
          {results.length === 0 ? (
            <div className="px-4 py-6 text-center text-sm text-[#8b949e]">
              No results found for &ldquo;{query}&rdquo;
            </div>
          ) : (
            <>
              <div className="max-h-[400px] overflow-y-auto">
                {results.map((group) => (
                  <Link
                    key={group.id}
                    href={`/market/${group.id}`}
                    onClick={() => {
                      setOpen(false);
                      setQuery('');
                    }}
                    className="flex items-center gap-3 px-4 py-3 hover:bg-[#111111] transition-colors border-b border-[#1a1a1a] last:border-b-0"
                  >
                    {/* Initial avatar */}
                    <div className="w-8 h-8 rounded-full bg-[#111111] border border-[#1a1a1a] flex items-center justify-center shrink-0">
                      <span className="text-xs font-bold text-[#8b949e]">
                        {group.name.charAt(0)}
                      </span>
                    </div>
                    {/* Info */}
                    <div className="flex-1 min-w-0">
                      <div className="text-sm font-medium text-white truncate">
                        {group.name}
                      </div>
                      <div className="text-xs text-[#8b949e]">
                        {group.subcategory?.category?.name}
                      </div>
                    </div>
                    {/* Market count */}
                    <span className="text-xs text-[#8b949e] shrink-0">
                      {group.markets?.length || 0} contracts
                    </span>
                  </Link>
                ))}
              </div>
              {/* See all results */}
              <Link
                href={`/search?q=${encodeURIComponent(query)}`}
                onClick={() => {
                  setOpen(false);
                }}
                className="flex items-center justify-center gap-1 px-4 py-2.5 text-sm font-medium text-[#f59e0b] hover:bg-[#111111] transition-colors border-t border-[#1a1a1a]"
              >
                See all results
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M13 7l5 5m0 0l-5 5m5-5H6" />
                </svg>
              </Link>
            </>
          )}
        </div>
      )}
    </div>
  );
}
