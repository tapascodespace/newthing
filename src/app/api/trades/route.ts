import { NextRequest, NextResponse } from 'next/server';
import { getAuthenticatedUser } from '@/lib/auth/verify';
import { getServiceClient } from '@/lib/supabase/server';

export async function GET(req: NextRequest) {
  const user = await getAuthenticatedUser(req.headers.get('authorization'));
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const supabase = getServiceClient();
  const { searchParams } = new URL(req.url);
  const limit = Math.min(parseInt(searchParams.get('limit') || '50'), 100);

  // Get trades where user is either buyer or seller
  const { data, error } = await supabase
    .from('trades')
    .select('id, market_id, price, quantity, buyer_id, seller_id, taker_side, taker_fee, maker_fee, seq, created_at, market:markets(title, short_title, ticker, value_prefix, value_unit)')
    .or(`buyer_id.eq.${user.id},seller_id.eq.${user.id}`)
    .order('seq', { ascending: false })
    .limit(limit);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  // Enrich with user's side and fee
  const trades = (data || []).map(t => {
    const isBuyer = t.buyer_id === user.id;
    return {
      id: t.id,
      market_id: t.market_id,
      market: t.market,
      side: isBuyer ? 'long' : 'short',
      price: t.price,
      quantity: t.quantity,
      fee: isBuyer
        ? (t.taker_side === 'bid' ? t.taker_fee : t.maker_fee)
        : (t.taker_side === 'ask' ? t.taker_fee : t.maker_fee),
      role: (isBuyer && t.taker_side === 'bid') || (!isBuyer && t.taker_side === 'ask') ? 'taker' : 'maker',
      created_at: t.created_at,
    };
  });

  return NextResponse.json({ trades });
}
