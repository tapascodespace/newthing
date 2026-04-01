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

export default function TrendingPage() {
  const [mag7, setMag7] = useState<MarketGroup[]>([]);
  const [privateCredit, setPrivateCredit] = useState<MarketGroup[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/trending')
      .then((r) => r.json())
      .then((data) => {
        setMag7(data.mag7 || []);
        setPrivateCredit(data.private_credit || []);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  const skeletons = [1, 2, 3, 4].map((i) => (
    <div key={i} className="h-48 bg-[#161b22] border border-[#30363d] rounded-xl animate-pulse" />
  ));

  return (
    <>
      <Navbar />
      <main className="flex-1 px-4 py-6 max-w-7xl mx-auto w-full">
        <CategoryTabs activeCategory="trending" />

        {/* Mag 7 */}
        <section className="mb-10">
          <h2 className="text-base font-semibold text-white mb-4">
            Magnificent 7
            <span className="ml-2 text-xs font-normal text-[#8b949e]">NVDA · MSFT · AAPL · AMZN · GOOGL · META · TSLA</span>
          </h2>
          {loading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">{skeletons}</div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
              {mag7.map((group) => (
                <MarketCard key={group.id} group={group} />
              ))}
            </div>
          )}
        </section>

        {/* Private Credit */}
        <section>
          <h2 className="text-base font-semibold text-white mb-4">
            Private Credit & Asset Management
            <span className="ml-2 text-xs font-normal text-[#8b949e]">BX · APO · ARES · KKR · OWL · CG</span>
          </h2>
          {loading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">{skeletons}</div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
              {privateCredit.map((group) => (
                <MarketCard key={group.id} group={group} />
              ))}
            </div>
          )}
        </section>
      </main>
    </>
  );
}
