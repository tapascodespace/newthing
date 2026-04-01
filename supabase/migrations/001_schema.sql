-- Metric Exchange — Full Schema
-- Run this in the Supabase SQL editor to create all tables.

-- ============================================
-- USERS
-- ============================================
CREATE TABLE users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  privy_id TEXT UNIQUE NOT NULL,
  wallet_address TEXT,
  display_name TEXT,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- ============================================
-- BALANCES
-- ============================================
CREATE TABLE balances (
  user_id UUID PRIMARY KEY REFERENCES users(id),
  available DECIMAL(20, 6) NOT NULL DEFAULT 0,
  in_orders DECIMAL(20, 6) NOT NULL DEFAULT 0,
  in_positions DECIMAL(20, 6) NOT NULL DEFAULT 0,
  realized_pnl DECIMAL(20, 6) NOT NULL DEFAULT 0,
  updated_at TIMESTAMPTZ DEFAULT now(),
  CONSTRAINT non_negative_available CHECK (available >= 0),
  CONSTRAINT non_negative_in_orders CHECK (in_orders >= 0),
  CONSTRAINT non_negative_in_positions CHECK (in_positions >= 0)
);

-- ============================================
-- CATEGORIES
-- ============================================
CREATE TABLE categories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  slug TEXT UNIQUE NOT NULL,
  icon_url TEXT,
  sort_order INT DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- ============================================
-- SUBCATEGORIES
-- ============================================
CREATE TABLE subcategories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  category_id UUID NOT NULL REFERENCES categories(id),
  name TEXT NOT NULL,
  slug TEXT NOT NULL,
  is_group BOOLEAN DEFAULT false,
  parent_group_id UUID REFERENCES subcategories(id),
  icon_url TEXT,
  sort_order INT DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(category_id, slug)
);

-- ============================================
-- MARKET GROUPS
-- ============================================
CREATE TABLE market_groups (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  subcategory_id UUID NOT NULL REFERENCES subcategories(id),
  name TEXT NOT NULL,
  slug TEXT NOT NULL,
  icon_url TEXT,
  description TEXT,
  sort_order INT DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(subcategory_id, slug)
);

-- ============================================
-- MARKETS
-- ============================================
CREATE TABLE markets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  subcategory_id UUID NOT NULL REFERENCES subcategories(id),
  market_group_id UUID REFERENCES market_groups(id),
  title TEXT NOT NULL,
  short_title TEXT,
  description TEXT,
  ticker TEXT,

  -- Bounded contract parameters
  min_value DECIMAL(20, 6) NOT NULL,
  max_value DECIMAL(20, 6) NOT NULL,
  multiplier DECIMAL(10, 6) NOT NULL,
  tick_size DECIMAL(20, 6) NOT NULL DEFAULT 0.1,
  value_unit TEXT DEFAULT 'B',
  value_prefix TEXT DEFAULT '$',

  -- Settlement
  settlement_date TIMESTAMPTZ,
  settlement_date_estimate TEXT,
  settlement_value DECIMAL(20, 6),
  settlement_source TEXT,
  status TEXT NOT NULL DEFAULT 'active',

  -- Metadata
  period_type TEXT NOT NULL DEFAULT 'annual',
  period_label TEXT,
  fiscal_year INT,
  fiscal_quarter INT,
  metric_type TEXT,
  sort_order INT DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- ============================================
-- ORDERS
-- ============================================
CREATE TABLE orders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id),
  market_id UUID NOT NULL REFERENCES markets(id),

  side TEXT NOT NULL CHECK (side IN ('bid', 'ask')),
  price DECIMAL(20, 6) NOT NULL,
  quantity INT NOT NULL CHECK (quantity > 0),
  filled_quantity INT NOT NULL DEFAULT 0,

  order_type TEXT NOT NULL DEFAULT 'limit' CHECK (order_type IN ('limit', 'market')),
  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'partial', 'filled', 'cancelled')),

  collateral_locked DECIMAL(20, 6) NOT NULL,

  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX idx_orders_market_status ON orders(market_id, status);
CREATE INDEX idx_orders_user ON orders(user_id, status);
CREATE INDEX idx_orders_matching ON orders(market_id, side, status, price, created_at);

-- ============================================
-- TRADES
-- ============================================
CREATE TABLE trades (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  market_id UUID NOT NULL REFERENCES markets(id),

  bid_order_id UUID NOT NULL REFERENCES orders(id),
  ask_order_id UUID NOT NULL REFERENCES orders(id),
  buyer_id UUID NOT NULL REFERENCES users(id),
  seller_id UUID NOT NULL REFERENCES users(id),

  price DECIMAL(20, 6) NOT NULL,
  quantity INT NOT NULL,

  buyer_collateral DECIMAL(20, 6) NOT NULL,
  seller_collateral DECIMAL(20, 6) NOT NULL,

  taker_side TEXT NOT NULL CHECK (taker_side IN ('bid', 'ask')),
  taker_fee DECIMAL(20, 6) NOT NULL DEFAULT 0,

  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX idx_trades_market ON trades(market_id, created_at DESC);
CREATE INDEX idx_trades_buyer ON trades(buyer_id);
CREATE INDEX idx_trades_seller ON trades(seller_id);

-- ============================================
-- POSITIONS
-- ============================================
CREATE TABLE positions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id),
  market_id UUID NOT NULL REFERENCES markets(id),

  side TEXT NOT NULL CHECK (side IN ('long', 'short')),
  quantity INT NOT NULL CHECK (quantity > 0),
  avg_entry_price DECIMAL(20, 6) NOT NULL,
  collateral_locked DECIMAL(20, 6) NOT NULL,

  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'closed', 'settled')),

  realized_pnl DECIMAL(20, 6) NOT NULL DEFAULT 0,

  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now(),

  UNIQUE(user_id, market_id, side, status)
);

CREATE INDEX idx_positions_user ON positions(user_id, status);
CREATE INDEX idx_positions_market ON positions(market_id, status);

-- ============================================
-- DEPOSITS
-- ============================================
CREATE TABLE deposits (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id),
  amount DECIMAL(20, 6) NOT NULL,
  tx_hash TEXT UNIQUE,
  wallet_address TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'confirmed', 'failed')),
  created_at TIMESTAMPTZ DEFAULT now()
);

-- ============================================
-- WITHDRAWALS
-- ============================================
CREATE TABLE withdrawals (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id),
  amount DECIMAL(20, 6) NOT NULL,
  destination_address TEXT NOT NULL,
  tx_hash TEXT,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'submitted', 'confirmed', 'failed')),
  created_at TIMESTAMPTZ DEFAULT now()
);

-- ============================================
-- ADMIN BALANCES
-- ============================================
CREATE TABLE admin_balances (
  id TEXT PRIMARY KEY DEFAULT 'main',
  fee_pool DECIMAL(20, 6) NOT NULL DEFAULT 0,
  total_user_deposits DECIMAL(20, 6) NOT NULL DEFAULT 0,
  total_user_withdrawals DECIMAL(20, 6) NOT NULL DEFAULT 0,
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- Insert singleton admin balance row
INSERT INTO admin_balances (id) VALUES ('main');

-- ============================================
-- RLS POLICIES
-- ============================================

-- Enable RLS on all user-facing tables
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE balances ENABLE ROW LEVEL SECURITY;
ALTER TABLE orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE positions ENABLE ROW LEVEL SECURITY;
ALTER TABLE deposits ENABLE ROW LEVEL SECURITY;
ALTER TABLE withdrawals ENABLE ROW LEVEL SECURITY;

-- Public read access for market data
ALTER TABLE categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE subcategories ENABLE ROW LEVEL SECURITY;
ALTER TABLE market_groups ENABLE ROW LEVEL SECURITY;
ALTER TABLE markets ENABLE ROW LEVEL SECURITY;
ALTER TABLE trades ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Public read categories" ON categories FOR SELECT USING (true);
CREATE POLICY "Public read subcategories" ON subcategories FOR SELECT USING (true);
CREATE POLICY "Public read market_groups" ON market_groups FOR SELECT USING (true);
CREATE POLICY "Public read markets" ON markets FOR SELECT USING (true);
CREATE POLICY "Public read trades" ON trades FOR SELECT USING (true);

-- Note: User-specific RLS policies (users, balances, orders, positions, deposits, withdrawals)
-- are handled by the service role key on the backend. The anon key has no direct access to
-- these tables. All mutations go through API routes that use the service role key.
