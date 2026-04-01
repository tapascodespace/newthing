import { NextRequest, NextResponse } from 'next/server';
import { getServiceClient } from '@/lib/supabase/server';
import { calculateSettlementPayout } from '@/lib/exchange/calculations';

// Simple admin check — in production, use proper admin auth
// For MVP, check a hardcoded admin privy ID from env
async function isAdmin(authHeader: string | null): Promise<boolean> {
  // TODO: Implement proper admin auth. For now, accept service role requests.
  // In development, any authenticated user can settle.
  return authHeader?.startsWith('Bearer ') ?? false;
}

export async function POST(req: NextRequest) {
  const authorized = await isAdmin(req.headers.get('authorization'));
  if (!authorized) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const { market_id, settlement_value, source } = await req.json();

    if (!market_id || settlement_value === undefined) {
      return NextResponse.json({ error: 'market_id and settlement_value required' }, { status: 400 });
    }

    const supabase = getServiceClient();

    // Get market
    const { data: market, error: marketErr } = await supabase
      .from('markets')
      .select('*')
      .eq('id', market_id)
      .single();

    if (marketErr || !market) {
      return NextResponse.json({ error: 'Market not found' }, { status: 404 });
    }

    // Update market as settled
    await supabase
      .from('markets')
      .update({
        settlement_value: Number(settlement_value),
        settlement_source: source || null,
        status: 'settled',
        updated_at: new Date().toISOString(),
      })
      .eq('id', market_id);

    // Settle all open positions
    const { data: positions } = await supabase
      .from('positions')
      .select('*')
      .eq('market_id', market_id)
      .eq('status', 'open');

    let settledCount = 0;
    for (const pos of positions || []) {
      const payout = calculateSettlementPayout(
        Number(settlement_value),
        pos.side as 'long' | 'short',
        Number(market.min_value),
        Number(market.max_value),
        Number(market.multiplier),
        pos.quantity
      );
      const pnl = payout - Number(pos.collateral_locked);

      await supabase.rpc('settle_position', {
        p_user_id: pos.user_id,
        p_payout: payout,
        p_collateral_release: Number(pos.collateral_locked),
        p_pnl: pnl,
      });

      await supabase
        .from('positions')
        .update({
          status: 'settled',
          realized_pnl: Number(pos.realized_pnl) + pnl,
          updated_at: new Date().toISOString(),
        })
        .eq('id', pos.id);

      settledCount++;
    }

    // Cancel all open orders and return collateral
    const { data: openOrders } = await supabase
      .from('orders')
      .select('*')
      .eq('market_id', market_id)
      .in('status', ['open', 'partial']);

    let cancelledCount = 0;
    for (const order of openOrders || []) {
      const remainingCollateral = Number(order.collateral_locked);
      const remainingFee = Number(order.fee_locked || 0);

      await supabase.rpc('unlock_collateral_and_fee', {
        p_user_id: order.user_id,
        p_collateral: remainingCollateral,
        p_fee: remainingFee,
      });

      await supabase
        .from('orders')
        .update({ status: 'cancelled', collateral_locked: 0, fee_locked: 0, updated_at: new Date().toISOString() })
        .eq('id', order.id);

      cancelledCount++;
    }

    return NextResponse.json({
      success: true,
      settled_positions: settledCount,
      cancelled_orders: cancelledCount,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Settlement failed';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
