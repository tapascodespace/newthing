'use client';

import { useState, useMemo, useEffect, useRef } from 'react';
import { useAuth } from '@/hooks/use-auth';
import { useApi } from '@/hooks/use-api';
import { calculateCollateral, calculateMaxProfit, calculateExitPnL } from '@/lib/exchange/calculations';

interface Market {
  id: string;
  title: string;
  short_title: string;
  min_value: number;
  max_value: number;
  multiplier: number;
  tick_size: number;
  value_prefix: string;
  value_unit: string;
}

interface TradePanelProps {
  market: Market;
  bestBid: number | null;
  bestAsk: number | null;
  balance: number;
  initialSide?: 'bid' | 'ask';
  initialPrice?: number;
  userPositions?: { side: string; quantity: number; market_id: string }[];
  onOrderPlaced?: () => void;
}

type EntryMode = 'dollars' | 'contracts' | 'limit';

const MODE_LABELS: Record<EntryMode, { label: string; icon: string }> = {
  dollars: { label: 'Dollar Amount', icon: '$' },
  contracts: { label: 'Contracts', icon: '#' },
  limit: { label: 'Limit Order', icon: '↗' },
};

export default function TradePanel({
  market,
  bestBid,
  bestAsk,
  balance,
  initialSide = 'bid',
  initialPrice,
  userPositions = [],
  onOrderPlaced,
}: TradePanelProps) {
  const { authenticated, login } = useAuth();
  const { apiFetch } = useApi();

  // Buy/Sell action + Higher/Lower direction
  const [action, setAction] = useState<'buy' | 'sell'>('buy');
  const [direction, setDirection] = useState<'higher' | 'lower'>(
    initialSide === 'bid' ? 'higher' : 'lower'
  );
  const [entryMode, setEntryMode] = useState<EntryMode>('dollars');
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Derive the actual order side from action × direction
  // Buy Higher = bid, Sell Higher = ask, Buy Lower = ask, Sell Lower = bid
  const side: 'bid' | 'ask' = (action === 'buy' && direction === 'higher') || (action === 'sell' && direction === 'lower')
    ? 'bid' : 'ask';

  // Check if user has a position in the selected direction
  const positionSideForDirection = direction === 'higher' ? 'long' : 'short';
  const hasPosition = userPositions.some(p => p.side === positionSideForDirection);
  const showSellWarning = action === 'sell' && !hasPosition;

  // Store as strings so fields can be empty
  const [priceStr, setPriceStr] = useState<string>(
    String(initialPrice ?? (side === 'bid' ? (bestBid ?? market.min_value) : (bestAsk ?? market.max_value)))
  );
  const [quantityStr, setQuantityStr] = useState<string>('1');
  const [dollarAmount, setDollarAmount] = useState<string>('');

  const [prediction, setPrediction] = useState<string>('');
  const [pnlCalcInitialized, setPnlCalcInitialized] = useState(false);
  const [pnlCalcOpen, setPnlCalcOpen] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  // Limit order options
  const [expirationEnabled, setExpirationEnabled] = useState(false);
  const [timeInForce, setTimeInForce] = useState<'gtc' | 'ioc'>('gtc');
  const [postOnly, setPostOnly] = useState(false);

  // Reset limit options when leaving limit mode
  useEffect(() => {
    if (entryMode !== 'limit') {
      setExpirationEnabled(false);
      setTimeInForce('gtc');
      setPostOnly(false);
    }
  }, [entryMode]);

  // Parse numeric values
  const price = parseFloat(priceStr);
  const quantity = parseInt(quantityStr) || 0;
  const priceValid = !isNaN(price);
  const quantityValid = quantity > 0;

  // Close dropdown on outside click
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  // Sync direction when clicking bid/ask buttons on contract rows
  useEffect(() => {
    setDirection(initialSide === 'bid' ? 'higher' : 'lower');
    setAction('buy');
  }, [initialSide]);

  // Sync price when clicking a bid/ask price on a contract row — also switch to limit mode
  useEffect(() => {
    if (initialPrice != null) {
      setPriceStr(String(initialPrice));
      setEntryMode('limit');
    }
  }, [initialPrice]);

  // Clamp price to market bounds when switching contracts
  useEffect(() => {
    setPriceStr((prev) => {
      const val = parseFloat(prev);
      if (isNaN(val)) return prev;
      if (val < market.min_value) return String(market.min_value);
      if (val > market.max_value) return String(market.max_value);
      return prev;
    });
  }, [market.id, market.min_value, market.max_value]);

  // Best available price for market orders
  const bestAvailablePrice = side === 'bid' ? bestAsk : bestBid;
  const hasLiquidity = bestAvailablePrice != null;

  // Initialize P&L calculator slider to the current effective price (once)
  useEffect(() => {
    const ep = entryMode === 'limit' ? (priceValid ? price : 0) : (bestAvailablePrice ?? 0);
    if (ep > 0 && !pnlCalcInitialized) {
      setPrediction(String(ep));
      setPnlCalcInitialized(true);
    }
  }, [entryMode, price, priceValid, bestAvailablePrice, pnlCalcInitialized]);

  // Reset initialization flag when switching entry mode or direction so slider picks up the new price
  useEffect(() => {
    setPnlCalcInitialized(false);
  }, [entryMode, direction]);

  // Auto-switch to limit mode if no liquidity
  useEffect(() => {
    if (!hasLiquidity && entryMode !== 'limit') {
      setEntryMode('limit');
    }
  }, [hasLiquidity, entryMode]);

  // Collateral per contract at best available price (for dollar mode)
  const collateralPerContract = useMemo(() => {
    if (!hasLiquidity) return 0;
    return calculateCollateral(
      bestAvailablePrice!, side, market.min_value, market.max_value, market.multiplier, 1
    );
  }, [bestAvailablePrice, side, market, hasLiquidity]);

  // For dollar mode: calculate contracts from dollar input
  const dollarContracts = useMemo(() => {
    if (!dollarAmount || !collateralPerContract) return 0;
    const amt = parseFloat(dollarAmount);
    if (isNaN(amt) || amt <= 0) return 0;
    return Math.floor(amt / collateralPerContract);
  }, [dollarAmount, collateralPerContract]);

  // Effective quantity for submission
  const effectiveQty = entryMode === 'dollars' ? dollarContracts : quantity;

  // Effective price for calculations
  const effectivePrice = entryMode === 'limit' ? (priceValid ? price : 0) : (bestAvailablePrice ?? 0);

  const collateral = useMemo(
    () => effectiveQty > 0 && effectivePrice > 0
      ? calculateCollateral(effectivePrice, side, market.min_value, market.max_value, market.multiplier, effectiveQty)
      : 0,
    [effectivePrice, side, market, effectiveQty]
  );

  const maxProfit = useMemo(
    () => effectiveQty > 0 && effectivePrice > 0
      ? calculateMaxProfit(effectivePrice, side, market.min_value, market.max_value, market.multiplier, effectiveQty)
      : 0,
    [effectivePrice, side, market, effectiveQty]
  );

  const estimatedPnl = useMemo(() => {
    if (!prediction || effectiveQty <= 0 || effectivePrice <= 0) return null;
    const val = parseFloat(prediction);
    if (isNaN(val)) return null;
    const clamped = Math.min(Math.max(val, market.min_value), market.max_value);
    const posSide = side === 'bid' ? 'long' : 'short';
    return calculateExitPnL(effectivePrice, clamped, posSide as 'long' | 'short', market.multiplier, effectiveQty);
  }, [prediction, effectivePrice, side, market, effectiveQty]);

  const priceOutOfBounds = entryMode === 'limit' && priceValid && (price < market.min_value || price > market.max_value);

  const clampPrice = () => {
    const val = parseFloat(priceStr);
    if (isNaN(val)) return;
    if (val < market.min_value) setPriceStr(String(market.min_value));
    else if (val > market.max_value) setPriceStr(String(market.max_value));
  };

  const adjustPrice = (delta: number) => {
    const current = parseFloat(priceStr) || (delta > 0 ? market.min_value - market.tick_size : market.max_value + market.tick_size);
    const newPrice = Math.round((current + delta * market.tick_size) * 1e6) / 1e6;
    if (newPrice >= market.min_value && newPrice <= market.max_value) {
      setPriceStr(String(newPrice));
    }
  };

  const adjustQuantity = (delta: number) => {
    const current = parseInt(quantityStr) || 0;
    const next = current + delta;
    if (next >= 1) setQuantityStr(String(next));
  };

  const formValid = (() => {
    if (entryMode === 'dollars') return dollarContracts > 0 && hasLiquidity;
    if (entryMode === 'contracts') return quantityValid && hasLiquidity;
    return priceValid && quantityValid && !priceOutOfBounds;
  })();

  const canSubmit = authenticated && formValid && !loading && collateral <= balance;

  // Button label
  const dirLabel = direction === 'higher' ? 'Higher' : 'Lower';
  const dirSuffix = direction === 'higher' ? '(Long)' : '(Short)';
  const buttonLabel = `${action === 'buy' ? 'Buy' : 'Sell'} ${dirLabel} ${dirSuffix}`;

  const handleSubmit = async () => {
    if (!authenticated) {
      login();
      return;
    }

    setLoading(true);
    setError(null);
    setInfo(null);

    try {
      const isMarket = entryMode !== 'limit';
      const result = await apiFetch('/api/orders', {
        method: 'POST',
        body: JSON.stringify({
          market_id: market.id,
          side,
          price: isMarket ? undefined : price,
          quantity: effectiveQty,
          order_type: isMarket ? 'market' : 'limit',
          time_in_force: isMarket ? 'ioc' : timeInForce,
          post_only: isMarket ? false : postOnly,
        }),
      });
      onOrderPlaced?.();
      if (entryMode === 'dollars') setDollarAmount('');

      if (result.matchResult?.post_only_cancelled) {
        setInfo('Order cancelled — it would have matched immediately. Resting-only orders must rest on the book.');
      }

      if (result.matchResult?.self_trade_hit) {
        const filled = result.matchResult.matches?.length ?? 0;
        if (filled > 0) {
          setInfo(`Order partially filled (${filled} match${filled > 1 ? 'es' : ''}). Remaining cancelled — you had a resting order on the other side.`);
        } else {
          setInfo('Order cancelled — you already have a resting order on the other side. This prevents self-trading.');
        }
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Order failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-[#0a0a0a] border border-[#1a1a1a] rounded-xl p-4">
      {/* Market title with direction */}
      <div className="text-xs mb-3">
        <span className="text-white">{market.title} </span>
        {(() => {
          if (action === 'sell') {
            return <span className={`font-semibold ${direction === 'higher' ? 'text-[#22c55e]' : 'text-[#ef4444]'}`}>
              — Sell {dirLabel}
            </span>;
          }
          const displayPrice = entryMode === 'limit'
            ? (priceValid ? `${market.value_prefix}${price}${market.value_unit}` : null)
            : (bestAvailablePrice != null ? `${market.value_prefix}${Number(bestAvailablePrice).toFixed(1)}${market.value_unit}` : null);
          if (!displayPrice) return null;
          return direction === 'higher'
            ? <span className="text-[#22c55e] font-semibold">Above {displayPrice}</span>
            : <span className="text-[#ef4444] font-semibold">Below {displayPrice}</span>;
        })()}
      </div>

      {/* Buy / Sell toggle */}
      <div className="flex mb-3 gap-2">
        <button
          onClick={() => setAction('buy')}
          className={`flex-1 py-1.5 text-sm font-semibold rounded-lg transition-colors ${
            action === 'buy'
              ? 'bg-[#D4A017] text-white'
              : 'bg-[#111111] text-[#8b949e] hover:text-white hover:bg-[#1a1a1a]'
          }`}
        >
          Buy
        </button>
        <button
          onClick={() => setAction('sell')}
          className={`flex-1 py-1.5 text-sm font-semibold rounded-lg transition-colors ${
            action === 'sell'
              ? 'bg-[#D4A017] text-white'
              : 'bg-[#111111] text-[#8b949e] hover:text-white hover:bg-[#1a1a1a]'
          }`}
        >
          Sell
        </button>
      </div>

      {/* Direction tabs: Higher (Long) / Lower (Short) with best price */}
      <div className="flex mb-4 bg-[#000000] rounded-lg p-1">
        <button
          onClick={() => setDirection('lower')}
          className={`flex-1 py-2 text-sm font-medium rounded-md transition-colors ${
            direction === 'lower'
              ? 'bg-[#ef4444]/20 text-[#ef4444]'
              : 'text-[#8b949e] hover:text-white'
          }`}
        >
          <div className="leading-tight">Lower (Short)</div>
          {bestBid != null && (
            <div className={`text-[10px] font-normal mt-0.5 ${direction === 'lower' ? 'text-[#ef4444]/70' : 'text-[#484f58]'}`}>
              @ {market.value_prefix}{Number(bestBid).toFixed(1)}{market.value_unit}
            </div>
          )}
        </button>
        <button
          onClick={() => setDirection('higher')}
          className={`flex-1 py-2 text-sm font-medium rounded-md transition-colors ${
            direction === 'higher'
              ? 'bg-[#22c55e]/20 text-[#22c55e]'
              : 'text-[#8b949e] hover:text-white'
          }`}
        >
          <div className="leading-tight">Higher (Long)</div>
          {bestAsk != null && (
            <div className={`text-[10px] font-normal mt-0.5 ${direction === 'higher' ? 'text-[#22c55e]/70' : 'text-[#484f58]'}`}>
              @ {market.value_prefix}{Number(bestAsk).toFixed(1)}{market.value_unit}
            </div>
          )}
        </button>
      </div>

      {/* Order type dropdown */}
      <div className="relative mb-4" ref={dropdownRef}>
        <button
          onClick={() => setDropdownOpen(!dropdownOpen)}
          className="flex items-center gap-2 px-3 py-1.5 text-xs font-medium rounded bg-[#111111] text-white hover:bg-[#2d3748] transition-colors"
        >
          <span className="text-[#8b949e] font-bold w-4 text-center">{MODE_LABELS[entryMode].icon}</span>
          {MODE_LABELS[entryMode].label}
          <svg className={`w-3 h-3 text-[#8b949e] transition-transform ${dropdownOpen ? 'rotate-180' : ''}`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
          </svg>
        </button>
        {dropdownOpen && (
          <div className="absolute top-full left-0 mt-1 w-48 bg-[#111111] border border-[#1a1a1a] rounded-lg shadow-xl z-10 overflow-hidden">
            {(Object.entries(MODE_LABELS) as [EntryMode, { label: string; icon: string }][]).map(([mode, { label, icon }]) => {
              const needsLiquidity = mode !== 'limit';
              const disabled = needsLiquidity && !hasLiquidity;
              return (
                <button
                  key={mode}
                  onClick={() => { if (!disabled) { setEntryMode(mode); setDropdownOpen(false); } }}
                  className={`w-full flex items-center gap-3 px-4 py-2.5 text-sm text-left transition-colors ${
                    disabled
                      ? 'text-[#484f58] cursor-not-allowed'
                      : entryMode === mode
                      ? 'bg-[#2d3748] text-white'
                      : 'text-[#8b949e] hover:bg-[#2d3748] hover:text-white'
                  }`}
                >
                  <span className="font-bold w-4 text-center">{icon}</span>
                  <span className="flex-1">{label}</span>
                  {disabled && <span className="text-[10px] text-[#484f58]">No liquidity</span>}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Sell without position warning */}
      {showSellWarning && (
        <div className="text-xs text-[#f59e0b] bg-[#f59e0b]/10 rounded-lg px-3 py-2 mb-3">
          You don&apos;t own this contract — selling will open an opposite position.
        </div>
      )}

      {/* No liquidity notice */}
      {entryMode !== 'limit' && !hasLiquidity && (
        <div className="mb-3 text-xs text-[#ef4444]">No liquidity available</div>
      )}

      {/* Dollar amount input */}
      {entryMode === 'dollars' && (
        <div className="mb-4">
          <div className="flex items-baseline gap-2 mb-1">
            <label className="text-xs text-[#8b949e]">Amount ($)</label>
            <span className="text-[10px] text-[#484f58]">Balance: ${balance.toFixed(2)}</span>
          </div>
          <div className="flex items-center bg-[#000000] rounded-lg border border-[#1a1a1a]">
            <span className="pl-3 text-[#8b949e] text-sm">$</span>
            <input
              type="text"
              inputMode="decimal"
              value={dollarAmount}
              onChange={(e) => setDollarAmount(e.target.value)}
              placeholder="0.00"
              className="flex-1 bg-transparent text-sm text-white py-2 px-2 placeholder:text-[#484f58] focus:outline-none"
            />
          </div>
          {dollarContracts > 0 && hasLiquidity && (
            <div className="text-xs text-[#8b949e] mt-1">
              ≈ {dollarContracts} contract{dollarContracts !== 1 ? 's' : ''} at {market.value_prefix}{Number(bestAvailablePrice).toFixed(1)}{market.value_unit}
            </div>
          )}
          <div className="flex gap-1.5 mt-2">
            {[5, 25, 100, 500].map((amt) => (
              <button
                key={amt}
                onClick={() => setDollarAmount(String(amt))}
                className="flex-1 py-1 text-[10px] font-medium rounded bg-[#111111] text-[#8b949e] hover:bg-[#2d3748] hover:text-white transition-colors"
              >
                ${amt}
              </button>
            ))}
            <button
              onClick={() => setDollarAmount(String(Math.floor(balance * 100) / 100))}
              className="flex-1 py-1 text-[10px] font-medium rounded bg-[#111111] text-[#8b949e] hover:bg-[#2d3748] hover:text-white transition-colors"
            >
              Max
            </button>
          </div>
        </div>
      )}

      {/* Contracts input */}
      {entryMode === 'contracts' && (
        <div className="mb-4">
          <div className="flex items-baseline gap-2 mb-1">
            <label className="text-xs text-[#8b949e]">Contracts</label>
            <span className="text-[10px] text-[#484f58]">Balance: ${balance.toFixed(2)}</span>
          </div>
          <div className="flex items-center bg-[#000000] rounded-lg border border-[#1a1a1a]">
            <input
              type="text"
              inputMode="numeric"
              value={quantityStr}
              onChange={(e) => {
                const val = e.target.value;
                if (val === '' || /^\d+$/.test(val)) setQuantityStr(val);
              }}
              placeholder="0"
              className="flex-1 bg-transparent text-center text-sm text-white py-2 placeholder:text-[#484f58] focus:outline-none"
            />
          </div>
          <div className="flex gap-1.5 mt-2">
            {[1, 10, 1000].map((qty) => (
              <button
                key={qty}
                onClick={() => setQuantityStr(String(qty))}
                className="flex-1 py-1 text-[10px] font-medium rounded bg-[#111111] text-[#8b949e] hover:bg-[#2d3748] hover:text-white transition-colors"
              >
                {qty}
              </button>
            ))}
            <button
              onClick={() => {
                if (collateralPerContract > 0) setQuantityStr(String(Math.floor(balance / collateralPerContract)));
              }}
              className="flex-1 py-1 text-[10px] font-medium rounded bg-[#111111] text-[#8b949e] hover:bg-[#2d3748] hover:text-white transition-colors"
            >
              Max
            </button>
          </div>
        </div>
      )}

      {/* Limit price input */}
      {entryMode === 'limit' && (
        <div className="mb-3">
          <label className="text-xs text-[#8b949e] mb-1 block">Limit Price</label>
          <div className="flex items-center bg-[#000000] rounded-lg border border-[#1a1a1a]">
            <button onClick={() => adjustPrice(-1)} className="px-3 py-2 text-[#8b949e] hover:text-white">-</button>
            <input
              type="text"
              inputMode="decimal"
              value={priceStr}
              onChange={(e) => {
                const val = e.target.value;
                if (val === '' || val === '-' || /^-?\d*\.?\d*$/.test(val)) setPriceStr(val);
              }}
              onBlur={clampPrice}
              placeholder="0"
              className={`flex-1 bg-transparent text-center text-sm py-2 placeholder:text-[#484f58] focus:outline-none ${
                priceOutOfBounds ? 'text-[#ef4444]' : 'text-white'
              }`}
            />
            <button onClick={() => adjustPrice(1)} className="px-3 py-2 text-[#8b949e] hover:text-white">+</button>
          </div>
          {priceValid && (
            <div className="text-xs text-[#8b949e] mt-1">
              {market.value_prefix}{price.toFixed(1)}{market.value_unit}
            </div>
          )}
          {priceValid && price < market.min_value && (
            <div className="text-xs text-[#ef4444] mt-1">Below minimum ({market.value_prefix}{market.min_value}{market.value_unit})</div>
          )}
          {priceValid && price > market.max_value && (
            <div className="text-xs text-[#ef4444] mt-1">Above maximum ({market.value_prefix}{market.max_value}{market.value_unit})</div>
          )}
        </div>
      )}

      {/* Contracts quantity (limit mode) */}
      {entryMode === 'limit' && (
        <div className="mb-4">
          <div className="flex items-baseline gap-2 mb-1">
            <label className="text-xs text-[#8b949e]">Contracts</label>
            <span className="text-[10px] text-[#484f58]">Balance: ${balance.toFixed(2)}</span>
          </div>
          <div className="flex items-center bg-[#000000] rounded-lg border border-[#1a1a1a]">
            <input
              type="text"
              inputMode="numeric"
              value={quantityStr}
              onChange={(e) => {
                const val = e.target.value;
                if (val === '' || /^\d+$/.test(val)) setQuantityStr(val);
              }}
              placeholder="0"
              className="flex-1 bg-transparent text-center text-sm text-white py-2 placeholder:text-[#484f58] focus:outline-none"
            />
          </div>
          <div className="flex gap-1.5 mt-2">
            {[1, 10, 1000].map((qty) => (
              <button
                key={qty}
                onClick={() => setQuantityStr(String(qty))}
                className="flex-1 py-1 text-[10px] font-medium rounded bg-[#111111] text-[#8b949e] hover:bg-[#2d3748] hover:text-white transition-colors"
              >
                {qty}
              </button>
            ))}
            <button
              onClick={() => {
                if (priceValid && price > 0) {
                  const cpp = calculateCollateral(price, side, market.min_value, market.max_value, market.multiplier, 1);
                  if (cpp > 0) setQuantityStr(String(Math.floor(balance / cpp)));
                }
              }}
              className="flex-1 py-1 text-[10px] font-medium rounded bg-[#111111] text-[#8b949e] hover:bg-[#2d3748] hover:text-white transition-colors"
            >
              Max
            </button>
          </div>
        </div>
      )}

      {/* Expiration toggle + Post-only (limit mode only) */}
      {entryMode === 'limit' && (
        <div className="mb-4 space-y-3">
          <div>
            <div className="flex items-center justify-between">
              <span className="text-xs text-[#8b949e]">Set Expiration</span>
              <button
                onClick={() => {
                  setExpirationEnabled(!expirationEnabled);
                  if (expirationEnabled) setTimeInForce('gtc');
                }}
                className={`relative inline-flex items-center w-10 h-5 rounded-full transition-colors ${
                  expirationEnabled ? 'bg-[#D4A017]' : 'bg-[#333333]'
                }`}
              >
                <span className={`inline-block w-4 h-4 rounded-full bg-white transition-transform ${
                  expirationEnabled ? 'translate-x-[22px]' : 'translate-x-[2px]'
                }`} />
              </button>
            </div>
            {expirationEnabled && (
              <select
                value={timeInForce}
                onChange={(e) => {
                  setTimeInForce(e.target.value as 'gtc' | 'ioc');
                  if (e.target.value === 'ioc') setPostOnly(false);
                }}
                className="w-full mt-2 px-3 py-2 bg-[#000000] border border-[#1a1a1a] rounded-lg text-white text-sm focus:outline-none focus:border-[#D4A017]"
              >
                <option value="gtc">Good &apos;til Canceled</option>
                <option value="ioc">IOC (Immediate or Cancel)</option>
              </select>
            )}
          </div>
          <label className={`flex items-center justify-between cursor-pointer ${timeInForce === 'ioc' ? 'opacity-40 pointer-events-none' : ''}`}>
            <span className="text-xs text-[#8b949e]">Submit as resting order only</span>
            <input
              type="checkbox"
              checked={postOnly}
              onChange={(e) => setPostOnly(e.target.checked)}
              disabled={timeInForce === 'ioc'}
              className="w-4 h-4 rounded border-[#1a1a1a] bg-[#000000] accent-[#D4A017]"
            />
          </label>
        </div>
      )}

      {/* Order summary */}
      {effectiveQty > 0 && effectivePrice > 0 && (
        <div className="space-y-2 mb-4 text-sm">
          <div className="flex justify-between">
            <span className="text-[#8b949e]">Collateral required</span>
            <span className="text-white font-medium">${collateral.toFixed(2)}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-[#8b949e]">Max profit</span>
            <span className="text-[#22c55e] font-medium">${maxProfit.toFixed(2)}</span>
          </div>
        </div>
      )}

      {/* Error message */}
      {error && <div className="text-xs text-[#ef4444] mb-3">{error}</div>}

      {/* Info message */}
      {info && <div className="text-xs text-[#f59e0b] bg-[#f59e0b]/10 rounded-lg px-3 py-2 mb-3">{info}</div>}

      {/* Submit */}
      <button
        onClick={handleSubmit}
        disabled={!canSubmit && authenticated}
        className={`w-full py-3 rounded-xl font-semibold text-sm transition-all ${
          canSubmit || !authenticated
            ? 'bg-[#D4A017] text-black font-bold hover:bg-[#B8891A]'
            : 'bg-[#1a1a1a] text-[#484f58] cursor-not-allowed'
        }`}
      >
        {loading ? 'Placing...' : !authenticated ? 'Log in to trade' : buttonLabel}
      </button>

      {/* P&L Calculator — optional tool below submit */}
      {effectiveQty > 0 && effectivePrice > 0 && (
        <div className="mt-4 pt-3 border-t border-[#1a1a1a]">
          <button
            onClick={() => setPnlCalcOpen(!pnlCalcOpen)}
            className="flex items-center justify-between w-full text-[10px] text-[#484f58] hover:text-[#8b949e] transition-colors"
          >
            <span className="font-medium uppercase tracking-wider">P&L Calculator</span>
            <svg className={`w-3 h-3 transition-transform ${pnlCalcOpen ? 'rotate-180' : ''}`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
            </svg>
          </button>
          {pnlCalcOpen && (
            <div className="mt-2">
              <div className="flex justify-between text-[10px] text-[#484f58] mb-1">
                <span>{market.value_prefix}{market.min_value}{market.value_unit}</span>
                <span className="text-[#8b949e]">
                  {market.value_prefix}{parseFloat(prediction).toFixed(1)}{market.value_unit}
                </span>
                <span>{market.value_prefix}{market.max_value}{market.value_unit}</span>
              </div>
              <input
                type="range"
                min={market.min_value}
                max={market.max_value}
                step={market.tick_size}
                value={parseFloat(prediction) || market.min_value}
                onChange={(e) => setPrediction(e.target.value)}
                className="w-full h-1 rounded-full appearance-none cursor-pointer bg-[#1a1a1a] [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-3 [&::-webkit-slider-thumb]:h-3 [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-[#D4A017]"
              />
              {estimatedPnl !== null && (
                <div className={`text-xs mt-2 text-center ${estimatedPnl >= 0 ? 'text-[#22c55e]' : 'text-[#ef4444]'}`}>
                  If settles at {market.value_prefix}{parseFloat(prediction).toFixed(1)}{market.value_unit} → {estimatedPnl >= 0 ? '+' : ''}${estimatedPnl.toFixed(2)}
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
