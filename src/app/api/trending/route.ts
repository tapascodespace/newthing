import { NextResponse } from 'next/server';
import { getServiceClient } from '@/lib/supabase/server';

const MAG7_SLUGS = [
  'nvda-revenue',
  'msft-revenue',
  'aapl-revenue',
  'amzn-revenue',
  'googl-revenue',
  'meta-revenue',
  'tsla-revenue',
];

const PRIVATE_CREDIT_SLUGS = [
  'bx-revenue',
  'apo-revenue',
  'ares-revenue',
  'kkr-revenue',
  'owl-revenue',
  'cg-revenue',
];

export async function GET() {
  const supabase = getServiceClient();

  const { data, error } = await supabase
    .from('market_groups')
    .select(`
      *,
      subcategory:subcategories!inner(
        *,
        category:categories!inner(*)
      ),
      markets(*)
    `)
    .in('slug', [...MAG7_SLUGS, ...PRIVATE_CREDIT_SLUGS]);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  // Enrich with best bid/ask
  const allMarketIds = (data || []).flatMap(
    (g: { markets: { id: string }[] }) => (g.markets || []).map((m) => m.id)
  );

  if (allMarketIds.length > 0) {
    const [bidRes, askRes] = await Promise.all([
      supabase
        .from('orders')
        .select('market_id, price')
        .in('market_id', allMarketIds)
        .eq('side', 'bid')
        .in('status', ['open', 'partial'])
        .order('price', { ascending: false }),
      supabase
        .from('orders')
        .select('market_id, price')
        .in('market_id', allMarketIds)
        .eq('side', 'ask')
        .in('status', ['open', 'partial'])
        .order('price', { ascending: true }),
    ]);

    const bestBids: Record<string, number> = {};
    const bestAsks: Record<string, number> = {};
    for (const row of bidRes.data || []) {
      if (!(row.market_id in bestBids)) bestBids[row.market_id] = row.price;
    }
    for (const row of askRes.data || []) {
      if (!(row.market_id in bestAsks)) bestAsks[row.market_id] = row.price;
    }

    for (const group of data || []) {
      (group as { markets: { id: string; best_bid?: number | null; best_ask?: number | null }[] }).markets =
        ((group as { markets: { id: string }[] }).markets || []).map((m) => ({
          ...m,
          best_bid: bestBids[m.id] ?? null,
          best_ask: bestAsks[m.id] ?? null,
        }));
    }
  }

  // Sort: Mag 7 first (in defined order), then Private Credit
  const mag7 = MAG7_SLUGS.map((slug) => data.find((g) => g.slug === slug)).filter(Boolean);
  const privateCredit = PRIVATE_CREDIT_SLUGS.map((slug) => data.find((g) => g.slug === slug)).filter(Boolean);

  return NextResponse.json({ mag7, private_credit: privateCredit });
}
