'use client';

import { useEffect, useState } from 'react';

interface OrderBookLevel {
  price: number;
  quantity: number;
}

interface OrderBookProps {
  marketId: string;
  valuePrefix: string;
  valueUnit: string;
}

export default function OrderBook({ marketId, valuePrefix, valueUnit }: OrderBookProps) {
  const [bids, setBids] = useState<OrderBookLevel[]>([]);
  const [asks, setAsks] = useState<OrderBookLevel[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchBook = () => {
      fetch(`/api/markets/${marketId}/orderbook`)
        .then((r) => r.json())
        .then((data) => {
          setBids(data.bids || []);
          setAsks(data.asks || []);
          setLoading(false);
        });
    };

    fetchBook();
    const interval = setInterval(fetchBook, 3000); // Poll every 3s
    return () => clearInterval(interval);
  }, [marketId]);

  if (loading) {
    return <div className="h-64 bg-[#000000] rounded-lg animate-pulse" />;
  }

  const maxQty = Math.max(
    ...bids.map((b) => b.quantity),
    ...asks.map((a) => a.quantity),
    1
  );

  const spread = asks.length > 0 && bids.length > 0
    ? (Number(asks[0].price) - Number(bids[0].price)).toFixed(1)
    : '—';

  return (
    <div className="bg-[#000000] rounded-lg p-3 text-xs">
      {/* Header */}
      <div className="flex justify-between text-[#8b949e] mb-2 px-1">
        <span>Price ({valuePrefix}{valueUnit})</span>
        <span>Quantity</span>
      </div>

      {/* Asks (top, reversed so lowest ask is at bottom near spread) */}
      <div className="space-y-0.5 mb-1">
        {asks.slice(0, 8).reverse().map((level, i) => (
          <div key={i} className="flex justify-between items-center px-1 py-0.5 relative">
            <div
              className="absolute inset-0 bg-[#22c55e]/10 rounded-sm"
              style={{ width: `${(level.quantity / maxQty) * 100}%`, right: 0, left: 'auto' }}
            />
            <span className="text-[#22c55e] relative z-10">
              {valuePrefix}{Number(level.price).toFixed(1)}{valueUnit}
            </span>
            <span className="text-[#8b949e] relative z-10">{level.quantity}</span>
          </div>
        ))}
      </div>

      {/* Spread */}
      <div className="text-center py-1 text-[#8b949e] border-y border-[#1a1a1a] my-1">
        Spread: {spread}
      </div>

      {/* Bids (bottom) */}
      <div className="space-y-0.5 mt-1">
        {bids.slice(0, 8).map((level, i) => (
          <div key={i} className="flex justify-between items-center px-1 py-0.5 relative">
            <div
              className="absolute inset-0 bg-[#ef4444]/10 rounded-sm"
              style={{ width: `${(level.quantity / maxQty) * 100}%` }}
            />
            <span className="text-[#ef4444] relative z-10">
              {valuePrefix}{Number(level.price).toFixed(1)}{valueUnit}
            </span>
            <span className="text-[#8b949e] relative z-10">{level.quantity}</span>
          </div>
        ))}
      </div>

      {bids.length === 0 && asks.length === 0 && (
        <div className="text-center py-8 text-[#8b949e]">No orders yet</div>
      )}
    </div>
  );
}
