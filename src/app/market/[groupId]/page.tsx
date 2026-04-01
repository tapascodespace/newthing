'use client';

import { useEffect, useState, useCallback, useRef, useMemo } from 'react';
import { useParams } from 'next/navigation';
import Navbar from '@/components/layout/navbar';
import TradePanel from '@/components/trade/trade-panel';
import OrderBook from '@/components/trade/orderbook';
import { useAuth } from '@/hooks/use-auth';
import { useApi } from '@/hooks/use-api';
import { formatCompactUsd } from '@/lib/format';

interface Market {
  id: string;
  title: string;
  short_title: string;
  period_label: string;
  min_value: number;
  max_value: number;
  multiplier: number;
  tick_size: number;
  value_prefix: string;
  value_unit: string;
  settlement_date: string | null;
  settlement_date_estimate: string | null;
  description: string | null;
  status: string;
  best_bid: number | null;
  best_ask: number | null;
  last_trade_price: number | null;
  volume: number;
  contracts_traded: number;
  oi_dollars: number;
  oi_contracts: number;
}

interface MarketGroup {
  id: string;
  name: string;
  description: string | null;
  markets: Market[];
}

interface Trade {
  id: string;
  price: number;
  quantity: number;
  taker_side: string;
  created_at: string;
}

interface Order {
  id: string;
  market_id: string;
  side: string;
  price: number;
  quantity: number;
  filled_quantity: number;
  status: string;
  created_at: string;
}

export default function MarketPage() {
  const params = useParams();
  const groupId = params.groupId as string;
  const { authenticated } = useAuth();
  const { apiFetch } = useApi();

  const [group, setGroup] = useState<MarketGroup | null>(null);
  const [selectedMarket, setSelectedMarket] = useState<Market | null>(null);
  const [trades, setTrades] = useState<Trade[]>([]);
  const [userOrders, setUserOrders] = useState<Order[]>([]);
  const [userPositions, setUserPositions] = useState<{ side: string; quantity: number; market_id: string; avg_entry_price: number }[]>([]);
  const [balance, setBalance] = useState(0);
  const [showOrderbook, setShowOrderbook] = useState(false);
  const [tradeSide, setTradeSide] = useState<'bid' | 'ask'>('bid');
  const [tradePrice, setTradePrice] = useState<number | undefined>();
  const [loading, setLoading] = useState(true);

  const selectedMarketRef = useRef(selectedMarket);
  selectedMarketRef.current = selectedMarket;

  // Stats for the selected market (used in bottom stats panel)
  const selectedStats = useMemo(() => {
    if (!selectedMarket) return { volume: 0, contracts_traded: 0, oi_dollars: 0, oi_contracts: 0 };
    return {
      volume: selectedMarket.volume ?? 0,
      contracts_traded: selectedMarket.contracts_traded ?? 0,
      oi_dollars: selectedMarket.oi_dollars ?? 0,
      oi_contracts: selectedMarket.oi_contracts ?? 0,
    };
  }, [selectedMarket]);

  const fetchData = useCallback(async () => {
    try {
      const data = await fetch(`/api/market-groups/${groupId}`).then((r) => r.json());
      setGroup(data);
      const current = selectedMarketRef.current;
      if (data.markets?.length > 0 && !current) {
        setSelectedMarket(data.markets[0]);
      } else if (current) {
        const updated = data.markets?.find((m: Market) => m.id === current.id);
        if (updated) setSelectedMarket(updated);
      }
    } catch {
      // ignore
    }
    setLoading(false);
  }, [groupId]);

  const fetchUserData = useCallback(async () => {
    if (!authenticated || !selectedMarket) return;
    try {
      const [balData, ordData, posData] = await Promise.all([
        apiFetch('/api/balances'),
        apiFetch(`/api/orders?status=open`),
        apiFetch('/api/positions'),
      ]);
      setBalance(balData.available || 0);
      setUserOrders(
        (ordData.orders || []).filter((o: Order) => o.market_id === selectedMarket.id)
      );
      setUserPositions(
        (posData.positions || []).filter((p: { market_id: string; status: string }) => p.status === 'open')
      );
    } catch {
      // ignore
    }
  }, [authenticated, selectedMarket, apiFetch]);

  useEffect(() => {
    fetchData();
    const interval = setInterval(fetchData, 5000);
    return () => clearInterval(interval);
  }, [fetchData]);

  useEffect(() => {
    fetchUserData();
  }, [fetchUserData]);

  const fetchTrades = useCallback(() => {
    if (!selectedMarketRef.current) return;
    fetch(`/api/markets/${selectedMarketRef.current.id}/trades?limit=20`)
      .then((r) => r.json())
      .then((data) => setTrades(data.trades || []));
  }, []);

  useEffect(() => {
    if (!selectedMarket) return;
    fetchTrades();
  }, [selectedMarket, fetchTrades]);

  const handleCancelOrder = async (orderId: string) => {
    try {
      await apiFetch(`/api/orders/${orderId}`, { method: 'DELETE' });
      fetchUserData();
      fetchData();
    } catch {
      // ignore
    }
  };

  const handleContractClick = (market: Market, side?: 'bid' | 'ask', price?: number) => {
    setSelectedMarket(market);
    if (side) setTradeSide(side);
    if (price != null) setTradePrice(price);
  };

  if (loading) {
    return (
      <>
        <Navbar />
        <div className="flex-1 max-w-7xl mx-auto w-full p-4">
          <div className="h-96 bg-[#0a0a0a] rounded-xl animate-pulse" />
        </div>
      </>
    );
  }

  if (!group || !selectedMarket) {
    return (
      <>
        <Navbar />
        <div className="flex-1 max-w-7xl mx-auto w-full p-4 text-center text-[#8b949e] py-20">
          Market not found
        </div>
      </>
    );
  }

  return (
    <>
      <Navbar />
      <main className="flex-1 px-4 py-6 max-w-7xl mx-auto w-full">
        <div className="flex flex-col lg:flex-row gap-6">
          {/* Left column */}
          <div className="flex-1 min-w-0">
            {/* Header */}
            <div className="mb-4">
              <h1 className="text-xl font-bold text-white">{group.name}</h1>
              <p className="text-sm text-[#8b949e]">
                Selected: {selectedMarket.title}
              </p>
            </div>

            {/* Chart placeholder */}
            <div className="bg-[#0a0a0a] border border-[#1a1a1a] rounded-xl p-4 mb-4">
              <div className="flex items-center justify-between mb-3">
                <div>
                  <span className="text-2xl font-bold text-white">
                    {selectedMarket.last_trade_price != null
                      ? `${selectedMarket.value_prefix}${Number(selectedMarket.last_trade_price).toFixed(1)}${selectedMarket.value_unit}`
                      : '—'}
                  </span>
                  <span className="text-sm text-[#8b949e] ml-2">Last trade</span>
                </div>
                <div className="flex gap-1">
                  {['1H', '6H', '1D', '1W', '1M', 'ALL'].map((range) => (
                    <button
                      key={range}
                      className="px-2 py-1 text-xs text-[#8b949e] hover:text-white hover:bg-[#111111] rounded transition-colors"
                    >
                      {range}
                    </button>
                  ))}
                </div>
              </div>
              <div className="h-48 flex items-center justify-center text-[#8b949e] text-sm border border-dashed border-[#1a1a1a] rounded-lg">
                Price chart — will integrate lightweight-charts
              </div>
            </div>

            {/* Orderbook toggle */}
            <div className="mb-4">
              <button
                onClick={() => setShowOrderbook(!showOrderbook)}
                className="text-sm text-[#f59e0b] hover:text-[#60a5fa] font-medium"
              >
                {showOrderbook ? 'Hide Order Book' : 'Show Order Book'}
              </button>
              {showOrderbook && (
                <div className="mt-3">
                  <OrderBook
                    marketId={selectedMarket.id}
                    valuePrefix={selectedMarket.value_prefix}
                    valueUnit={selectedMarket.value_unit}
                  />
                </div>
              )}
            </div>

            {/* Contract rows */}
            <div className="bg-[#0a0a0a] border border-[#1a1a1a] rounded-xl overflow-hidden mb-4">
              <div className="px-4 py-3 border-b border-[#1a1a1a]">
                <h3 className="text-sm font-semibold text-white">Contracts</h3>
              </div>
              {group.markets
                .sort((a, b) => (a.period_label || '').localeCompare(b.period_label || ''))
                .map((market) => (
                  <div
                    key={market.id}
                    onClick={() => handleContractClick(market)}
                    className={`flex items-center justify-between px-4 py-3 border-b border-[#1a1a1a] last:border-b-0 cursor-pointer transition-colors ${
                      selectedMarket.id === market.id
                        ? 'bg-[#111111] border-l-2 border-l-[#D4A017]'
                        : 'hover:bg-[#111111]/50'
                    }`}
                  >
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center flex-wrap gap-x-2">
                        <span className="text-sm text-white font-medium">
                          {market.period_label || market.short_title}
                        </span>
                        {market.last_trade_price != null && (
                          <span className="text-xs text-[#8b949e]">
                            Last: {market.value_prefix}{Number(market.last_trade_price).toFixed(1)}{market.value_unit}
                          </span>
                        )}
                        {/* User position badge */}
                        {userPositions.filter(p => p.market_id === market.id).map(pos => (
                          <span key={pos.side} className={`text-xs font-medium ${pos.side === 'long' ? 'text-[#22c55e]' : 'text-[#ef4444]'}`}>
                            {pos.quantity} {pos.side === 'long' ? 'Higher' : 'Lower'} @ {market.value_prefix}{Number(pos.avg_entry_price).toFixed(1)}{market.value_unit}
                          </span>
                        ))}
                      </div>
                      <div className="text-[10px] text-[#484f58] mt-0.5">
                        {formatCompactUsd(market.volume ?? 0)} Vol.
                      </div>
                    </div>
                    <div className="flex gap-2">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleContractClick(market, 'ask', market.best_bid ?? undefined);
                        }}
                        className="px-3 py-1 text-xs font-medium bg-[#ef4444]/15 text-[#ef4444] rounded hover:bg-[#ef4444]/25 transition-colors"
                      >
                        {market.best_bid != null
                          ? `${market.value_prefix}${Number(market.best_bid).toFixed(1)}${market.value_unit}`
                          : '—'}
                      </button>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleContractClick(market, 'bid', market.best_ask ?? undefined);
                        }}
                        className="px-3 py-1 text-xs font-medium bg-[#22c55e]/15 text-[#22c55e] rounded hover:bg-[#22c55e]/25 transition-colors"
                      >
                        {market.best_ask != null
                          ? `${market.value_prefix}${Number(market.best_ask).toFixed(1)}${market.value_unit}`
                          : '—'}
                      </button>
                    </div>
                  </div>
                ))}
            </div>

            {/* Stats panel */}
            <div className="bg-[#000000] border border-[#1a1a1a] rounded-lg p-3 mb-4">
              <div className="text-[10px] text-[#484f58] uppercase tracking-wider mb-2">
                {selectedMarket.period_label || selectedMarket.short_title} Stats
              </div>
              <div className="grid grid-cols-4 gap-3">
                <div>
                  <div className="text-[10px] text-[#484f58] uppercase tracking-wider">Volume ($)</div>
                  <div className="text-sm text-white font-medium">{formatCompactUsd(selectedStats.volume)}</div>
                </div>
                <div>
                  <div className="text-[10px] text-[#484f58] uppercase tracking-wider">Contracts Traded</div>
                  <div className="text-sm text-white font-medium">{selectedStats.contracts_traded.toLocaleString()}</div>
                </div>
                <div>
                  <div className="text-[10px] text-[#484f58] uppercase tracking-wider">Open Interest ($)</div>
                  <div className="text-sm text-white font-medium">{formatCompactUsd(selectedStats.oi_dollars)}</div>
                </div>
                <div>
                  <div className="text-[10px] text-[#484f58] uppercase tracking-wider">Open Interest (Ctrs)</div>
                  <div className="text-sm text-white font-medium">{selectedStats.oi_contracts.toLocaleString()}</div>
                </div>
              </div>
            </div>

            {/* Market description */}
            <div className="bg-[#0a0a0a] border border-[#1a1a1a] rounded-xl p-4 mb-4">
              <h3 className="text-sm font-semibold text-white mb-2">Market Info</h3>
              <p className="text-sm text-[#8b949e] mb-3 whitespace-pre-line">
                {selectedMarket.description || group.description || 'Market description will be added.'}
              </p>
              <div className="flex flex-wrap gap-4 text-xs text-[#8b949e]">
                <span>MIN: {selectedMarket.value_prefix}{selectedMarket.min_value}{selectedMarket.value_unit}</span>
                <span>MAX: {selectedMarket.value_prefix}{selectedMarket.max_value}{selectedMarket.value_unit}</span>
                <span>Multiplier: {(Number(selectedMarket.multiplier) * 100).toFixed(0)}%</span>
                <span>
                  Settlement: {selectedMarket.settlement_date
                    ? new Date(selectedMarket.settlement_date).toLocaleDateString()
                    : selectedMarket.settlement_date_estimate || 'TBD'}
                </span>
              </div>
            </div>

            {/* Recent trades */}
            <div className="bg-[#0a0a0a] border border-[#1a1a1a] rounded-xl overflow-hidden">
              <div className="px-4 py-3 border-b border-[#1a1a1a]">
                <h3 className="text-sm font-semibold text-white">Recent Trades</h3>
              </div>
              {trades.length === 0 ? (
                <div className="px-4 py-8 text-center text-sm text-[#8b949e]">No trades yet</div>
              ) : (
                <div className="divide-y divide-[#1a1a1a]">
                  {trades.slice(0, 10).map((trade) => (
                    <div key={trade.id} className="flex items-center justify-between px-4 py-2 text-xs">
                      <span className={trade.taker_side === 'bid' ? 'text-[#22c55e]' : 'text-[#ef4444]'}>
                        {trade.taker_side === 'bid' ? 'Buy' : 'Sell'}
                      </span>
                      <span className="text-white">
                        {selectedMarket.value_prefix}{Number(trade.price).toFixed(1)}{selectedMarket.value_unit}
                      </span>
                      <span className="text-[#8b949e]">{trade.quantity} contracts</span>
                      <span className="text-[#8b949e]">
                        {new Date(trade.created_at).toLocaleTimeString()}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Right column — Trade Panel */}
          <div className="w-full lg:w-[340px] shrink-0">
            <div className="sticky top-20">
              <TradePanel
                market={selectedMarket}
                bestBid={selectedMarket.best_bid}
                bestAsk={selectedMarket.best_ask}
                balance={balance}
                initialSide={tradeSide}
                initialPrice={tradePrice}
                userPositions={userPositions.filter(p => p.market_id === selectedMarket.id)}
                onOrderPlaced={() => {
                  fetchData();
                  fetchUserData();
                  fetchTrades();
                }}
              />

              {/* User's open orders on this market */}
              {userOrders.length > 0 && (
                <div className="mt-4 bg-[#0a0a0a] border border-[#1a1a1a] rounded-xl overflow-hidden">
                  <div className="px-4 py-3 border-b border-[#1a1a1a]">
                    <h3 className="text-sm font-semibold text-white">Your Open Orders</h3>
                  </div>
                  <div className="divide-y divide-[#1a1a1a]">
                    {userOrders.map((order) => (
                      <div key={order.id} className="flex items-center justify-between px-4 py-2">
                        <div className="text-xs">
                          <span className={order.side === 'bid' ? 'text-[#22c55e]' : 'text-[#ef4444]'}>
                            {order.side === 'bid' ? 'Higher' : 'Lower'}
                          </span>
                          <span className="text-white ml-2">
                            {selectedMarket.value_prefix}{Number(order.price).toFixed(1)}{selectedMarket.value_unit}
                          </span>
                          <span className="text-[#8b949e] ml-2">
                            {order.quantity - order.filled_quantity} left
                          </span>
                        </div>
                        <button
                          onClick={() => handleCancelOrder(order.id)}
                          className="text-xs text-[#ef4444] hover:text-[#f87171]"
                        >
                          Cancel
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </main>
    </>
  );
}
