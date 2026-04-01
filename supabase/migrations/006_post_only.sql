-- Add post-only (resting order only) support.
-- Post-only orders are rejected if they would immediately match.

ALTER TABLE orders ADD COLUMN IF NOT EXISTS post_only BOOLEAN NOT NULL DEFAULT false;

-- Update execute_match to check post-only before matching
CREATE OR REPLACE FUNCTION execute_match(p_order_id UUID, p_market_id UUID)
RETURNS JSONB AS $$
DECLARE
  v_market RECORD;
  v_incoming RECORD;
  v_resting RECORD;
  v_remaining_qty INT;
  v_fill_qty INT;
  v_trade_price DECIMAL(20,6);

  v_buyer_id UUID;
  v_seller_id UUID;
  v_bid_order_id UUID;
  v_ask_order_id UUID;
  v_buyer_collateral DECIMAL(20,6);
  v_seller_collateral DECIMAL(20,6);

  v_taker_fee DECIMAL(20,6);
  v_maker_fee DECIMAL(20,6);

  v_inc_collateral_remaining DECIMAL(20,6);
  v_inc_fee_remaining DECIMAL(20,6);
  v_inc_filled INT;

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
  PERFORM pg_advisory_xact_lock(hashtext(p_market_id::text));

  SELECT * INTO STRICT v_market FROM markets WHERE id = p_market_id;
  SELECT * INTO STRICT v_incoming FROM orders WHERE id = p_order_id;

  IF v_incoming.status NOT IN ('open', 'partial') THEN
    RETURN jsonb_build_object('matches', '[]'::jsonb, 'status', v_incoming.status, 'self_trade_hit', false, 'remaining_qty', 0);
  END IF;

  -- POST-ONLY CHECK: if order is post_only, reject if it would match anything
  IF v_incoming.post_only THEN
    PERFORM 1 FROM orders
    WHERE market_id = p_market_id
      AND status IN ('open', 'partial')
      AND id != p_order_id
      AND (
        (v_incoming.side = 'bid' AND side = 'ask' AND price <= v_incoming.price)
        OR
        (v_incoming.side = 'ask' AND side = 'bid' AND price >= v_incoming.price)
      )
    LIMIT 1;

    IF FOUND THEN
      -- Would match — cancel the post-only order, return collateral+fee
      UPDATE balances SET
        available = available + v_incoming.collateral_locked + v_incoming.fee_locked,
        in_orders = in_orders - v_incoming.collateral_locked - v_incoming.fee_locked,
        updated_at = now()
      WHERE user_id = v_incoming.user_id;

      UPDATE orders SET
        status = 'cancelled',
        collateral_locked = 0,
        fee_locked = 0,
        updated_at = now()
      WHERE id = p_order_id;

      RETURN jsonb_build_object(
        'matches', '[]'::jsonb,
        'post_only_cancelled', true,
        'self_trade_hit', false,
        'remaining_qty', v_incoming.quantity - v_incoming.filled_quantity,
        'status', 'cancelled'
      );
    END IF;

    -- No matches — order will rest on the book, fall through (no matching loop needed)
    RETURN jsonb_build_object(
      'matches', '[]'::jsonb,
      'post_only_cancelled', false,
      'self_trade_hit', false,
      'remaining_qty', 0,
      'status', 'open'
    );
  END IF;

  v_remaining_qty := v_incoming.quantity - v_incoming.filled_quantity;
  v_inc_collateral_remaining := v_incoming.collateral_locked;
  v_inc_fee_remaining := v_incoming.fee_locked;
  v_inc_filled := v_incoming.filled_quantity;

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

    IF v_resting.user_id = v_incoming.user_id THEN
      v_self_trade_hit := true;
      EXIT;
    END IF;

    v_rest_remaining := v_resting.quantity - v_resting.filled_quantity;
    v_fill_qty := LEAST(v_remaining_qty, v_rest_remaining);
    v_trade_price := v_resting.price;

    v_buyer_collateral := calc_collateral(v_trade_price, 'bid', v_market.min_value, v_market.max_value, v_market.multiplier, v_fill_qty);
    v_seller_collateral := calc_collateral(v_trade_price, 'ask', v_market.min_value, v_market.max_value, v_market.multiplier, v_fill_qty);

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

    v_taker_fee := ROUND(v_inc_actual_collateral * v_market.taker_fee_rate, 6);
    v_maker_fee := ROUND(v_rest_actual_collateral * v_market.maker_fee_rate, 6);

    v_inc_collateral_for_fill := ROUND(v_inc_collateral_remaining * v_fill_qty::DECIMAL / v_remaining_qty, 6);
    v_inc_fee_for_fill := ROUND(v_inc_fee_remaining * v_fill_qty::DECIMAL / v_remaining_qty, 6);
    v_inc_pre_locked := v_inc_collateral_for_fill + v_inc_fee_for_fill;
    v_inc_refund := GREATEST(v_inc_pre_locked - v_inc_actual_collateral - v_taker_fee, 0);

    v_rest_collateral_for_fill := ROUND(v_resting.collateral_locked * v_fill_qty::DECIMAL / v_rest_remaining, 6);
    v_rest_fee_for_fill := ROUND(v_resting.fee_locked * v_fill_qty::DECIMAL / v_rest_remaining, 6);
    v_rest_pre_locked := v_rest_collateral_for_fill + v_rest_fee_for_fill;
    v_rest_refund := GREATEST(v_rest_pre_locked - v_rest_actual_collateral - v_maker_fee, 0);

    UPDATE balances SET
      in_orders = in_orders - v_inc_pre_locked,
      in_positions = in_positions + v_inc_actual_collateral,
      available = available + v_inc_refund,
      updated_at = now()
    WHERE user_id = v_incoming.user_id;

    UPDATE balances SET
      in_orders = in_orders - v_rest_pre_locked,
      in_positions = in_positions + v_rest_actual_collateral,
      available = available + v_rest_refund,
      updated_at = now()
    WHERE user_id = v_resting.user_id;

    IF v_taker_fee + v_maker_fee > 0 THEN
      UPDATE admin_balances SET
        fee_pool = fee_pool + v_taker_fee + v_maker_fee,
        updated_at = now()
      WHERE id = 'main';
    END IF;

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

    UPDATE orders SET
      filled_quantity = v_resting.filled_quantity + v_fill_qty,
      collateral_locked = v_resting.collateral_locked - v_rest_collateral_for_fill,
      fee_locked = v_resting.fee_locked - v_rest_fee_for_fill,
      status = CASE WHEN v_resting.filled_quantity + v_fill_qty >= v_resting.quantity THEN 'filled' ELSE 'partial' END,
      updated_at = now()
    WHERE id = v_resting.id;

    v_trade_id := gen_random_uuid();
    INSERT INTO trades (id, market_id, bid_order_id, ask_order_id, buyer_id, seller_id,
                        price, quantity, buyer_collateral, seller_collateral,
                        taker_side, taker_fee, maker_fee)
    VALUES (v_trade_id, p_market_id, v_bid_order_id, v_ask_order_id, v_buyer_id, v_seller_id,
            v_trade_price, v_fill_qty, v_buyer_collateral, v_seller_collateral,
            v_incoming.side, v_taker_fee, v_maker_fee);

    PERFORM upsert_position_atomic(
      v_buyer_id, p_market_id, 'long', v_fill_qty, v_trade_price, v_buyer_collateral,
      v_market.min_value, v_market.max_value, v_market.multiplier);
    PERFORM upsert_position_atomic(
      v_seller_id, p_market_id, 'short', v_fill_qty, v_trade_price, v_seller_collateral,
      v_market.min_value, v_market.max_value, v_market.multiplier);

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

  RETURN jsonb_build_object(
    'matches', v_matches,
    'self_trade_hit', v_self_trade_hit,
    'post_only_cancelled', false,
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
