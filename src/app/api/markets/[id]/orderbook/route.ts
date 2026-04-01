import { NextRequest, NextResponse } from 'next/server';
import { getServiceClient } from '@/lib/supabase/server';

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const supabase = getServiceClient();

  // Get all open bids and asks, aggregated by price level
  const [bidsRes, asksRes] = await Promise.all([
    supabase
      .from('orders')
      .select('price, quantity, filled_quantity')
      .eq('market_id', id)
      .eq('side', 'bid')
      .in('status', ['open', 'partial'])
      .order('price', { ascending: false }),
    supabase
      .from('orders')
      .select('price, quantity, filled_quantity')
      .eq('market_id', id)
      .eq('side', 'ask')
      .in('status', ['open', 'partial'])
      .order('price', { ascending: true }),
  ]);

  // Aggregate by price level
  const aggregateByPrice = (orders: { price: number; quantity: number; filled_quantity: number }[]) => {
    const map = new Map<number, number>();
    for (const o of orders) {
      const remaining = o.quantity - o.filled_quantity;
      map.set(Number(o.price), (map.get(Number(o.price)) || 0) + remaining);
    }
    return Array.from(map.entries()).map(([price, quantity]) => ({ price, quantity }));
  };

  return NextResponse.json({
    bids: aggregateByPrice(bidsRes.data || []),
    asks: aggregateByPrice(asksRes.data || []),
  });
}
