import { NextRequest, NextResponse } from 'next/server';
import { getAuthenticatedUser } from '@/lib/auth/verify';
import { getServiceClient } from '@/lib/supabase/server';
import { placeOrder } from '@/lib/exchange/matching-engine';

export async function GET(req: NextRequest) {
  const user = await getAuthenticatedUser(req.headers.get('authorization'));
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const supabase = getServiceClient();
  const { searchParams } = new URL(req.url);
  const status = searchParams.get('status');

  let query = supabase
    .from('orders')
    .select('*, market:markets(title, short_title, ticker, value_prefix, value_unit)')
    .eq('user_id', user.id)
    .order('created_at', { ascending: false });

  if (status) {
    query = query.eq('status', status);
  }

  const { data, error } = await query;

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ orders: data });
}

export async function POST(req: NextRequest) {
  const user = await getAuthenticatedUser(req.headers.get('authorization'));
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  try {
    const body = await req.json();
    const { market_id, side, price, quantity, order_type, time_in_force, post_only } = body;

    if (!market_id || !side || !quantity) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
    }

    if (!['bid', 'ask'].includes(side)) {
      return NextResponse.json({ error: 'Side must be bid or ask' }, { status: 400 });
    }

    if (order_type === 'limit' && (price === undefined || price === null)) {
      return NextResponse.json({ error: 'Price required for limit orders' }, { status: 400 });
    }

    if (time_in_force && !['gtc', 'ioc'].includes(time_in_force)) {
      return NextResponse.json({ error: 'time_in_force must be gtc or ioc' }, { status: 400 });
    }

    if (post_only && time_in_force === 'ioc') {
      return NextResponse.json({ error: 'post_only and IOC are contradictory' }, { status: 400 });
    }

    const result = await placeOrder({
      userId: user.id,
      marketId: market_id,
      side,
      price: Number(price) || 0,
      quantity: Number(quantity),
      orderType: order_type || 'limit',
      timeInForce: time_in_force || 'gtc',
      postOnly: post_only || false,
    });

    return NextResponse.json(result);
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Order failed';
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
