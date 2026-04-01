-- Atomic balance manipulation functions
-- These ensure balance updates are safe from race conditions.

-- Lock collateral: move from available to in_orders
CREATE OR REPLACE FUNCTION lock_collateral(p_user_id UUID, p_amount DECIMAL)
RETURNS void AS $$
BEGIN
  UPDATE balances
  SET available = available - p_amount,
      in_orders = in_orders + p_amount,
      updated_at = now()
  WHERE user_id = p_user_id
    AND available >= p_amount;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Insufficient available balance';
  END IF;
END;
$$ LANGUAGE plpgsql;

-- Unlock collateral: move from in_orders back to available
CREATE OR REPLACE FUNCTION unlock_collateral(p_user_id UUID, p_amount DECIMAL)
RETURNS void AS $$
BEGIN
  UPDATE balances
  SET available = available + p_amount,
      in_orders = in_orders - p_amount,
      updated_at = now()
  WHERE user_id = p_user_id;
END;
$$ LANGUAGE plpgsql;

-- Move collateral from in_orders to in_positions (when order matches)
CREATE OR REPLACE FUNCTION order_to_position_collateral(p_user_id UUID, p_amount DECIMAL)
RETURNS void AS $$
BEGIN
  UPDATE balances
  SET in_orders = in_orders - p_amount,
      in_positions = in_positions + p_amount,
      updated_at = now()
  WHERE user_id = p_user_id;
END;
$$ LANGUAGE plpgsql;

-- Credit user from position netting (closing a position)
CREATE OR REPLACE FUNCTION credit_from_netting(
  p_user_id UUID,
  p_credit DECIMAL,
  p_position_release DECIMAL,
  p_pnl DECIMAL
)
RETURNS void AS $$
BEGIN
  UPDATE balances
  SET available = available + p_credit,
      in_positions = in_positions - p_position_release,
      realized_pnl = realized_pnl + p_pnl,
      updated_at = now()
  WHERE user_id = p_user_id;
END;
$$ LANGUAGE plpgsql;

-- Deduct taker fee from available balance
CREATE OR REPLACE FUNCTION deduct_fee(p_user_id UUID, p_fee DECIMAL)
RETURNS void AS $$
BEGIN
  UPDATE balances
  SET available = available - p_fee,
      updated_at = now()
  WHERE user_id = p_user_id;
END;
$$ LANGUAGE plpgsql;

-- Increment fee pool in admin_balances
CREATE OR REPLACE FUNCTION increment_fee_pool(p_amount DECIMAL)
RETURNS void AS $$
BEGIN
  UPDATE admin_balances
  SET fee_pool = fee_pool + p_amount,
      updated_at = now()
  WHERE id = 'main';
END;
$$ LANGUAGE plpgsql;

-- Credit deposit to user balance
CREATE OR REPLACE FUNCTION credit_deposit(p_user_id UUID, p_amount DECIMAL)
RETURNS void AS $$
BEGIN
  UPDATE balances
  SET available = available + p_amount,
      updated_at = now()
  WHERE user_id = p_user_id;

  UPDATE admin_balances
  SET total_user_deposits = total_user_deposits + p_amount,
      updated_at = now()
  WHERE id = 'main';
END;
$$ LANGUAGE plpgsql;

-- Deduct withdrawal from user balance
CREATE OR REPLACE FUNCTION deduct_withdrawal(p_user_id UUID, p_amount DECIMAL)
RETURNS void AS $$
BEGIN
  UPDATE balances
  SET available = available - p_amount,
      updated_at = now()
  WHERE user_id = p_user_id
    AND available >= p_amount;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Insufficient available balance for withdrawal';
  END IF;
END;
$$ LANGUAGE plpgsql;

-- Credit withdrawal confirmation to admin tracking
CREATE OR REPLACE FUNCTION confirm_withdrawal(p_amount DECIMAL)
RETURNS void AS $$
BEGIN
  UPDATE admin_balances
  SET total_user_withdrawals = total_user_withdrawals + p_amount,
      updated_at = now()
  WHERE id = 'main';
END;
$$ LANGUAGE plpgsql;

-- Settlement: pay out a position and release collateral
CREATE OR REPLACE FUNCTION settle_position(
  p_user_id UUID,
  p_payout DECIMAL,
  p_collateral_release DECIMAL,
  p_pnl DECIMAL
)
RETURNS void AS $$
BEGIN
  UPDATE balances
  SET available = available + p_payout,
      in_positions = in_positions - p_collateral_release,
      realized_pnl = realized_pnl + p_pnl,
      updated_at = now()
  WHERE user_id = p_user_id;
END;
$$ LANGUAGE plpgsql;
