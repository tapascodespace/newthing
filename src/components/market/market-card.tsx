'use client';

import Link from 'next/link';
import { formatCompactUsd } from '@/lib/format';

interface Market {
  id: string;
  title: string;
  short_title: string;
  period_label: string;
  value_prefix: string;
  value_unit: string;
  best_bid?: number | null;
  best_ask?: number | null;
}

interface MarketGroup {
  id: string;
  name: string;
  icon_url?: string;
  volume?: number;
  markets: Market[];
}

export default function MarketCard({ group }: { group: MarketGroup }) {
  return (
    <Link href={`/market/${group.id}`}>
      <div className="p-4 bg-[#0a0a0a] border border-[#1a1a1a] rounded-xl hover:bg-[#111111] transition-colors cursor-pointer">
        {/* Header */}
        <div className="flex items-center gap-3 mb-3">
          <div className="w-8 h-8 rounded-full bg-[#111111] flex items-center justify-center shrink-0">
            <span className="text-xs font-bold text-[#8b949e]">{group.name.charAt(0)}</span>
          </div>
          <h3 className="text-sm font-semibold text-white truncate">{group.name}</h3>
        </div>

        {/* Market rows */}
        <div className="space-y-2">
          {group.markets
            .sort((a, b) => (a.period_label || '').localeCompare(b.period_label || ''))
            .slice(0, 4)
            .map((market) => (
              <div key={market.id} className="flex items-center justify-between">
                <span className="text-xs text-[#8b949e] truncate mr-2">
                  {market.period_label || market.short_title}
                </span>
                <div className="flex gap-1.5">
                  <span className="px-2 py-0.5 text-xs font-medium bg-[#ef4444]/15 text-[#ef4444] rounded">
                    {market.best_bid != null
                      ? `${market.value_prefix}${Number(market.best_bid).toFixed(1)}${market.value_unit}`
                      : '—'}
                  </span>
                  <span className="px-2 py-0.5 text-xs font-medium bg-[#22c55e]/15 text-[#22c55e] rounded">
                    {market.best_ask != null
                      ? `${market.value_prefix}${Number(market.best_ask).toFixed(1)}${market.value_unit}`
                      : '—'}
                  </span>
                </div>
              </div>
            ))}
        </div>

        {/* Volume */}
        <div className="mt-2 pt-1.5 border-t border-[#30363d]/50 text-right">
          <span className="text-[10px] text-[#484f58]">
            Vol: {formatCompactUsd(group.volume ?? 0)}
          </span>
        </div>
      </div>
    </Link>
  );
}
