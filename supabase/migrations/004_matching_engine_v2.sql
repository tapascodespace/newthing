-- ============================================
-- 004: Atomic Matching Engine v2
-- Moves matching logic into Postgres stored procedures for:
--   - Atomicity (single transaction per match)
--   - Serialized matching per market (advisory locks)
--   - No double-fills (SELECT FOR UPDATE)
--   - Self-trade prevention (Cancel-Newest)
--   - IOC order support
--   - Fee pre-locking and maker/taker fees
-- ============================================

BEGIN;

-- ============================================
-- SCHEMA CHANGES
-- ============================================

-- Orders: add time-in-force and fee tracking
ALTER TABLE orders ADD COLUMN IF NOT EXISTS time_in_force TEXT NOT NULL DEFAULT 'gtc';
ALTER TABLE orders ADD COLUMN IF NOT EXISTS fee_locked DECIMAL(20, 6) NOT NULL DEFAULT 0;

DO $$ BEGIN
  ALTER TABLE orders ADD CONSTRAINT orders_tif_check CHECK (time_in_force IN ('gtc', 'ioc'));
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

-- Markets: per-market fee rates
ALTER TABLE markets ADD COLUMN IF NOT EXISTS maker_fee_rate DECIMAL(10, 6) NOT NULL DEFAULT 0;
ALTER TABLE markets ADD COLUMN IF NOT EXISTS taker_fee_rate DECIMAL(10, 6) NOT NULL DEFAULT 0;

-- Trades: track maker fee separately
ALTER TABLE trades ADD COLUMN IF NOT EXISTS maker_fee DECIMAL(20, 6) NOT NULL DEFAULT 0;

-- Fix any admin-created markets with status='open' → 'active'
UPDATE markets SET status = 'active' WHERE status = 'open';

-- ============================================
-- HELPER: Calculate collateral in SQL
-- ============================================
CREATE OR REPLACE FUNCTION calc_collateral(
  p_price DECIMAL, p_side TEXT,
  p_min DECIMAL, p_max DECIMAL, p_multiplier DECIMAL, p_qty INT
) RETURNS DECIMAL AS $$
BEGIN
  IF p_side IN ('bid', 'long') THEN
    RETURN ROUND((p_price - p_min) * p_multiplier * p_qty, 6);
  ELSE
    RETURN ROUND((p_max - p_price) * p_multiplier * p_qty, 6);
  END IF;
END;
$$ LANGUAGE plpgsql IMMUTABLE;

-- ============================================
-- Lock collateral + fee atomically
-- ============================================
CREATE OR REPLACE FUNCTION lock_collateral_and_fee(
  p_user_id UUID, p_collateral DECIMAL, p_fee DECIMAL
) RETURNS void AS $$
DECLARE
  v_total DECIMAL := p_collateral + p_fee;
BEGIN
  UPDATE balances
  SET available = available - v_total,
      in_orders = in_orders + v_total,
      updated_at = now()
  WHERE user_id = p_user_id
    AND available >= v_total;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Insufficient available balance';
  END IF;
END;
$$ LANGUAGE plpgsql;

-- ============================================
-- Unlock collateral + fee atomically (cancel)
-- ============================================
CREATE OR REPLACE FUNCTION unlock_collateral_and_fee(
  p_user_id UUID, p_collateral DECIMAL, p_fee DECIMAL
) RETURNS void AS $$
DECLARE
  v_total DECIMAL := p_collateral + p_fee;
BEGIN
  UPDATE balances
  SET available = available + v_total,
      in_orders = in_orders - v_total,
      updated_at = now()
  WHERE user_id = p_user_id;
END;
$$ LANGUAGE plpgsql;

-- ============================================
-- POSITION UPSERT with netting (atomic)
-- ============================================
CREATE OR REPLACE FUNCTION upsert_position_atomic(
  p_user_id UUID, p_market_id UUID, p_side TEXT,
  p_quantity INT, p_price DECIMAL, p_collateral DECIMAL,
  p_min_value DECIMAL, p_max_value DECIMAL, p_multiplier DECIMAL
) RETURNS JSONB AS $$
DECLARE
  v_opposite_side TEXT;
  v_opposite RECORD;
  v_net_qty INT;
  v_closing_pnl DECIMAL;
  v_released_old DECIMAL;
  v_released_new DECIMAL;
  v_total_credit DECIMAL;
  v_remaining_new_qty INT;
  v_remaining_new_collateral DECIMAL;
  v_existing RECORD;
  v_new_avg DECIMAL;
BEGIN
  v_opposite_side := CASE WHEN p_side = 'long' THEN 'short' ELSE 'long' END;

  -- Check for opposite position to net against
  SELECT * INTO v_opposite FROM positions
  WHERE user_id = p_user_id AND market_id = p_market_id
    AND side = v_opposite_side AND status = 'open'
  FOR UPDATE;

  IF v_opposite IS NOT NULL THEN
    v_net_qty := LEAST(p_quantity, v_opposite.quantity);

    -- P&L: closing the opposite side
    IF v_opposite_side = 'long' THEN
      v_closing_pnl := ROUND((p_price - v_opposite.avg_entry_price) * p_multiplier * v_net_qty, 6);
    ELSE
      v_closing_pnl := ROUND((v_opposite.avg_entry_price - p_price) * p_multiplier * v_net_qty, 6);
    END IF;

    -- Released collateral from old position (proportional)
    v_released_old := ROUND((v_opposite.collateral_locked::DECIMAL / v_opposite.quantity) * v_net_qty, 6);
    -- Released collateral from new trade side (proportional)
    v_released_new := ROUND((p_collateral::DECIMAL / p_quantity) * v_net_qty, 6);

    v_total_credit := v_closing_pnl + v_released_old + v_released_new;

    -- Credit user: release both collaterals + P&L
    UPDATE balances
    SET available = available + v_total_credit,
        in_positions = in_positions - (v_released_old + v_released_new),
        realized_pnl = realized_pnl + v_closing_pnl,
        updated_at = now()
    WHERE user_id = p_user_id;

    -- Update/close opposite position
    IF v_net_qty >= v_opposite.quantity THEN
      UPDATE positions SET
        status = 'closed',
        realized_pnl = positions.realized_pnl + v_closing_pnl,
        updated_at = now()
      WHERE id = v_opposite.id;
    ELSE
      UPDATE positions SET
        quantity = v_opposite.quantity - v_net_qty,
        collateral_locked = v_opposite.collateral_locked - v_released_old,
        realized_pnl = positions.realized_pnl + v_closing_pnl,
        updated_at = now()
      WHERE id = v_opposite.id;
    END IF;

    -- Create/update same-side position for remainder
    v_remaining_new_qty := p_quantity - v_net_qty;
    IF v_remaining_new_qty > 0 THEN
      v_remaining_new_collateral := ROUND((p_collateral::DECIMAL / p_quantity) * v_remaining_new_qty, 6);

      SELECT * INTO v_existing FROM positions
      WHERE user_id = p_user_id AND market_id = p_market_id
        AND side = p_side AND status = 'open'
      FOR UPDATE;

      IF v_existing IS NOT NULL THEN
        v_new_avg := ROUND(
          (v_existing.avg_entry_price * v_existing.quantity + p_price * v_remaining_new_qty)
          / (v_existing.quantity + v_remaining_new_qty), 6);
        UPDATE positions SET
          quantity = v_existing.quantity + v_remaining_new_qty,
          avg_entry_price = v_new_avg,
          collateral_locked = v_existing.collateral_locked + v_remaining_new_collateral,
          updated_at = now()
        WHERE id = v_existing.id;
      ELSE
        INSERT INTO positions (user_id, market_id, side, quantity, avg_entry_price, collateral_locked)
        VALUES (p_user_id, p_market_id, p_side, v_remaining_new_qty, p_price, v_remaining_new_collateral);
      END IF;
    END IF;

    RETURN jsonb_build_object('netted', v_net_qty, 'pnl', v_closing_pnl);

  ELSE
    -- No opposite position — create or add to same-side
    SELECT * INTO v_existing FROM positions
    WHERE user_id = p_user_id AND market_id = p_market_id
      AND side = p_side AND status = 'open'
    FOR UPDATE;

    IF v_existing IS NOT NULL THEN
      v_new_avg := ROUND(
        (v_existing.avg_entry_price * v_existing.quantity + p_price * p_quantity)
        / (v_existing.quantity + p_quantity), 6);
      UPDATE positions SET
        quantity = v_existing.quantity + p_quantity,
        avg_entry_price = v_new_avg,
        collateral_locked = v_existing.collateral_locked + p_collateral,
        updated_at = now()
      WHERE id = v_existing.id;
    ELSE
      INSERT INTO positions (user_id, market_id, side, quantity, avg_entry_price, collateral_locked)
      VALUES (p_user_id, p_market_id, p_side, p_quantity, p_price, p_collateral);
    END IF;

    RETURN jsonb_build_object('netted', 0, 'pnl', 0);
  END IF;
END;
$$ LANGUAGE plpgsql;

-- ============================================
-- MAIN MATCHING ENGINE (atomic)
-- ============================================
CREATE OR REPLACE FUNCTION execute_match(p_order_id UUID, p_market_id UUID)
RETURNS JSONB AS $$
DECLARE
  v_market RECORD;
  v_incoming RECORD;
  v_resting RECORD;
  v_remaining_qty INT;
  v_fill_qty INT;
  v_trade_price DECIMAL(20,6);

  -- Party identifiers
  v_buyer_id UUID;
  v_seller_id UUID;
  v_bid_order_id UUID;
  v_ask_order_id UUID;
  v_buyer_collateral DECIMAL(20,6);
  v_seller_collateral DECIMAL(20,6);

  -- Fee calculation
  v_taker_fee DECIMAL(20,6);
  v_maker_fee DECIMAL(20,6);

  -- Incoming order local tracking (DB row is updated in loop but RECORD is snapshot)
  v_inc_collateral_remaining DECIMAL(20,6);
  v_inc_fee_remaining DECIMAL(20,6);
  v_inc_filled INT;

  -- Per-fill pre-locked portions
  v_inc_collateral_for_fill DECIMAL(20,6);
  v_inc_fee_for_fill DECIMAL(20,6);
  v_inc_pre_locked DECIMAL(20,6);
  v_inc_actual_collateral DECIMAL(20,6);
  v_inc_refund DECIMAL(20,6);

  v_rest_remaining INT;
  v_rest_collateral_for_fill DECIMAL(20,6);
  v_rest_fee_for_fill DECIMAL(20,6);
  v_rest_pre_locked DECIMAL(20,6);
  v_rest_actual_collateral DECIMAL(20,6);
  v_rest_refund DECIMAL(20,6);

  v_self_trade_hit BOOLEAN := false;
  v_matches JSONB := '[]'::jsonb;
  v_trade_id UUID;
BEGIN
  -- 1. Acquire advisory lock — serializes all matching for this market
  PERFORM pg_advisory_xact_lock(hashtext(p_market_id::text));

  -- 2. Fetch market and incoming order
  SELECT * INTO STRICT v_market FROM markets WHERE id = p_market_id;
  SELECT * INTO STRICT v_incoming FROM orders WHERE id = p_order_id;

  -- Defensive: skip if already filled/cancelled
  IF v_incoming.status NOT IN ('open', 'partial') THEN
    RETURN jsonb_build_object('matches', '[]'::jsonb, 'status', v_incoming.status, 'self_trade_hit', false, 'remaining_qty', 0);
  END IF;

  v_remaining_qty := v_incoming.quantity - v_incoming.filled_quantity;
  v_inc_collateral_remaining := v_incoming.collateral_locked;
  v_inc_fee_remaining := v_incoming.fee_locked;
  v_inc_filled := v_incoming.filled_quantity;

  -- 3. Iterate matching resting orders (price-time priority, FOR UPDATE to prevent double-fills)
  --    NOTE: does NOT filter by user_id — self-trade detected in loop body (Cancel-Newest)
  FOR v_resting IN
    SELECT * FROM orders
    WHERE market_id = p_market_id
      AND status IN ('open', 'partial')
      AND id != p_order_id
      AND (
        (v_incoming.side = 'bid' AND side = 'ask' AND price <= v_incoming.price)
        OR
        (v_incoming.side = 'ask' AND side = 'bid' AND price >= v_incoming.price)
      )
    ORDER BY
      CASE WHEN v_incoming.side = 'bid' THEN price END ASC NULLS LAST,
      CASE WHEN v_incoming.side = 'ask' THEN price END DESC NULLS LAST,
      created_at ASC
    FOR UPDATE
  LOOP
    EXIT WHEN v_remaining_qty <= 0;

    -- Self-trade check: Cancel-Newest model
    -- If we hit our own order at a matchable price, stop and cancel remainder
    IF v_resting.user_id = v_incoming.user_id THEN
      v_self_trade_hit := true;
      EXIT;
    END IF;

    -- Calculate fill
    v_rest_remaining := v_resting.quantity - v_resting.filled_quantity;
    v_fill_qty := LEAST(v_remaining_qty, v_rest_remaining);
    v_trade_price := v_resting.price;  -- Execute at maker's price

    -- Collateral at trade price
    v_buyer_collateral := calc_collateral(v_trade_price, 'bid', v_market.min_value, v_market.max_value, v_market.multiplier, v_fill_qty);
    v_seller_collateral := calc_collateral(v_trade_price, 'ask', v_market.min_value, v_market.max_value, v_market.multiplier, v_fill_qty);

    -- Determine sides
    IF v_incoming.side = 'bid' THEN
      v_buyer_id := v_incoming.user_id;
      v_seller_id := v_resting.user_id;
      v_bid_order_id := v_incoming.id;
      v_ask_order_id := v_resting.id;
      v_inc_actual_collateral := v_buyer_collateral;
      v_rest_actual_collateral := v_seller_collateral;
    ELSE
      v_buyer_id := v_resting.user_id;
      v_seller_id := v_incoming.user_id;
      v_bid_order_id := v_resting.id;
      v_ask_order_id := v_incoming.id;
      v_inc_actual_collateral := v_seller_collateral;
      v_rest_actual_collateral := v_buyer_collateral;
    END IF;

    -- Fees at trade price
    v_taker_fee := ROUND(v_inc_actual_collateral * v_market.taker_fee_rate, 6);
    v_maker_fee := ROUND(v_rest_actual_collateral * v_market.maker_fee_rate, 6);

    -- Pre-locked portions for incoming order (proportional to fill/remaining)
    v_inc_collateral_for_fill := ROUND(v_inc_collateral_remaining * v_fill_qty::DECIMAL / v_remaining_qty, 6);
    v_inc_fee_for_fill := ROUND(v_inc_fee_remaining * v_fill_qty::DECIMAL / v_remaining_qty, 6);
    v_inc_pre_locked := v_inc_collateral_for_fill + v_inc_fee_for_fill;
    v_inc_refund := GREATEST(v_inc_pre_locked - v_inc_actual_collateral - v_taker_fee, 0);

    -- Pre-locked portions for resting order
    v_rest_collateral_for_fill := ROUND(v_resting.collateral_locked * v_fill_qty::DECIMAL / v_rest_remaining, 6);
    v_rest_fee_for_fill := ROUND(v_resting.fee_locked * v_fill_qty::DECIMAL / v_rest_remaining, 6);
    v_rest_pre_locked := v_rest_collateral_for_fill + v_rest_fee_for_fill;
    v_rest_refund := GREATEST(v_rest_pre_locked - v_rest_actual_collateral - v_maker_fee, 0);

    -- 3a. Balance update: incoming order user
    UPDATE balances SET
      in_orders = in_orders - v_inc_pre_locked,
      in_positions = in_positions + v_inc_actual_collateral,
      available = available + v_inc_refund,
      updated_at = now()
    WHERE user_id = v_incoming.user_id;

    -- 3b. Balance update: resting order user
    UPDATE balances SET
      in_orders = in_orders - v_rest_pre_locked,
      in_positions = in_positions + v_rest_actual_collateral,
      available = available + v_rest_refund,
      updated_at = now()
    WHERE user_id = v_resting.user_id;

    -- 3c. Fee pool
    IF v_taker_fee + v_maker_fee > 0 THEN
      UPDATE admin_balances SET
        fee_pool = fee_pool + v_taker_fee + v_maker_fee,
        updated_at = now()
      WHERE id = 'main';
    END IF;

    -- 3d. Update incoming order (local tracking)
    v_inc_filled := v_inc_filled + v_fill_qty;
    v_inc_collateral_remaining := v_inc_collateral_remaining - v_inc_collateral_for_fill;
    v_inc_fee_remaining := v_inc_fee_remaining - v_inc_fee_for_fill;

    UPDATE orders SET
      filled_quantity = v_inc_filled,
      collateral_locked = v_inc_collateral_remaining,
      fee_locked = v_inc_fee_remaining,
      status = CASE WHEN v_inc_filled >= v_incoming.quantity THEN 'filled' ELSE 'partial' END,
      updated_at = now()
    WHERE id = v_incoming.id;

    -- 3e. Update resting order
    UPDATE orders SET
      filled_quantity = v_resting.filled_quantity + v_fill_qty,
      collateral_locked = v_resting.collateral_locked - v_rest_collateral_for_fill,
      fee_locked = v_resting.fee_locked - v_rest_fee_for_fill,
      status = CASE WHEN v_resting.filled_quantity + v_fill_qty >= v_resting.quantity THEN 'filled' ELSE 'partial' END,
      updated_at = now()
    WHERE id = v_resting.id;

    -- 3f. Insert trade
    v_trade_id := gen_random_uuid();
    INSERT INTO trades (id, market_id, bid_order_id, ask_order_id, buyer_id, seller_id,
                        price, quantity, buyer_collateral, seller_collateral,
                        taker_side, taker_fee, maker_fee)
    VALUES (v_trade_id, p_market_id, v_bid_order_id, v_ask_order_id, v_buyer_id, v_seller_id,
            v_trade_price, v_fill_qty, v_buyer_collateral, v_seller_collateral,
            v_incoming.side, v_taker_fee, v_maker_fee);

    -- 3g. Upsert positions for buyer (long) and seller (short)
    PERFORM upsert_position_atomic(
      v_buyer_id, p_market_id, 'long', v_fill_qty, v_trade_price, v_buyer_collateral,
      v_market.min_value, v_market.max_value, v_market.multiplier);
    PERFORM upsert_position_atomic(
      v_seller_id, p_market_id, 'short', v_fill_qty, v_trade_price, v_seller_collateral,
      v_market.min_value, v_market.max_value, v_market.multiplier);

    -- 3h. Append match result
    v_matches := v_matches || jsonb_build_object(
      'trade_id', v_trade_id,
      'price', v_trade_price,
      'quantity', v_fill_qty,
      'buyer_id', v_buyer_id,
      'seller_id', v_seller_id,
      'taker_fee', v_taker_fee,
      'maker_fee', v_maker_fee
    );

    v_remaining_qty := v_remaining_qty - v_fill_qty;
  END LOOP;

  -- 4. Cancel unfilled remainder if: self-trade hit, IOC, or market order
  IF v_remaining_qty > 0
     AND (v_self_trade_hit OR v_incoming.time_in_force = 'ioc' OR v_incoming.order_type = 'market')
  THEN
    UPDATE balances SET
      available = available + v_inc_collateral_remaining + v_inc_fee_remaining,
      in_orders = in_orders - v_inc_collateral_remaining - v_inc_fee_remaining,
      updated_at = now()
    WHERE user_id = v_incoming.user_id;

    UPDATE orders SET
      status = 'cancelled',
      collateral_locked = 0,
      fee_locked = 0,
      updated_at = now()
    WHERE id = v_incoming.id;
  END IF;

  -- 5. Return results
  RETURN jsonb_build_object(
    'matches', v_matches,
    'self_trade_hit', v_self_trade_hit,
    'remaining_qty', v_remaining_qty,
    'status', CASE
      WHEN v_inc_filled >= v_incoming.quantity THEN 'filled'
      WHEN v_remaining_qty > 0 AND (v_self_trade_hit OR v_incoming.time_in_force = 'ioc' OR v_incoming.order_type = 'market') THEN 'cancelled'
      WHEN v_inc_filled > 0 THEN 'partial'
      ELSE 'open'
    END
  );
END;
$$ LANGUAGE plpgsql;

-- ============================================
-- ATOMIC CANCEL ORDER
-- Uses same locking order as execute_match (advisory lock first, then row lock)
-- ============================================
CREATE OR REPLACE FUNCTION cancel_order_atomic(p_order_id UUID, p_user_id UUID)
RETURNS JSONB AS $$
DECLARE
  v_market_id UUID;
  v_order RECORD;
  v_remaining_collateral DECIMAL(20,6);
  v_remaining_fee DECIMAL(20,6);
BEGIN
  -- Get market_id first (no lock, just to acquire advisory lock)
  SELECT market_id INTO v_market_id FROM orders WHERE id = p_order_id;
  IF v_market_id IS NULL THEN
    RAISE EXCEPTION 'Order not found';
  END IF;

  -- Acquire advisory lock (same order as execute_match — prevents deadlocks)
  PERFORM pg_advisory_xact_lock(hashtext(v_market_id::text));

  -- Now lock and read the order
  SELECT * INTO v_order FROM orders
  WHERE id = p_order_id AND user_id = p_user_id AND status IN ('open', 'partial')
  FOR UPDATE;

  IF v_order IS NULL THEN
    RAISE EXCEPTION 'Order not found or already filled/cancelled';
  END IF;

  v_remaining_collateral := v_order.collateral_locked;
  v_remaining_fee := v_order.fee_locked;

  -- Return collateral + fee to available
  UPDATE balances SET
    available = available + v_remaining_collateral + v_remaining_fee,
    in_orders = in_orders - v_remaining_collateral - v_remaining_fee,
    updated_at = now()
  WHERE user_id = p_user_id;

  -- Mark order cancelled
  UPDATE orders SET
    status = 'cancelled',
    collateral_locked = 0,
    fee_locked = 0,
    updated_at = now()
  WHERE id = p_order_id;

  RETURN jsonb_build_object(
    'cancelled', true,
    'refunded_collateral', v_remaining_collateral,
    'refunded_fee', v_remaining_fee
  );
END;
$$ LANGUAGE plpgsql;

COMMIT;
