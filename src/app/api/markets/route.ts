import { NextRequest, NextResponse } from 'next/server';
import { getServiceClient } from '@/lib/supabase/server';

export async function GET(req: NextRequest) {
  const supabase = getServiceClient();
  const { searchParams } = new URL(req.url);
  const categorySlug = searchParams.get('category');
  const subcategorySlug = searchParams.get('subcategory');

  let query = supabase
    .from('market_groups')
    .select(`
      *,
      subcategory:subcategories!inner(
        *,
        category:categories!inner(*)
      ),
      markets(*)
    `)
    .order('sort_order');

  if (categorySlug) {
    query = query.eq('subcategory.category.slug', categorySlug);
  }
  if (subcategorySlug) {
    query = query.eq('subcategory.slug', subcategorySlug);
  }

  const { data, error } = await query;

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  // Collect all market IDs and fetch best bids/asks in bulk
  const allMarketIds = (data || []).flatMap(
    (g: { markets: { id: string }[] }) => (g.markets || []).map((m) => m.id)
  );

  if (allMarketIds.length > 0) {
    // Best bids: highest open bid per market
    const { data: bids } = await supabase.rpc('get_best_prices', {});

    // Fallback: query open orders grouped manually if RPC doesn't exist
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

    // Build lookup: best bid/ask per market_id
    const bestBids: Record<string, number> = {};
    const bestAsks: Record<string, number> = {};
    for (const row of bidRes.data || []) {
      if (!(row.market_id in bestBids)) bestBids[row.market_id] = row.price;
    }
    for (const row of askRes.data || []) {
      if (!(row.market_id in bestAsks)) bestAsks[row.market_id] = row.price;
    }

    // Fetch volume per market
    const { data: volumeRows } = await supabase
      .from('trades')
      .select('market_id, buyer_collateral, seller_collateral')
      .in('market_id', allMarketIds);

    const volumeByMarket: Record<string, number> = {};
    for (const row of volumeRows || []) {
      volumeByMarket[row.market_id] = (volumeByMarket[row.market_id] ?? 0) +
        Number(row.buyer_collateral) + Number(row.seller_collateral);
    }

    // Enrich markets with best_bid / best_ask
    for (const group of data || []) {
      let groupVolume = 0;
      (group as { markets: { id: string; best_bid?: number | null; best_ask?: number | null }[] }).markets =
        ((group as { markets: { id: string }[] }).markets || []).map((m) => {
          groupVolume += volumeByMarket[m.id] ?? 0;
          return {
            ...m,
            best_bid: bestBids[m.id] ?? null,
            best_ask: bestAsks[m.id] ?? null,
          };
        });
      (group as { volume?: number }).volume = groupVolume;
    }
  }

  return NextResponse.json({ market_groups: data });
}
