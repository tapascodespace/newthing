'use client';

import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import Navbar from '@/components/layout/navbar';
import CategoryTabs from '@/components/layout/category-tabs';
import MarketCard from '@/components/market/market-card';

interface Subcategory {
  id: string;
  name: string;
  slug: string;
  is_group: boolean;
  parent_group_id: string | null;
  market_count: number;
}

interface MarketGroup {
  id: string;
  name: string;
  markets: {
    id: string;
    title: string;
    short_title: string;
    period_label: string;
    value_prefix: string;
    value_unit: string;
  }[];
}

export default function CategoryPage() {
  const params = useParams();
  const slug = params.slug as string;

  const [category, setCategory] = useState<{ name: string; subcategories: Subcategory[] } | null>(null);
  const [groups, setGroups] = useState<MarketGroup[]>([]);
  const [selectedSub, setSelectedSub] = useState<string>('all');
  const [expandedGroups, setExpandedGroups] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      fetch(`/api/categories/${slug}`).then((r) => r.json()),
      fetch(`/api/markets?category=${slug}`).then((r) => r.json()),
    ]).then(([catData, marketData]) => {
      setCategory(catData);
      setGroups(marketData.market_groups || []);
      // Start all groups expanded
      const groupIds = (catData?.subcategories || [])
        .filter((s: Subcategory) => s.is_group)
        .map((s: Subcategory) => s.id);
      setExpandedGroups(new Set(groupIds));
      setLoading(false);
    });
  }, [slug]);

  const toggleGroup = (id: string) => {
    setExpandedGroups((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  // Filter groups by selected subcategory
  const filteredGroups = selectedSub === 'all'
    ? groups
    : groups.filter((g: MarketGroup & { subcategory?: { slug: string; parent_group_id?: string } }) => {
        const sub = (g as MarketGroup & { subcategory?: { slug: string; parent_group_id?: string } }).subcategory;
        return sub?.slug === selectedSub;
      });

  const subcategories = category?.subcategories || [];
  const topLevel = subcategories.filter((s) => !s.parent_group_id);
  const groupSubs = subcategories.filter((s) => s.is_group);

  return (
    <>
      <Navbar />
      <main className="flex-1 px-4 py-6 max-w-7xl mx-auto w-full">
        <CategoryTabs activeCategory={slug} />

        <div className="flex gap-6">
          {/* Sidebar */}
          <aside className="w-48 shrink-0 hidden md:block">
            <div className="sticky top-20 space-y-1">
              <button
                onClick={() => setSelectedSub('all')}
                className={`w-full text-left px-3 py-1.5 text-sm rounded-lg transition-colors ${
                  selectedSub === 'all'
                    ? 'bg-[#111111] text-white'
                    : 'text-[#8b949e] hover:text-white hover:bg-[#0a0a0a]'
                }`}
              >
                All
              </button>
              {topLevel.filter((s) => !s.is_group).map((sub) => (
                <button
                  key={sub.id}
                  onClick={() => setSelectedSub(sub.slug)}
                  className={`w-full text-left px-3 py-1.5 text-sm rounded-lg transition-colors ${
                    selectedSub === sub.slug
                      ? 'bg-[#111111] text-white'
                      : 'text-[#8b949e] hover:text-white hover:bg-[#0a0a0a]'
                  }`}
                >
                  {sub.name}
                  <span className="ml-1 text-xs text-[#8b949e]">{sub.market_count}</span>
                </button>
              ))}

              {/* Collapsible groups */}
              {groupSubs.map((group) => {
                const children = subcategories.filter((s) => s.parent_group_id === group.id);
                const isExpanded = expandedGroups.has(group.id);
                return (
                  <div key={group.id}>
                    <button
                      onClick={() => toggleGroup(group.id)}
                      className="w-full text-left px-3 py-1.5 text-sm text-[#8b949e] hover:text-white rounded-lg hover:bg-[#0a0a0a] flex items-center justify-between"
                    >
                      {group.name}
                      <svg
                        className={`w-3 h-3 transition-transform ${isExpanded ? 'rotate-180' : ''}`}
                        fill="none"
                        viewBox="0 0 24 24"
                        stroke="currentColor"
                      >
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                      </svg>
                    </button>
                    {isExpanded && children.map((child) => (
                      <button
                        key={child.id}
                        onClick={() => setSelectedSub(child.slug)}
                        className={`w-full text-left pl-6 pr-3 py-1.5 text-sm rounded-lg transition-colors ${
                          selectedSub === child.slug
                            ? 'bg-[#111111] text-white'
                            : 'text-[#8b949e] hover:text-white hover:bg-[#0a0a0a]'
                        }`}
                      >
                        {child.name}
                      </button>
                    ))}
                  </div>
                );
              })}
            </div>
          </aside>

          {/* Market grid */}
          <div className="flex-1">
            {loading ? (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="h-48 bg-[#0a0a0a] border border-[#1a1a1a] rounded-xl animate-pulse" />
                ))}
              </div>
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                {filteredGroups.map((group) => (
                  <MarketCard key={group.id} group={group} />
                ))}
              </div>
            )}
          </div>
        </div>
      </main>
    </>
  );
}
