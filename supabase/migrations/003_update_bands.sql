-- ============================================
-- Metric Exchange — Band Recalibration (March 2026)
-- Copy-paste this entire file into the Supabase SQL Editor.
-- Only updates min_value and max_value on existing markets.
-- Does NOT touch categories, subcategories, market_groups, or any other columns.
-- ============================================

BEGIN;

-- ========== SEMICONDUCTORS & AI HARDWARE ==========

-- NVIDIA (NVDA) — FY ends Jan. FY2026 actual $216B (settled). FY2027 consensus ~$280B.
-- High growth AI leader → ±50% near, ±60% far
UPDATE markets SET min_value = 150, max_value = 280 WHERE ticker = 'NVDA-REV-2026';
UPDATE markets SET min_value = 140, max_value = 420 WHERE ticker = 'NVDA-REV-2027';
UPDATE markets SET min_value = 135, max_value = 545 WHERE ticker = 'NVDA-REV-2028';

-- AMD — 2025 ~$26B. AI GPU + data center tailwinds. High growth.
UPDATE markets SET min_value = 19, max_value = 45 WHERE ticker = 'AMD-REV-2026';
UPDATE markets SET min_value = 20, max_value = 58 WHERE ticker = 'AMD-REV-2027';
UPDATE markets SET min_value = 18, max_value = 74 WHERE ticker = 'AMD-REV-2028';

-- TSMC (TSM) — 2025 ~$90B. 25-30% growth expected. Growth tier.
UPDATE markets SET min_value = 80, max_value = 144 WHERE ticker = 'TSM-REV-2026';
UPDATE markets SET min_value = 84, max_value = 180 WHERE ticker = 'TSM-REV-2027';
UPDATE markets SET min_value = 82, max_value = 218 WHERE ticker = 'TSM-REV-2028';

-- Broadcom (AVGO) — FY ends Oct. FY2025 ~$51B. AI networking growth.
UPDATE markets SET min_value = 46, max_value = 84 WHERE ticker = 'AVGO-REV-2026';
UPDATE markets SET min_value = 52, max_value = 108 WHERE ticker = 'AVGO-REV-2027';
UPDATE markets SET min_value = 52, max_value = 138 WHERE ticker = 'AVGO-REV-2028';

-- Micron (MU) — FY ends Aug. HBM/AI memory boom. High growth.
UPDATE markets SET min_value = 23, max_value = 53 WHERE ticker = 'MU-REV-2026';
UPDATE markets SET min_value = 22, max_value = 66 WHERE ticker = 'MU-REV-2027';
UPDATE markets SET min_value = 20, max_value = 80 WHERE ticker = 'MU-REV-2028';

-- ASML — 2025 ~$30B. EUV ramp cycle.
UPDATE markets SET min_value = 24, max_value = 44 WHERE ticker = 'ASML-REV-2026';
UPDATE markets SET min_value = 26, max_value = 54 WHERE ticker = 'ASML-REV-2027';
UPDATE markets SET min_value = 25, max_value = 67 WHERE ticker = 'ASML-REV-2028';

-- Super Micro (SMCI) — FY ends Jun. Company targets $36B FY2026. Very volatile.
UPDATE markets SET min_value = 14, max_value = 36 WHERE ticker = 'SMCI-REV-2026';
UPDATE markets SET min_value = 14, max_value = 50 WHERE ticker = 'SMCI-REV-2027';
UPDATE markets SET min_value = 13, max_value = 63 WHERE ticker = 'SMCI-REV-2028';

-- Intel (INTC) — 2025 ~$54B. Turnaround uncertain. Volatile.
UPDATE markets SET min_value = 30, max_value = 78 WHERE ticker = 'INTC-REV-2026';
UPDATE markets SET min_value = 26, max_value = 86 WHERE ticker = 'INTC-REV-2027';
UPDATE markets SET min_value = 20, max_value = 96 WHERE ticker = 'INTC-REV-2028';

-- ========== SOFTWARE & CLOUD ==========

-- Microsoft (MSFT) — FY ends Jun. FY2025 ~$280B. Azure/AI tailwinds. Stable.
UPDATE markets SET min_value = 255, max_value = 385 WHERE ticker = 'MSFT-REV-2026';
UPDATE markets SET min_value = 265, max_value = 470 WHERE ticker = 'MSFT-REV-2027';
UPDATE markets SET min_value = 275, max_value = 565 WHERE ticker = 'MSFT-REV-2028';

-- Apple (AAPL) — FY ends Sep. FY2025 ~$395B. Stable grower.
UPDATE markets SET min_value = 340, max_value = 510 WHERE ticker = 'AAPL-REV-2026';
UPDATE markets SET min_value = 335, max_value = 590 WHERE ticker = 'AAPL-REV-2027';
UPDATE markets SET min_value = 325, max_value = 675 WHERE ticker = 'AAPL-REV-2028';

-- Palantir (PLTR) — 2025 ~$4.9B. 2026 guidance $7.19B (crushed consensus). High growth.
UPDATE markets SET min_value = 4.5, max_value = 10.0 WHERE ticker = 'PLTR-REV-2026';
UPDATE markets SET min_value = 5.0, max_value = 14.0 WHERE ticker = 'PLTR-REV-2027';
UPDATE markets SET min_value = 5, max_value = 19 WHERE ticker = 'PLTR-REV-2028';

-- Oracle (ORCL) — FY ends May. Mgmt raised FY2027 target to $90B. Growth.
UPDATE markets SET min_value = 46, max_value = 84 WHERE ticker = 'ORCL-REV-2026';
UPDATE markets SET min_value = 52, max_value = 108 WHERE ticker = 'ORCL-REV-2027';
UPDATE markets SET min_value = 56, max_value = 144 WHERE ticker = 'ORCL-REV-2028';

-- Salesforce (CRM) — FY ends Jan. FY2026 ~$38B. Stable.
UPDATE markets SET min_value = 33, max_value = 49 WHERE ticker = 'CRM-REV-2026';
UPDATE markets SET min_value = 33, max_value = 59 WHERE ticker = 'CRM-REV-2027';
UPDATE markets SET min_value = 34, max_value = 70 WHERE ticker = 'CRM-REV-2028';

-- Snowflake (SNOW) — FY ends Jan. High growth cloud data.
UPDATE markets SET min_value = 2.5, max_value = 6.5 WHERE ticker = 'SNOW-REV-2026';
UPDATE markets SET min_value = 3.0, max_value = 9.0 WHERE ticker = 'SNOW-REV-2027';
UPDATE markets SET min_value = 3.0, max_value = 12.5 WHERE ticker = 'SNOW-REV-2028';

-- ========== E-COMMERCE & GLOBAL RETAIL ==========

-- Amazon (AMZN) — 2025 ~$715B. AWS acceleration. Stable.
UPDATE markets SET min_value = 650, max_value = 970 WHERE ticker = 'AMZN-REV-2026';
UPDATE markets SET min_value = 660, max_value = 1180 WHERE ticker = 'AMZN-REV-2027';
UPDATE markets SET min_value = 680, max_value = 1420 WHERE ticker = 'AMZN-REV-2028';

-- Alibaba (BABA) — FY ends Mar. Reports in RMB, displayed in $B USD.
UPDATE markets SET min_value = 102, max_value = 182 WHERE ticker = 'BABA-REV-2026';
UPDATE markets SET min_value = 102, max_value = 214 WHERE ticker = 'BABA-REV-2027';
UPDATE markets SET min_value = 94, max_value = 250 WHERE ticker = 'BABA-REV-2028';

-- PDD Holdings — 2025 ~$60B. International expansion.
UPDATE markets SET min_value = 48, max_value = 88 WHERE ticker = 'PDD-REV-2026';
UPDATE markets SET min_value = 52, max_value = 108 WHERE ticker = 'PDD-REV-2027';
UPDATE markets SET min_value = 50, max_value = 134 WHERE ticker = 'PDD-REV-2028';

-- Walmart (WMT) — FY ends Jan. FY2026 actual $713B. Stable.
UPDATE markets SET min_value = 570, max_value = 855 WHERE ticker = 'WMT-REV-2026';
UPDATE markets SET min_value = 535, max_value = 950 WHERE ticker = 'WMT-REV-2027';
UPDATE markets SET min_value = 505, max_value = 1045 WHERE ticker = 'WMT-REV-2028';

-- Home Depot (HD) — FY ends Jan. FY2026 ~$163B. Housing recovery.
UPDATE markets SET min_value = 130, max_value = 196 WHERE ticker = 'HD-REV-2026';
UPDATE markets SET min_value = 124, max_value = 220 WHERE ticker = 'HD-REV-2027';
UPDATE markets SET min_value = 118, max_value = 246 WHERE ticker = 'HD-REV-2028';

-- Nike (NKE) — FY ends May. Consensus 2026 ~$48B. Turnaround.
UPDATE markets SET min_value = 38, max_value = 58 WHERE ticker = 'NKE-REV-2026';
UPDATE markets SET min_value = 38, max_value = 66 WHERE ticker = 'NKE-REV-2027';
UPDATE markets SET min_value = 36, max_value = 76 WHERE ticker = 'NKE-REV-2028';

-- Costco (COST) — FY ends Aug. TTM ~$286B. Steady grower.
UPDATE markets SET min_value = 230, max_value = 345 WHERE ticker = 'COST-REV-2026';
UPDATE markets SET min_value = 220, max_value = 395 WHERE ticker = 'COST-REV-2027';
UPDATE markets SET min_value = 215, max_value = 445 WHERE ticker = 'COST-REV-2028';

-- ========== AUTOMOTIVE & MOBILITY ==========

-- Tesla (TSLA) — 2025 actual $94.8B. Robotaxi/energy optionality. Very volatile.
UPDATE markets SET min_value = 60, max_value = 160 WHERE ticker = 'TSLA-REV-2026';
UPDATE markets SET min_value = 60, max_value = 210 WHERE ticker = 'TSLA-REV-2027';
UPDATE markets SET min_value = 58, max_value = 272 WHERE ticker = 'TSLA-REV-2028';

-- Ford (F) — 2025 ~$185B. Mature auto. Stable.
UPDATE markets SET min_value = 146, max_value = 218 WHERE ticker = 'F-REV-2026';
UPDATE markets SET min_value = 134, max_value = 236 WHERE ticker = 'F-REV-2027';
UPDATE markets SET min_value = 122, max_value = 254 WHERE ticker = 'F-REV-2028';

-- Uber (UBER) — 2025 ~$44B. Mobility + delivery growth.
UPDATE markets SET min_value = 38, max_value = 66 WHERE ticker = 'UBER-REV-2026';
UPDATE markets SET min_value = 38, max_value = 82 WHERE ticker = 'UBER-REV-2027';
UPDATE markets SET min_value = 38, max_value = 98 WHERE ticker = 'UBER-REV-2028';

-- Ferrari (RACE) — 2026 guidance ~€7.5B ($8.2B). Luxury premium.
UPDATE markets SET min_value = 6.5, max_value = 10.0 WHERE ticker = 'RACE-REV-2026';
UPDATE markets SET min_value = 6.5, max_value = 11.5 WHERE ticker = 'RACE-REV-2027';
UPDATE markets SET min_value = 6, max_value = 14 WHERE ticker = 'RACE-REV-2028';

-- ========== HEALTHCARE — PHARMA & BIOTECH ==========

-- Eli Lilly (LLY) — 2025 actual $65.2B. 2026 guidance $80-83B. GLP-1 juggernaut.
UPDATE markets SET min_value = 50, max_value = 114 WHERE ticker = 'LLY-REV-2026';
UPDATE markets SET min_value = 50, max_value = 150 WHERE ticker = 'LLY-REV-2027';
UPDATE markets SET min_value = 48, max_value = 192 WHERE ticker = 'LLY-REV-2028';

-- Novo Nordisk (NVO) — 2025 ~$56B. Pricing headwinds, warned of -13% possible.
UPDATE markets SET min_value = 28, max_value = 76 WHERE ticker = 'NVO-REV-2026';
UPDATE markets SET min_value = 28, max_value = 92 WHERE ticker = 'NVO-REV-2027';
UPDATE markets SET min_value = 26, max_value = 118 WHERE ticker = 'NVO-REV-2028';

-- J&J (JNJ) — 2025 ~$90B. Stable pharma/medtech.
UPDATE markets SET min_value = 74, max_value = 112 WHERE ticker = 'JNJ-REV-2026';
UPDATE markets SET min_value = 70, max_value = 124 WHERE ticker = 'JNJ-REV-2027';
UPDATE markets SET min_value = 66, max_value = 138 WHERE ticker = 'JNJ-REV-2028';

-- Pfizer (PFE) — 2025 guidance ~$62.5B. Post-COVID normalization.
UPDATE markets SET min_value = 48, max_value = 72 WHERE ticker = 'PFE-REV-2026';
UPDATE markets SET min_value = 42, max_value = 74 WHERE ticker = 'PFE-REV-2027';
UPDATE markets SET min_value = 38, max_value = 76 WHERE ticker = 'PFE-REV-2028';

-- Vertex (VRTX) — 2025 ~$11B. Pain drug launch. High growth.
UPDATE markets SET min_value = 8, max_value = 20 WHERE ticker = 'VRTX-REV-2026';
UPDATE markets SET min_value = 9, max_value = 26 WHERE ticker = 'VRTX-REV-2027';
UPDATE markets SET min_value = 8, max_value = 34 WHERE ticker = 'VRTX-REV-2028';

-- AbbVie (ABBV) — 2025 ~$58B. Humira biosimilar headwind easing.
UPDATE markets SET min_value = 48, max_value = 74 WHERE ticker = 'ABBV-REV-2026';
UPDATE markets SET min_value = 46, max_value = 84 WHERE ticker = 'ABBV-REV-2027';
UPDATE markets SET min_value = 46, max_value = 94 WHERE ticker = 'ABBV-REV-2028';

-- ========== HEALTHCARE — SERVICES & MEDTECH ==========

-- UnitedHealth (UNH) — 2025 ~$420B. Massive healthcare conglomerate.
UPDATE markets SET min_value = 360, max_value = 540 WHERE ticker = 'UNH-REV-2026';
UPDATE markets SET min_value = 345, max_value = 615 WHERE ticker = 'UNH-REV-2027';
UPDATE markets SET min_value = 335, max_value = 695 WHERE ticker = 'UNH-REV-2028';

-- Intuitive Surgical (ISRG) — 2025 ~$9B. Robotic surgery growth.
UPDATE markets SET min_value = 8, max_value = 13 WHERE ticker = 'ISRG-REV-2026';
UPDATE markets SET min_value = 8, max_value = 17 WHERE ticker = 'ISRG-REV-2027';
UPDATE markets SET min_value = 8, max_value = 21 WHERE ticker = 'ISRG-REV-2028';

-- ========== FINANCIALS — BANKING ==========

-- JPMorgan (JPM) — 2025 net revenue ~$185B.
UPDATE markets SET min_value = 156, max_value = 234 WHERE ticker = 'JPM-REV-2026';
UPDATE markets SET min_value = 150, max_value = 260 WHERE ticker = 'JPM-REV-2027';
UPDATE markets SET min_value = 140, max_value = 290 WHERE ticker = 'JPM-REV-2028';

-- Bank of America (BAC) — 2025 ~$105B.
UPDATE markets SET min_value = 88, max_value = 132 WHERE ticker = 'BAC-REV-2026';
UPDATE markets SET min_value = 84, max_value = 148 WHERE ticker = 'BAC-REV-2027';
UPDATE markets SET min_value = 80, max_value = 164 WHERE ticker = 'BAC-REV-2028';

-- Goldman Sachs (GS) — 2025 ~$53B.
UPDATE markets SET min_value = 42, max_value = 72 WHERE ticker = 'GS-REV-2026';
UPDATE markets SET min_value = 40, max_value = 84 WHERE ticker = 'GS-REV-2027';
UPDATE markets SET min_value = 36, max_value = 98 WHERE ticker = 'GS-REV-2028';

-- Berkshire Hathaway (BRK.B) — 2025 $371B. Diversified conglomerate.
UPDATE markets SET min_value = 310, max_value = 460 WHERE ticker = 'BRKB-REV-2026';
UPDATE markets SET min_value = 290, max_value = 510 WHERE ticker = 'BRKB-REV-2027';
UPDATE markets SET min_value = 270, max_value = 565 WHERE ticker = 'BRKB-REV-2028';

-- ========== FINANCIALS — FINTECH & DIGITAL ASSETS ==========

-- Visa (V) — FY ends Sep. FY2025 $40B. Low double-digit growth guided.
UPDATE markets SET min_value = 35, max_value = 53 WHERE ticker = 'V-REV-2026';
UPDATE markets SET min_value = 35, max_value = 63 WHERE ticker = 'V-REV-2027';
UPDATE markets SET min_value = 36, max_value = 72 WHERE ticker = 'V-REV-2028';

-- Mastercard (MA) — 2025 ~$28B.
UPDATE markets SET min_value = 25, max_value = 37 WHERE ticker = 'MA-REV-2026';
UPDATE markets SET min_value = 24, max_value = 44 WHERE ticker = 'MA-REV-2027';
UPDATE markets SET min_value = 25, max_value = 51 WHERE ticker = 'MA-REV-2028';

-- PayPal (PYPL) — 2025 ~$32B.
UPDATE markets SET min_value = 28, max_value = 42 WHERE ticker = 'PYPL-REV-2026';
UPDATE markets SET min_value = 28, max_value = 50 WHERE ticker = 'PYPL-REV-2027';
UPDATE markets SET min_value = 28, max_value = 58 WHERE ticker = 'PYPL-REV-2028';

-- SoFi (SOFI) — 2025 ~$2.7B. High growth fintech.
UPDATE markets SET min_value = 2.0, max_value = 5.0 WHERE ticker = 'SOFI-REV-2026';
UPDATE markets SET min_value = 2.0, max_value = 7.0 WHERE ticker = 'SOFI-REV-2027';
UPDATE markets SET min_value = 2.0, max_value = 9.0 WHERE ticker = 'SOFI-REV-2028';

-- Robinhood (HOOD) — 2025 actual ~$4.5B. High growth.
UPDATE markets SET min_value = 3.5, max_value = 7.5 WHERE ticker = 'HOOD-REV-2026';
UPDATE markets SET min_value = 3.5, max_value = 10.0 WHERE ticker = 'HOOD-REV-2027';
UPDATE markets SET min_value = 3.5, max_value = 13.0 WHERE ticker = 'HOOD-REV-2028';

-- Coinbase (COIN) — 2025 ~$6.5B. Crypto-sensitive. Very volatile.
UPDATE markets SET min_value = 4.0, max_value = 11.0 WHERE ticker = 'COIN-REV-2026';
UPDATE markets SET min_value = 4.0, max_value = 13.0 WHERE ticker = 'COIN-REV-2027';
UPDATE markets SET min_value = 4, max_value = 16 WHERE ticker = 'COIN-REV-2028';

-- MicroStrategy (MSTR) — Tiny software rev. Primarily a BTC treasury.
UPDATE markets SET min_value = 0.3, max_value = 0.7 WHERE ticker = 'MSTR-REV-2026';
UPDATE markets SET min_value = 0.2, max_value = 0.9 WHERE ticker = 'MSTR-REV-2027';
UPDATE markets SET min_value = 0.2, max_value = 1.0 WHERE ticker = 'MSTR-REV-2028';

-- ========== FINANCIALS — PRIVATE CREDIT & ASSET MANAGEMENT ==========
-- Note: These use fee-related / segment revenue, NOT consolidated GAAP.

-- Blackstone (BX) — Fee-related revenue ~$9B.
UPDATE markets SET min_value = 5.5, max_value = 13.5 WHERE ticker = 'BX-REV-2026';
UPDATE markets SET min_value = 6, max_value = 16 WHERE ticker = 'BX-REV-2027';
UPDATE markets SET min_value = 5, max_value = 21 WHERE ticker = 'BX-REV-2028';

-- Apollo (APO) — AM revenue ex-Athene ~$8B.
UPDATE markets SET min_value = 5.0, max_value = 12.0 WHERE ticker = 'APO-REV-2026';
UPDATE markets SET min_value = 5, max_value = 15 WHERE ticker = 'APO-REV-2027';
UPDATE markets SET min_value = 5, max_value = 19 WHERE ticker = 'APO-REV-2028';

-- Ares (ARES) — 2025 fee-related ~$4.5B.
UPDATE markets SET min_value = 3.5, max_value = 7.5 WHERE ticker = 'ARES-REV-2026';
UPDATE markets SET min_value = 3.0, max_value = 10.0 WHERE ticker = 'ARES-REV-2027';
UPDATE markets SET min_value = 3.0, max_value = 12.0 WHERE ticker = 'ARES-REV-2028';

-- KKR — AM revenue ~$7B.
UPDATE markets SET min_value = 4.5, max_value = 10.5 WHERE ticker = 'KKR-REV-2026';
UPDATE markets SET min_value = 4.5, max_value = 13.5 WHERE ticker = 'KKR-REV-2027';
UPDATE markets SET min_value = 4, max_value = 17 WHERE ticker = 'KKR-REV-2028';

-- Blue Owl (OWL) — 2025 ~$2.9B.
UPDATE markets SET min_value = 2.0, max_value = 5.0 WHERE ticker = 'OWL-REV-2026';
UPDATE markets SET min_value = 2.0, max_value = 6.5 WHERE ticker = 'OWL-REV-2027';
UPDATE markets SET min_value = 2.0, max_value = 8.0 WHERE ticker = 'OWL-REV-2028';

-- Carlyle (CG) — Fee revenue ~$4.5B.
UPDATE markets SET min_value = 3.0, max_value = 7.0 WHERE ticker = 'CG-REV-2026';
UPDATE markets SET min_value = 3.0, max_value = 8.5 WHERE ticker = 'CG-REV-2027';
UPDATE markets SET min_value = 2.5, max_value = 10.5 WHERE ticker = 'CG-REV-2028';

-- ========== COMMUNICATION — DIGITAL MEDIA & ENTERTAINMENT ==========

-- Meta (META) — 2025 actual $201B. Ad platform + AI/metaverse.
UPDATE markets SET min_value = 170, max_value = 300 WHERE ticker = 'META-REV-2026';
UPDATE markets SET min_value = 175, max_value = 370 WHERE ticker = 'META-REV-2027';
UPDATE markets SET min_value = 170, max_value = 450 WHERE ticker = 'META-REV-2028';

-- Alphabet (GOOGL) — 2025 actual $403B. Search + cloud.
UPDATE markets SET min_value = 365, max_value = 550 WHERE ticker = 'GOOGL-REV-2026';
UPDATE markets SET min_value = 375, max_value = 665 WHERE ticker = 'GOOGL-REV-2027';
UPDATE markets SET min_value = 380, max_value = 785 WHERE ticker = 'GOOGL-REV-2028';

-- Netflix (NFLX) — 2025 actual $45.2B. Projects $51B in 2026.
UPDATE markets SET min_value = 36, max_value = 66 WHERE ticker = 'NFLX-REV-2026';
UPDATE markets SET min_value = 38, max_value = 78 WHERE ticker = 'NFLX-REV-2027';
UPDATE markets SET min_value = 36, max_value = 94 WHERE ticker = 'NFLX-REV-2028';

-- Disney (DIS) — FY ends Sep. FY2025 $94.4B.
UPDATE markets SET min_value = 80, max_value = 120 WHERE ticker = 'DIS-REV-2026';
UPDATE markets SET min_value = 78, max_value = 138 WHERE ticker = 'DIS-REV-2027';
UPDATE markets SET min_value = 76, max_value = 156 WHERE ticker = 'DIS-REV-2028';

-- ========== ENERGY & INDUSTRIALS ==========

-- ExxonMobil (XOM) — 2025 actual $332B. Oil-price sensitive. Volatile.
UPDATE markets SET min_value = 175, max_value = 465 WHERE ticker = 'XOM-REV-2026';
UPDATE markets SET min_value = 140, max_value = 490 WHERE ticker = 'XOM-REV-2027';
UPDATE markets SET min_value = 110, max_value = 510 WHERE ticker = 'XOM-REV-2028';

-- Shell (SHEL) — 2025 ~$280B. Oil major.
UPDATE markets SET min_value = 150, max_value = 400 WHERE ticker = 'SHEL-REV-2026';
UPDATE markets SET min_value = 120, max_value = 420 WHERE ticker = 'SHEL-REV-2027';
UPDATE markets SET min_value = 95, max_value = 435 WHERE ticker = 'SHEL-REV-2028';

-- BP — 2025 ~$200B.
UPDATE markets SET min_value = 110, max_value = 290 WHERE ticker = 'BP-REV-2026';
UPDATE markets SET min_value = 90, max_value = 306 WHERE ticker = 'BP-REV-2027';
UPDATE markets SET min_value = 68, max_value = 322 WHERE ticker = 'BP-REV-2028';

-- Boeing (BA) — 2025 actual $89.5B. Production recovery.
UPDATE markets SET min_value = 68, max_value = 122 WHERE ticker = 'BA-REV-2026';
UPDATE markets SET min_value = 66, max_value = 138 WHERE ticker = 'BA-REV-2027';
UPDATE markets SET min_value = 60, max_value = 156 WHERE ticker = 'BA-REV-2028';

-- Caterpillar (CAT) — 2025 ~$65B. Cyclical industrial.
UPDATE markets SET min_value = 54, max_value = 82 WHERE ticker = 'CAT-REV-2026';
UPDATE markets SET min_value = 52, max_value = 92 WHERE ticker = 'CAT-REV-2027';
UPDATE markets SET min_value = 50, max_value = 102 WHERE ticker = 'CAT-REV-2028';

COMMIT;
