import { getServiceClient } from '@/lib/supabase/server';
import { calculateCollateral } from './calculations';

interface Market {
  id: string;
  min_value: number;
  max_value: number;
  multiplier: number;
  tick_size: number;
  taker_fee_rate: number;
  maker_fee_rate: number;
  status: string;
}

/**
 * Place an order and attempt to match it.
 * Validation and collateral locking happen in JS.
 * Matching happens atomically in a Postgres stored procedure.
 */
export async function placeOrder(params: {
  userId: string;
  marketId: string;
  side: 'bid' | 'ask';
  price: number;
  quantity: number;
  orderType: 'limit' | 'market';
  timeInForce?: 'gtc' | 'ioc';
  postOnly?: boolean;
}) {
  const supabase = getServiceClient();
  const { userId, marketId, side, quantity, orderType, timeInForce = 'gtc', postOnly = false } = params;
  let { price } = params;

  // 1. Fetch market
  const { data: market, error: marketErr } = await supabase
    .from('markets')
    .select('*')
    .eq('id', marketId)
    .single();

  if (marketErr || !market) throw new Error('Market not found');
  if (market.status !== 'active') throw new Error('Market is not active');

  const m = market as Market;

  // 2. Handle market orders: use worst-case price for collateral
  if (orderType === 'market') {
    price = side === 'bid' ? m.max_value : m.min_value;
  } else {
    // Validate price bounds (limit orders only)
    if (price < m.min_value || price > m.max_value) {
      throw new Error(`Price must be between ${m.min_value} and ${m.max_value}`);
    }
    // Check tick alignment
    const tickCheck = Math.round((price - m.min_value) * 1e6) % Math.round(m.tick_size * 1e6);
    if (tickCheck !== 0) {
      throw new Error(`Price must be on a valid tick (increment of ${m.tick_size})`);
    }
  }

  if (postOnly && orderType !== 'limit') {
    throw new Error('Post-only is only valid for limit orders');
  }

  // 3. Calculate collateral + fee (pre-lock at taker rate)
  const collateralRequired = calculateCollateral(
    price, side, m.min_value, m.max_value, m.multiplier, quantity
  );
  const feeLocked = roundTo6(collateralRequired * (m.taker_fee_rate || 0));

  // 4. Lock collateral + fee atomically
  const { error: lockErr } = await supabase.rpc('lock_collateral_and_fee', {
    p_user_id: userId,
    p_collateral: collateralRequired,
    p_fee: feeLocked,
  });

  if (lockErr) throw new Error(`Insufficient balance`);

  // 5. Insert order
  const { data: order, error: orderErr } = await supabase
    .from('orders')
    .insert({
      user_id: userId,
      market_id: marketId,
      side,
      price,
      quantity,
      order_type: orderType,
      time_in_force: timeInForce,
      post_only: postOnly,
      collateral_locked: collateralRequired,
      fee_locked: feeLocked,
    })
    .select()
    .single();

  if (orderErr || !order) {
    // Rollback: unlock collateral + fee
    await supabase.rpc('unlock_collateral_and_fee', {
      p_user_id: userId,
      p_collateral: collateralRequired,
      p_fee: feeLocked,
    });
    throw new Error('Failed to create order');
  }

  // 6. Execute matching atomically in Postgres
  const { data: matchResult, error: matchErr } = await supabase.rpc('execute_match', {
    p_order_id: order.id,
    p_market_id: marketId,
  });

  if (matchErr) {
    console.error('Match error:', matchErr.message);
  }

  return { order, matchResult: matchResult || { matches: [], status: 'open' } };
}

/**
 * Cancel an open order atomically via Postgres stored procedure.
 * Uses advisory lock to prevent race with matching.
 */
export async function cancelOrder(orderId: string, userId: string) {
  const supabase = getServiceClient();

  const { data, error } = await supabase.rpc('cancel_order_atomic', {
    p_order_id: orderId,
    p_user_id: userId,
  });

  if (error) {
    throw new Error(error.message || 'Cancel failed');
  }

  return data;
}

function roundTo6(n: number): number {
  return Math.round(n * 1e6) / 1e6;
}
