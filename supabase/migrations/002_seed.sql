-- ============================================
-- Metric Exchange — Seed Data
-- Copy this entire file and paste into the Supabase SQL Editor.
-- Safe to re-run: deletes existing seed data first.
-- Calibrated March 2026 using analyst consensus estimates.
-- ============================================

BEGIN;

-- Clear existing seed data (reverse dependency order)
DELETE FROM markets;
DELETE FROM market_groups;
DELETE FROM subcategories;
DELETE FROM categories;

-- ============================================
-- CATEGORIES
-- ============================================
INSERT INTO categories (id, name, slug, sort_order) VALUES
  ('c0000001-0000-0000-0000-000000000001', 'Companies', 'companies', 1),
  ('c0000002-0000-0000-0000-000000000002', 'Sports',    'sports',    2);

-- ============================================
-- SUBCATEGORIES — Companies (Individual)
-- ============================================
INSERT INTO subcategories (id, category_id, name, slug, is_group, sort_order) VALUES
  ('a0000001-0000-0000-0000-000000000001', 'c0000001-0000-0000-0000-000000000001', 'Nvidia',    'nvidia',    false, 1),
  ('a0000002-0000-0000-0000-000000000002', 'c0000001-0000-0000-0000-000000000001', 'Apple',     'apple',     false, 2),
  ('a0000003-0000-0000-0000-000000000003', 'c0000001-0000-0000-0000-000000000001', 'Tesla',     'tesla',     false, 3),
  ('a0000004-0000-0000-0000-000000000004', 'c0000001-0000-0000-0000-000000000001', 'Amazon',    'amazon',    false, 4),
  ('a0000005-0000-0000-0000-000000000005', 'c0000001-0000-0000-0000-000000000001', 'Microsoft', 'microsoft', false, 5),
  ('a0000006-0000-0000-0000-000000000006', 'c0000001-0000-0000-0000-000000000001', 'Alphabet',  'alphabet',  false, 6),
  ('a0000007-0000-0000-0000-000000000007', 'c0000001-0000-0000-0000-000000000001', 'Meta',      'meta',      false, 7);

-- Private Credit group
INSERT INTO subcategories (id, category_id, name, slug, is_group, sort_order) VALUES
  ('a0000010-0000-0000-0000-000000000010', 'c0000001-0000-0000-0000-000000000001', 'Private Credit', 'private-credit', true, 10);

-- Private Credit members
INSERT INTO subcategories (id, category_id, name, slug, is_group, parent_group_id, sort_order) VALUES
  ('a0000011-0000-0000-0000-000000000011', 'c0000001-0000-0000-0000-000000000001', 'Ares',       'ares',      false, 'a0000010-0000-0000-0000-000000000010', 11),
  ('a0000012-0000-0000-0000-000000000012', 'c0000001-0000-0000-0000-000000000001', 'Blackstone', 'blackstone',false, 'a0000010-0000-0000-0000-000000000010', 12),
  ('a0000013-0000-0000-0000-000000000013', 'c0000001-0000-0000-0000-000000000001', 'Apollo',     'apollo',    false, 'a0000010-0000-0000-0000-000000000010', 13),
  ('a0000014-0000-0000-0000-000000000014', 'c0000001-0000-0000-0000-000000000001', 'KKR',        'kkr',       false, 'a0000010-0000-0000-0000-000000000010', 14),
  ('a0000015-0000-0000-0000-000000000015', 'c0000001-0000-0000-0000-000000000001', 'Blue Owl',   'blue-owl',  false, 'a0000010-0000-0000-0000-000000000010', 15),
  ('a0000016-0000-0000-0000-000000000016', 'c0000001-0000-0000-0000-000000000001', 'Carlyle',    'carlyle',   false, 'a0000010-0000-0000-0000-000000000010', 16);

-- ============================================
-- SUBCATEGORIES — Sports
-- ============================================
INSERT INTO subcategories (id, category_id, name, slug, is_group, sort_order) VALUES
  ('a0000020-0000-0000-0000-000000000020', 'c0000002-0000-0000-0000-000000000002', 'March Madness', 'march-madness', false, 1),
  ('a0000021-0000-0000-0000-000000000021', 'c0000002-0000-0000-0000-000000000002', 'Soccer',        'soccer',        false, 2),
  ('a0000022-0000-0000-0000-000000000022', 'c0000002-0000-0000-0000-000000000002', 'Cricket',       'cricket',       false, 3);

-- ============================================
-- MARKET GROUPS — Magnificent 7
-- ============================================
INSERT INTO market_groups (id, subcategory_id, name, slug, sort_order) VALUES
  ('b0000001-0000-0000-0000-000000000001', 'a0000001-0000-0000-0000-000000000001', 'Nvidia (NVDA) Revenue',    'nvda-revenue',  1),
  ('b0000002-0000-0000-0000-000000000002', 'a0000002-0000-0000-0000-000000000002', 'Apple (AAPL) Revenue',     'aapl-revenue',  1),
  ('b0000003-0000-0000-0000-000000000003', 'a0000003-0000-0000-0000-000000000003', 'Tesla (TSLA) Revenue',     'tsla-revenue',  1),
  ('b0000004-0000-0000-0000-000000000004', 'a0000004-0000-0000-0000-000000000004', 'Amazon (AMZN) Revenue',    'amzn-revenue',  1),
  ('b0000005-0000-0000-0000-000000000005', 'a0000005-0000-0000-0000-000000000005', 'Microsoft (MSFT) Revenue', 'msft-revenue',  1),
  ('b0000006-0000-0000-0000-000000000006', 'a0000006-0000-0000-0000-000000000006', 'Alphabet (GOOGL) Revenue', 'googl-revenue', 1),
  ('b0000007-0000-0000-0000-000000000007', 'a0000007-0000-0000-0000-000000000007', 'Meta (META) Revenue',      'meta-revenue',  1);

-- ============================================
-- MARKET GROUPS — Private Credit
-- ============================================
INSERT INTO market_groups (id, subcategory_id, name, slug, sort_order) VALUES
  ('b0000011-0000-0000-0000-000000000011', 'a0000012-0000-0000-0000-000000000012', 'Blackstone (BX) Revenue',  'bx-revenue',   1),
  ('b0000012-0000-0000-0000-000000000012', 'a0000013-0000-0000-0000-000000000013', 'Apollo (APO) Revenue',     'apo-revenue',  1),
  ('b0000013-0000-0000-0000-000000000013', 'a0000011-0000-0000-0000-000000000011', 'Ares (ARES) Revenue',      'ares-revenue', 1),
  ('b0000014-0000-0000-0000-000000000014', 'a0000014-0000-0000-0000-000000000014', 'KKR (KKR) Revenue',        'kkr-revenue',  1),
  ('b0000015-0000-0000-0000-000000000015', 'a0000015-0000-0000-0000-000000000015', 'Blue Owl (OWL) Revenue',   'owl-revenue',  1),
  ('b0000016-0000-0000-0000-000000000016', 'a0000016-0000-0000-0000-000000000016', 'Carlyle (CG) Revenue',     'cg-revenue',   1);

-- ============================================
-- MARKET GROUPS — Sports
-- ============================================
INSERT INTO market_groups (id, subcategory_id, name, slug, sort_order) VALUES
  ('b0000010-0000-0000-0000-000000000010', 'a0000021-0000-0000-0000-000000000021', 'Bayern Munich vs Real Madrid', 'bayern-real-madrid', 1);

-- ============================================
-- MARKETS — Nvidia Revenue (FY 2027–2030)
-- FY ends January. FY2026 ($216B actual) already settled.
-- Consensus: FY27 ~$280B, FY28 ~$340B, FY29 ~$400B, FY30 ~$460B
-- High-growth AI leader → wider bands, expanding with horizon
-- ============================================
INSERT INTO markets (subcategory_id, market_group_id, title, short_title, ticker, min_value, max_value, multiplier, tick_size, value_unit, value_prefix, period_type, period_label, fiscal_year, metric_type, settlement_date_estimate, sort_order) VALUES
  ('a0000001-0000-0000-0000-000000000001', 'b0000001-0000-0000-0000-000000000001', 'NVIDIA FY 2027 Revenue', 'FY 2027', 'NVDA-REV-2027', 140, 420,  0.01, 0.1, 'B', '$', 'annual', 'FY 2027', 2027, 'revenue', 'Late Feb 2027', 1),
  ('a0000001-0000-0000-0000-000000000001', 'b0000001-0000-0000-0000-000000000001', 'NVIDIA FY 2028 Revenue', 'FY 2028', 'NVDA-REV-2028', 150, 530,  0.01, 0.1, 'B', '$', 'annual', 'FY 2028', 2028, 'revenue', 'Late Feb 2028', 2),
  ('a0000001-0000-0000-0000-000000000001', 'b0000001-0000-0000-0000-000000000001', 'NVIDIA FY 2029 Revenue', 'FY 2029', 'NVDA-REV-2029', 150, 650,  0.01, 0.1, 'B', '$', 'annual', 'FY 2029', 2029, 'revenue', 'Late Feb 2029', 3),
  ('a0000001-0000-0000-0000-000000000001', 'b0000001-0000-0000-0000-000000000001', 'NVIDIA FY 2030 Revenue', 'FY 2030', 'NVDA-REV-2030', 150, 770,  0.01, 0.1, 'B', '$', 'annual', 'FY 2030', 2030, 'revenue', 'Late Feb 2030', 4);

-- ============================================
-- MARKETS — Apple Revenue (FY 2026–2028)
-- FY ends September. FY2025 ~$395B actual.
-- Consensus: FY26 ~$425B, FY27 ~$460B, FY28 ~$500B
-- Stable mature grower → standard bands ±20-30%
-- ============================================
INSERT INTO markets (subcategory_id, market_group_id, title, short_title, ticker, min_value, max_value, multiplier, tick_size, value_unit, value_prefix, period_type, period_label, fiscal_year, metric_type, settlement_date_estimate, sort_order) VALUES
  ('a0000002-0000-0000-0000-000000000002', 'b0000002-0000-0000-0000-000000000002', 'Apple FY 2026 Revenue', 'FY 2026', 'AAPL-REV-2026', 340, 510,  0.01, 0.1, 'B', '$', 'annual', 'FY 2026', 2026, 'revenue', 'Late Oct 2026', 1),
  ('a0000002-0000-0000-0000-000000000002', 'b0000002-0000-0000-0000-000000000002', 'Apple FY 2027 Revenue', 'FY 2027', 'AAPL-REV-2027', 340, 580,  0.01, 0.1, 'B', '$', 'annual', 'FY 2027', 2027, 'revenue', 'Late Oct 2027', 2),
  ('a0000002-0000-0000-0000-000000000002', 'b0000002-0000-0000-0000-000000000002', 'Apple FY 2028 Revenue', 'FY 2028', 'AAPL-REV-2028', 340, 660,  0.01, 0.1, 'B', '$', 'annual', 'FY 2028', 2028, 'revenue', 'Late Oct 2028', 3);

-- ============================================
-- MARKETS — Tesla Revenue (2026–2028)
-- Calendar year. 2025 actual $94.8B (first annual decline).
-- Consensus: 2026 ~$110B, 2027 ~$135B, 2028 ~$165B
-- Very volatile → wide bands ±50-67%
-- ============================================
INSERT INTO markets (subcategory_id, market_group_id, title, short_title, ticker, min_value, max_value, multiplier, tick_size, value_unit, value_prefix, period_type, period_label, fiscal_year, metric_type, settlement_date_estimate, sort_order) VALUES
  ('a0000003-0000-0000-0000-000000000003', 'b0000003-0000-0000-0000-000000000003', 'Tesla 2026 Revenue', '2026', 'TSLA-REV-2026', 55, 165,  0.01, 0.1, 'B', '$', 'annual', '2026', 2026, 'revenue', 'Late Jan 2027', 1),
  ('a0000003-0000-0000-0000-000000000003', 'b0000003-0000-0000-0000-000000000003', 'Tesla 2027 Revenue', '2027', 'TSLA-REV-2027', 55, 215,  0.01, 0.1, 'B', '$', 'annual', '2027', 2027, 'revenue', 'Late Jan 2028', 2),
  ('a0000003-0000-0000-0000-000000000003', 'b0000003-0000-0000-0000-000000000003', 'Tesla 2028 Revenue', '2028', 'TSLA-REV-2028', 55, 275,  0.01, 0.1, 'B', '$', 'annual', '2028', 2028, 'revenue', 'Late Jan 2029', 3);

-- ============================================
-- MARKETS — Amazon Revenue (2026–2028)
-- Calendar year. 2025 actual ~$715B.
-- Consensus: 2026 ~$810B, 2027 ~$920B, 2028 ~$1050B
-- Stable grower with AWS acceleration
-- ============================================
INSERT INTO markets (subcategory_id, market_group_id, title, short_title, ticker, min_value, max_value, multiplier, tick_size, value_unit, value_prefix, period_type, period_label, fiscal_year, metric_type, settlement_date_estimate, sort_order) VALUES
  ('a0000004-0000-0000-0000-000000000004', 'b0000004-0000-0000-0000-000000000004', 'Amazon 2026 Revenue', '2026', 'AMZN-REV-2026', 650, 970,   0.01, 0.1, 'B', '$', 'annual', '2026', 2026, 'revenue', 'Late Jan 2027', 1),
  ('a0000004-0000-0000-0000-000000000004', 'b0000004-0000-0000-0000-000000000004', 'Amazon 2027 Revenue', '2027', 'AMZN-REV-2027', 690, 1150,  0.01, 0.1, 'B', '$', 'annual', '2027', 2027, 'revenue', 'Late Jan 2028', 2),
  ('a0000004-0000-0000-0000-000000000004', 'b0000004-0000-0000-0000-000000000004', 'Amazon 2028 Revenue', '2028', 'AMZN-REV-2028', 700, 1400,  0.01, 0.1, 'B', '$', 'annual', '2028', 2028, 'revenue', 'Late Jan 2029', 3);

-- ============================================
-- MARKETS — Microsoft Revenue (FY 2026–2028)
-- FY ends June. FY2025 ~$280B actual.
-- Consensus: FY26 ~$320B, FY27 ~$365B, FY28 ~$415B
-- Stable compounder with Azure/AI tailwinds
-- ============================================
INSERT INTO markets (subcategory_id, market_group_id, title, short_title, ticker, min_value, max_value, multiplier, tick_size, value_unit, value_prefix, period_type, period_label, fiscal_year, metric_type, settlement_date_estimate, sort_order) VALUES
  ('a0000005-0000-0000-0000-000000000005', 'b0000005-0000-0000-0000-000000000005', 'Microsoft FY 2026 Revenue', 'FY 2026', 'MSFT-REV-2026', 255, 385,  0.01, 0.1, 'B', '$', 'annual', 'FY 2026', 2026, 'revenue', 'Late Jul 2026', 1),
  ('a0000005-0000-0000-0000-000000000005', 'b0000005-0000-0000-0000-000000000005', 'Microsoft FY 2027 Revenue', 'FY 2027', 'MSFT-REV-2027', 275, 455,  0.01, 0.1, 'B', '$', 'annual', 'FY 2027', 2027, 'revenue', 'Late Jul 2027', 2),
  ('a0000005-0000-0000-0000-000000000005', 'b0000005-0000-0000-0000-000000000005', 'Microsoft FY 2028 Revenue', 'FY 2028', 'MSFT-REV-2028', 290, 540,  0.01, 0.1, 'B', '$', 'annual', 'FY 2028', 2028, 'revenue', 'Late Jul 2028', 3);

-- ============================================
-- MARKETS — Alphabet Revenue (2026–2028)
-- Calendar year. 2025 actual $403B.
-- Consensus: 2026 ~$455B, 2027 ~$515B, 2028 ~$580B
-- Stable search/cloud grower
-- ============================================
INSERT INTO markets (subcategory_id, market_group_id, title, short_title, ticker, min_value, max_value, multiplier, tick_size, value_unit, value_prefix, period_type, period_label, fiscal_year, metric_type, settlement_date_estimate, sort_order) VALUES
  ('a0000006-0000-0000-0000-000000000006', 'b0000006-0000-0000-0000-000000000006', 'Alphabet 2026 Revenue', '2026', 'GOOGL-REV-2026', 365, 550,  0.01, 0.1, 'B', '$', 'annual', '2026', 2026, 'revenue', 'Late Jan 2027', 1),
  ('a0000006-0000-0000-0000-000000000006', 'b0000006-0000-0000-0000-000000000006', 'Alphabet 2027 Revenue', '2027', 'GOOGL-REV-2027', 385, 650,  0.01, 0.1, 'B', '$', 'annual', '2027', 2027, 'revenue', 'Late Jan 2028', 2),
  ('a0000006-0000-0000-0000-000000000006', 'b0000006-0000-0000-0000-000000000006', 'Alphabet 2028 Revenue', '2028', 'GOOGL-REV-2028', 400, 760,  0.01, 0.1, 'B', '$', 'annual', '2028', 2028, 'revenue', 'Late Jan 2029', 3);

-- ============================================
-- MARKETS — Meta Revenue (2026–2028)
-- Calendar year. 2025 actual $201B.
-- Consensus: 2026 ~$235B, 2027 ~$270B, 2028 ~$310B
-- High-growth ad platform with AI/metaverse optionality
-- ============================================
INSERT INTO markets (subcategory_id, market_group_id, title, short_title, ticker, min_value, max_value, multiplier, tick_size, value_unit, value_prefix, period_type, period_label, fiscal_year, metric_type, settlement_date_estimate, sort_order) VALUES
  ('a0000007-0000-0000-0000-000000000007', 'b0000007-0000-0000-0000-000000000007', 'Meta 2026 Revenue', '2026', 'META-REV-2026', 165, 305,  0.01, 0.1, 'B', '$', 'annual', '2026', 2026, 'revenue', 'Late Jan 2027', 1),
  ('a0000007-0000-0000-0000-000000000007', 'b0000007-0000-0000-0000-000000000007', 'Meta 2027 Revenue', '2027', 'META-REV-2027', 175, 365,  0.01, 0.1, 'B', '$', 'annual', '2027', 2027, 'revenue', 'Late Jan 2028', 2),
  ('a0000007-0000-0000-0000-000000000007', 'b0000007-0000-0000-0000-000000000007', 'Meta 2028 Revenue', '2028', 'META-REV-2028', 185, 435,  0.01, 0.1, 'B', '$', 'annual', '2028', 2028, 'revenue', 'Late Jan 2029', 3);

-- ============================================
-- MARKETS — Blackstone Revenue (2026–2027)
-- Calendar year. 2025 actual $14.5B.
-- Consensus: 2026 ~$16B, 2027 ~$19B
-- Alt manager — lumpy perf fees → wider bands, 0.1 multiplier
-- ============================================
INSERT INTO markets (subcategory_id, market_group_id, title, short_title, ticker, min_value, max_value, multiplier, tick_size, value_unit, value_prefix, period_type, period_label, fiscal_year, metric_type, settlement_date_estimate, sort_order) VALUES
  ('a0000012-0000-0000-0000-000000000012', 'b0000011-0000-0000-0000-000000000011', 'Blackstone 2026 Revenue', '2026', 'BX-REV-2026', 9,  23, 0.1, 0.1, 'B', '$', 'annual', '2026', 2026, 'revenue', 'Late Jan 2027', 1),
  ('a0000012-0000-0000-0000-000000000012', 'b0000011-0000-0000-0000-000000000011', 'Blackstone 2027 Revenue', '2027', 'BX-REV-2027', 10, 28, 0.1, 0.1, 'B', '$', 'annual', '2027', 2027, 'revenue', 'Late Jan 2028', 2);

-- ============================================
-- MARKETS — Apollo Revenue (2026–2027)
-- Calendar year. 2025 actual $31.8B (includes Athene).
-- Consensus: 2026 ~$36B, 2027 ~$42B
-- ============================================
INSERT INTO markets (subcategory_id, market_group_id, title, short_title, ticker, min_value, max_value, multiplier, tick_size, value_unit, value_prefix, period_type, period_label, fiscal_year, metric_type, settlement_date_estimate, sort_order) VALUES
  ('a0000013-0000-0000-0000-000000000013', 'b0000012-0000-0000-0000-000000000012', 'Apollo 2026 Revenue', '2026', 'APO-REV-2026', 22, 50, 0.1, 0.1, 'B', '$', 'annual', '2026', 2026, 'revenue', 'Late Jan 2027', 1),
  ('a0000013-0000-0000-0000-000000000013', 'b0000012-0000-0000-0000-000000000012', 'Apollo 2027 Revenue', '2027', 'APO-REV-2027', 24, 60, 0.1, 0.1, 'B', '$', 'annual', '2027', 2027, 'revenue', 'Late Jan 2028', 2);

-- ============================================
-- MARKETS — Ares Revenue (2026–2027)
-- Calendar year. 2025 actual $5.6B.
-- Consensus: 2026 ~$7B, 2027 ~$8B
-- ============================================
INSERT INTO markets (subcategory_id, market_group_id, title, short_title, ticker, min_value, max_value, multiplier, tick_size, value_unit, value_prefix, period_type, period_label, fiscal_year, metric_type, settlement_date_estimate, sort_order) VALUES
  ('a0000011-0000-0000-0000-000000000011', 'b0000013-0000-0000-0000-000000000013', 'Ares 2026 Revenue', '2026', 'ARES-REV-2026', 3,  11, 0.1, 0.1, 'B', '$', 'annual', '2026', 2026, 'revenue', 'Late Jan 2027', 1),
  ('a0000011-0000-0000-0000-000000000011', 'b0000013-0000-0000-0000-000000000013', 'Ares 2027 Revenue', '2027', 'ARES-REV-2027', 4,  12, 0.1, 0.1, 'B', '$', 'annual', '2027', 2027, 'revenue', 'Late Jan 2028', 2);

-- ============================================
-- MARKETS — KKR Revenue (2026–2027)
-- Calendar year. 2025 actual ~$20B.
-- Consensus: 2026 ~$24B, 2027 ~$28B
-- ============================================
INSERT INTO markets (subcategory_id, market_group_id, title, short_title, ticker, min_value, max_value, multiplier, tick_size, value_unit, value_prefix, period_type, period_label, fiscal_year, metric_type, settlement_date_estimate, sort_order) VALUES
  ('a0000014-0000-0000-0000-000000000014', 'b0000014-0000-0000-0000-000000000014', 'KKR 2026 Revenue', '2026', 'KKR-REV-2026', 14, 34, 0.1, 0.1, 'B', '$', 'annual', '2026', 2026, 'revenue', 'Late Jan 2027', 1),
  ('a0000014-0000-0000-0000-000000000014', 'b0000014-0000-0000-0000-000000000014', 'KKR 2027 Revenue', '2027', 'KKR-REV-2027', 15, 42, 0.1, 0.1, 'B', '$', 'annual', '2027', 2027, 'revenue', 'Late Jan 2028', 2);

-- ============================================
-- MARKETS — Blue Owl Revenue (2026–2027)
-- Calendar year. 2025 actual $2.87B.
-- Consensus: 2026 ~$3.5B, 2027 ~$4.2B
-- ============================================
INSERT INTO markets (subcategory_id, market_group_id, title, short_title, ticker, min_value, max_value, multiplier, tick_size, value_unit, value_prefix, period_type, period_label, fiscal_year, metric_type, settlement_date_estimate, sort_order) VALUES
  ('a0000015-0000-0000-0000-000000000015', 'b0000015-0000-0000-0000-000000000015', 'Blue Owl 2026 Revenue', '2026', 'OWL-REV-2026', 1.5, 6, 0.1, 0.05, 'B', '$', 'annual', '2026', 2026, 'revenue', 'Late Jan 2027', 1),
  ('a0000015-0000-0000-0000-000000000015', 'b0000015-0000-0000-0000-000000000015', 'Blue Owl 2027 Revenue', '2027', 'OWL-REV-2027', 1.5, 7, 0.1, 0.05, 'B', '$', 'annual', '2027', 2027, 'revenue', 'Late Jan 2028', 2);

-- ============================================
-- MARKETS — Carlyle Revenue (2026–2027)
-- Calendar year. 2025 actual ~$5.7B.
-- Consensus: 2026 ~$7B, 2027 ~$8B
-- ============================================
INSERT INTO markets (subcategory_id, market_group_id, title, short_title, ticker, min_value, max_value, multiplier, tick_size, value_unit, value_prefix, period_type, period_label, fiscal_year, metric_type, settlement_date_estimate, sort_order) VALUES
  ('a0000016-0000-0000-0000-000000000016', 'b0000016-0000-0000-0000-000000000016', 'Carlyle 2026 Revenue', '2026', 'CG-REV-2026', 3,  11, 0.1, 0.1, 'B', '$', 'annual', '2026', 2026, 'revenue', 'Late Jan 2027', 1),
  ('a0000016-0000-0000-0000-000000000016', 'b0000016-0000-0000-0000-000000000016', 'Carlyle 2027 Revenue', '2027', 'CG-REV-2027', 4,  12, 0.1, 0.1, 'B', '$', 'annual', '2027', 2027, 'revenue', 'Late Jan 2028', 2);

-- ============================================
-- MARKETS — Bayern vs Real Madrid (Goal Difference)
-- ============================================
INSERT INTO markets (subcategory_id, market_group_id, title, short_title, ticker, min_value, max_value, multiplier, tick_size, value_unit, value_prefix, period_type, period_label, metric_type, settlement_date_estimate, sort_order) VALUES
  ('a0000021-0000-0000-0000-000000000021', 'b0000010-0000-0000-0000-000000000010', 'Bayern vs Real Madrid — Goal Difference', 'Goal Difference', 'BAY-RMA-GD', -5, 5, 1, 0.5, '', '', 'one-time', 'Apr 2026', 'goal_difference', 'Apr 2026', 1);

COMMIT;
