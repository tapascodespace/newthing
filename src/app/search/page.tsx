'use client';

import { Suspense, useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import Navbar from '@/components/layout/navbar';
import MarketCard from '@/components/market/market-card';
import Link from 'next/link';

interface MarketGroup {
  id: string;
  name: string;
  icon_url?: string;
  subcategory: {
    name: string;
    category: { name: string; slug: string };
  };
  markets: {
    id: string;
    title: string;
    short_title: string;
    period_label: string;
    value_prefix: string;
    value_unit: string;
    best_bid?: number | null;
    best_ask?: number | null;
  }[];
}

export default function SearchPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#000000]" />}>
      <SearchPageContent />
    </Suspense>
  );
}

function SearchPageContent() {
  const searchParams = useSearchParams();
  const q = searchParams.get('q') || '';
  const [results, setResults] = useState<MarketGroup[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!q) {
      setResults([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    fetch(`/api/search?q=${encodeURIComponent(q)}&limit=50`)
      .then((r) => r.json())
      .then((data) => {
        setResults(data.results || []);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, [q]);

  return (
    <>
      <Navbar />
      <main className="flex-1 px-4 py-6 max-w-7xl mx-auto w-full">
        <div className="mb-6">
          <Link href="/" className="text-sm text-[#8b949e] hover:text-white transition-colors">
            &larr; Back to markets
          </Link>
        </div>

        <h1 className="text-xl font-bold text-white mb-1">
          Search results for &ldquo;{q}&rdquo;
        </h1>
        <p className="text-sm text-[#8b949e] mb-6">
          {loading ? 'Searching...' : `${results.length} market group${results.length !== 1 ? 's' : ''} found`}
        </p>

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {[1, 2, 3].map((i) => (
              <div
                key={i}
                className="h-48 bg-[#0a0a0a] border border-[#1a1a1a] rounded-xl animate-pulse"
              />
            ))}
          </div>
        ) : results.length === 0 ? (
          <div className="text-center py-20 text-[#8b949e]">
            <p className="text-lg">No markets found.</p>
            <p className="text-sm mt-1">Try a different search term.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {results.map((group) => (
              <MarketCard key={group.id} group={group} />
            ))}
          </div>
        )}
      </main>
    </>
  );
}
