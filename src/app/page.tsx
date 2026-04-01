'use client';

import { useEffect, useState } from 'react';
import Navbar from '@/components/layout/navbar';
import CategoryTabs from '@/components/layout/category-tabs';
import MarketCard from '@/components/market/market-card';

interface MarketGroup {
  id: string;
  name: string;
  icon_url?: string;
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

export default function Home() {
  const [groups, setGroups] = useState<MarketGroup[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/markets')
      .then((r) => r.json())
      .then((data) => {
        setGroups(data.market_groups || []);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  return (
    <>
      <Navbar />
      <main className="flex-1 px-4 py-6 max-w-7xl mx-auto w-full">
        <CategoryTabs activeCategory="all" />

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {[1, 2, 3].map((i) => (
              <div
                key={i}
                className="h-48 bg-[#0a0a0a] border border-[#1a1a1a] rounded-xl animate-pulse"
              />
            ))}
          </div>
        ) : groups.length === 0 ? (
          <div className="text-center py-20 text-[#8b949e]">
            <p className="text-lg">No markets available yet.</p>
            <p className="text-sm mt-1">Markets will appear here once data is loaded.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {groups.map((group) => (
              <MarketCard key={group.id} group={group} />
            ))}
          </div>
        )}
      </main>
    </>
  );
}
