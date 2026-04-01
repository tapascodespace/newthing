import { NextRequest, NextResponse } from 'next/server';
import { getServiceClient } from '@/lib/supabase/server';

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const supabase = getServiceClient();

  const { data: market, error } = await supabase
    .from('markets')
    .select('*')
    .eq('id', id)
    .single();

  if (error || !market) {
    return NextResponse.json({ error: 'Market not found' }, { status: 404 });
  }

  // Get best bid and ask
  const [bidRes, askRes] = await Promise.all([
    supabase
      .from('orders')
      .select('price')
      .eq('market_id', id)
      .eq('side', 'bid')
      .in('status', ['open', 'partial'])
      .order('price', { ascending: false })
      .limit(1),
    supabase
      .from('orders')
      .select('price')
      .eq('market_id', id)
      .eq('side', 'ask')
      .in('status', ['open', 'partial'])
      .order('price', { ascending: true })
      .limit(1),
  ]);

  return NextResponse.json({
    market,
    best_bid: bidRes.data?.[0]?.price ?? null,
    best_ask: askRes.data?.[0]?.price ?? null,
  });
}
