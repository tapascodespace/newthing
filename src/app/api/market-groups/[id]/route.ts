import { NextRequest, NextResponse } from 'next/server';
import { getServiceClient } from '@/lib/supabase/server';

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const supabase = getServiceClient();

  const { data, error } = await supabase
    .from('market_groups')
    .select(`
      *,
      subcategory:subcategories(*,
        category:categories(*)
      ),
      markets(*)
    `)
    .eq('id', id)
    .single();

  if (error || !data) {
    return NextResponse.json({ error: 'Market group not found' }, { status: 404 });
  }

  const marketIds = (data.markets || []).map((m: { id: string }) => m.id);

  // Get best bid/ask/last trade + volume/OI stats for all markets in parallel
  const marketsWithPrices = await Promise.all(
    (data.markets || []).map(async (market: { id: string }) => {
      const [bidRes, askRes, lastTradeRes] = await Promise.all([
        supabase
          .from('orders')
          .select('price')
          .eq('market_id', market.id)
          .eq('side', 'bid')
          .in('status', ['open', 'partial'])
          .order('price', { ascending: false })
          .limit(1),
        supabase
          .from('orders')
          .select('price')
          .eq('market_id', market.id)
          .eq('side', 'ask')
          .in('status', ['open', 'partial'])
          .order('price', { ascending: true })
          .limit(1),
        supabase
          .from('trades')
          .select('price')
          .eq('market_id', market.id)
          .order('created_at', { ascending: false })
          .limit(1),
      ]);

      return {
        ...market,
        best_bid: bidRes.data?.[0]?.price ?? null,
        best_ask: askRes.data?.[0]?.price ?? null,
        last_trade_price: lastTradeRes.data?.[0]?.price ?? null,
      };
    })
  );

  // Fetch volume + contracts traded per market
  const { data: tradeRows } = await supabase
    .from('trades')
    .select('market_id, buyer_collateral, seller_collateral, quantity')
    .in('market_id', marketIds);

  const volumeMap: Record<string, number> = {};
  const contractsMap: Record<string, number> = {};
  for (const row of tradeRows || []) {
    volumeMap[row.market_id] = (volumeMap[row.market_id] ?? 0) +
      Number(row.buyer_collateral) + Number(row.seller_collateral);
    contractsMap[row.market_id] = (contractsMap[row.market_id] ?? 0) + Number(row.quantity);
  }

  // Fetch open interest per market
  const { data: posRows } = await supabase
    .from('positions')
    .select('market_id, collateral_locked, quantity')
    .in('market_id', marketIds)
    .eq('status', 'open');

  const oiDollarsMap: Record<string, number> = {};
  const oiContractsMap: Record<string, number> = {};
  for (const row of posRows || []) {
    oiDollarsMap[row.market_id] = (oiDollarsMap[row.market_id] ?? 0) + Number(row.collateral_locked);
    oiContractsMap[row.market_id] = (oiContractsMap[row.market_id] ?? 0) + Number(row.quantity);
  }

  // Attach stats to each market
  const marketsWithStats = marketsWithPrices.map((m) => ({
    ...m,
    volume: volumeMap[m.id] ?? 0,
    contracts_traded: contractsMap[m.id] ?? 0,
    oi_dollars: oiDollarsMap[m.id] ?? 0,
    oi_contracts: oiContractsMap[m.id] ?? 0,
  }));

  return NextResponse.json({
    ...data,
    markets: marketsWithStats,
  });
}
