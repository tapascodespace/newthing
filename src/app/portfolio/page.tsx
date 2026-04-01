'use client';

import { useEffect, useState } from 'react';
import Navbar from '@/components/layout/navbar';
import { useAuth } from '@/hooks/use-auth';
import { useApi } from '@/hooks/use-api';
import Link from 'next/link';

type Tab = 'positions' | 'orders' | 'history' | 'settlements';

export default function PortfolioPage() {
  const { authenticated, login } = useAuth();
  const { apiFetch } = useApi();

  const [tab, setTab] = useState<Tab>('positions');
  const [balance, setBalance] = useState({ available: 0, in_orders: 0, in_positions: 0, realized_pnl: 0, total: 0 });
  const [positions, setPositions] = useState<Record<string, unknown>[]>([]);
  const [orders, setOrders] = useState<Record<string, unknown>[]>([]);
  const [closedPositions, setClosedPositions] = useState<Record<string, unknown>[]>([]);
  const [trades, setTrades] = useState<Record<string, unknown>[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!authenticated) {
      setLoading(false);
      return;
    }

    Promise.all([
      apiFetch('/api/balances'),
      apiFetch('/api/positions'),
      apiFetch('/api/orders?status=open'),
      apiFetch('/api/positions/history'),
      apiFetch('/api/trades'),
    ])
      .then(([bal, pos, ord, hist, tradeData]) => {
        setBalance(bal);
        setPositions(pos.positions || []);
        setOrders(ord.orders || []);
        setClosedPositions(hist.positions || []);
        setTrades(tradeData.trades || []);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, [authenticated, apiFetch]);

  const handleCancelOrder = async (orderId: string) => {
    try {
      await apiFetch(`/api/orders/${orderId}`, { method: 'DELETE' });
      const [bal, ord] = await Promise.all([
        apiFetch('/api/balances'),
        apiFetch('/api/orders?status=open'),
      ]);
      setBalance(bal);
      setOrders(ord.orders || []);
    } catch {
      // ignore
    }
  };

  if (!authenticated) {
    return (
      <>
        <Navbar />
        <main className="flex-1 flex items-center justify-center">
          <div className="text-center">
            <h1 className="text-xl font-bold text-white mb-2">Portfolio</h1>
            <p className="text-[#8b949e] mb-4">Log in to view your portfolio.</p>
            <button
              onClick={login}
              className="px-6 py-2 bg-white text-black font-medium rounded-lg"
            >
              Log In
            </button>
          </div>
        </main>
      </>
    );
  }

  const tabs: { key: Tab; label: string }[] = [
    { key: 'positions', label: 'Positions' },
    { key: 'orders', label: 'Open Orders' },
    { key: 'history', label: 'Trade History' },
    { key: 'settlements', label: 'Settlements' },
  ];

  return (
    <>
      <Navbar />
      <main className="flex-1 px-4 py-6 max-w-7xl mx-auto w-full">
        {/* Balance summary */}
        <div className="grid grid-cols-2 md:grid-cols-5 gap-4 mb-6">
          {[
            { label: 'Total Value', value: `$${balance.total.toFixed(2)}` },
            { label: 'Available', value: `$${balance.available.toFixed(2)}` },
            { label: 'In Orders', value: `$${balance.in_orders.toFixed(2)}` },
            { label: 'In Positions', value: `$${balance.in_positions.toFixed(2)}` },
            { label: 'Realized P&L', value: `$${balance.realized_pnl.toFixed(2)}`, color: balance.realized_pnl >= 0 ? 'text-[#22c55e]' : 'text-[#ef4444]' },
          ].map((item) => (
            <div key={item.label} className="bg-[#0a0a0a] border border-[#1a1a1a] rounded-xl p-4">
              <div className="text-xs text-[#8b949e] mb-1">{item.label}</div>
              <div className={`text-lg font-bold ${'color' in item ? item.color : 'text-white'}`}>
                {item.value}
              </div>
            </div>
          ))}
        </div>

        {/* Tabs */}
        <div className="flex gap-1 border-b border-[#1a1a1a] mb-4">
          {tabs.map((t) => (
            <button
              key={t.key}
              onClick={() => setTab(t.key)}
              className={`px-4 py-2 text-sm font-medium transition-colors ${
                tab === t.key
                  ? 'text-white border-b-2 border-[#1a1a1a]'
                  : 'text-[#8b949e] hover:text-white'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {loading ? (
          <div className="h-48 bg-[#0a0a0a] rounded-xl animate-pulse" />
        ) : (
          <>
            {/* Positions */}
            {tab === 'positions' && (
              <div className="bg-[#0a0a0a] border border-[#1a1a1a] rounded-xl overflow-hidden">
                {positions.length === 0 ? (
                  <div className="px-4 py-12 text-center text-sm text-[#8b949e]">No open positions</div>
                ) : (
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="text-xs text-[#8b949e] border-b border-[#1a1a1a]">
                        <th className="text-left px-4 py-3">Market</th>
                        <th className="text-left px-4 py-3">Direction</th>
                        <th className="text-right px-4 py-3">Qty</th>
                        <th className="text-right px-4 py-3">Entry Price</th>
                        <th className="text-right px-4 py-3">Collateral</th>
                      </tr>
                    </thead>
                    <tbody>
                      {positions.map((pos: Record<string, unknown>) => (
                        <tr key={pos.id as string} className="border-b border-[#1a1a1a] last:border-b-0">
                          <td className="px-4 py-3">
                            <Link href={`/market/${(pos.market as Record<string, unknown>)?.id || ''}`} className="text-white hover:text-[#f59e0b]">
                              {(pos.market as Record<string, unknown>)?.title as string || 'Unknown'}
                            </Link>
                          </td>
                          <td className={`px-4 py-3 ${pos.side === 'long' ? 'text-[#22c55e]' : 'text-[#ef4444]'}`}>
                            {(pos.side as string)?.toUpperCase()}
                          </td>
                          <td className="px-4 py-3 text-right text-white">{pos.quantity as number}</td>
                          <td className="px-4 py-3 text-right text-white">
                            {Number(pos.avg_entry_price as number).toFixed(1)}
                          </td>
                          <td className="px-4 py-3 text-right text-white">
                            ${Number(pos.collateral_locked as number).toFixed(2)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
            )}

            {/* Open Orders */}
            {tab === 'orders' && (
              <div className="bg-[#0a0a0a] border border-[#1a1a1a] rounded-xl overflow-hidden">
                {orders.length === 0 ? (
                  <div className="px-4 py-12 text-center text-sm text-[#8b949e]">No open orders</div>
                ) : (
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="text-xs text-[#8b949e] border-b border-[#1a1a1a]">
                        <th className="text-left px-4 py-3">Market</th>
                        <th className="text-left px-4 py-3">Side</th>
                        <th className="text-right px-4 py-3">Price</th>
                        <th className="text-right px-4 py-3">Qty</th>
                        <th className="text-right px-4 py-3">Placed</th>
                        <th className="px-4 py-3"></th>
                      </tr>
                    </thead>
                    <tbody>
                      {orders.map((order: Record<string, unknown>) => (
                        <tr key={order.id as string} className="border-b border-[#1a1a1a] last:border-b-0">
                          <td className="px-4 py-3 text-white">
                            {(order.market as Record<string, unknown>)?.title as string || 'Unknown'}
                          </td>
                          <td className={`px-4 py-3 ${order.side === 'bid' ? 'text-[#22c55e]' : 'text-[#ef4444]'}`}>
                            {order.side === 'bid' ? 'Bid' : 'Ask'}
                          </td>
                          <td className="px-4 py-3 text-right text-white">{Number(order.price as number).toFixed(1)}</td>
                          <td className="px-4 py-3 text-right text-white">
                            {(order.quantity as number) - (order.filled_quantity as number)}
                          </td>
                          <td className="px-4 py-3 text-right text-[#8b949e]">
                            {new Date(order.created_at as string).toLocaleString()}
                          </td>
                          <td className="px-4 py-3 text-right">
                            <button
                              onClick={() => handleCancelOrder(order.id as string)}
                              className="text-xs text-[#ef4444] hover:text-[#f87171]"
                            >
                              Cancel
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
            )}

            {/* Trade History */}
            {tab === 'history' && (
              <div className="bg-[#0a0a0a] border border-[#1a1a1a] rounded-xl overflow-hidden">
                {trades.length === 0 ? (
                  <div className="px-4 py-12 text-center text-sm text-[#8b949e]">No trade history yet</div>
                ) : (
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="text-xs text-[#8b949e] border-b border-[#1a1a1a]">
                        <th className="text-left px-4 py-3">Market</th>
                        <th className="text-left px-4 py-3">Side</th>
                        <th className="text-right px-4 py-3">Price</th>
                        <th className="text-right px-4 py-3">Qty</th>
                        <th className="text-right px-4 py-3">Fee</th>
                        <th className="text-right px-4 py-3">Role</th>
                        <th className="text-right px-4 py-3">Time</th>
                      </tr>
                    </thead>
                    <tbody>
                      {trades.map((t: Record<string, unknown>) => (
                        <tr key={t.id as string} className="border-b border-[#1a1a1a] last:border-b-0">
                          <td className="px-4 py-3 text-white">
                            {(t.market as Record<string, unknown>)?.title as string || 'Unknown'}
                          </td>
                          <td className={`px-4 py-3 ${t.side === 'long' ? 'text-[#22c55e]' : 'text-[#ef4444]'}`}>
                            {(t.side as string)?.toUpperCase()}
                          </td>
                          <td className="px-4 py-3 text-right text-white">{Number(t.price as number).toFixed(1)}</td>
                          <td className="px-4 py-3 text-right text-white">{t.quantity as number}</td>
                          <td className="px-4 py-3 text-right text-[#8b949e]">${Number(t.fee as number).toFixed(2)}</td>
                          <td className="px-4 py-3 text-right text-[#8b949e] capitalize">{t.role as string}</td>
                          <td className="px-4 py-3 text-right text-[#8b949e]">
                            {new Date(t.created_at as string).toLocaleString()}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
            )}

            {/* Settlements */}
            {tab === 'settlements' && (
              <div className="bg-[#0a0a0a] border border-[#1a1a1a] rounded-xl overflow-hidden">
                {closedPositions.filter((p: Record<string, unknown>) => p.status === 'settled').length === 0 ? (
                  <div className="px-4 py-12 text-center text-sm text-[#8b949e]">No settlements yet</div>
                ) : (
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="text-xs text-[#8b949e] border-b border-[#1a1a1a]">
                        <th className="text-left px-4 py-3">Market</th>
                        <th className="text-left px-4 py-3">Direction</th>
                        <th className="text-right px-4 py-3">Entry</th>
                        <th className="text-right px-4 py-3">Settled At</th>
                        <th className="text-right px-4 py-3">P&L</th>
                        <th className="text-right px-4 py-3">Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {closedPositions
                        .filter((p: Record<string, unknown>) => p.status === 'settled')
                        .map((pos: Record<string, unknown>) => (
                          <tr key={pos.id as string} className="border-b border-[#1a1a1a] last:border-b-0">
                            <td className="px-4 py-3 text-white">
                              {(pos.market as Record<string, unknown>)?.title as string || 'Unknown'}
                            </td>
                            <td className={`px-4 py-3 ${pos.side === 'long' ? 'text-[#22c55e]' : 'text-[#ef4444]'}`}>
                              {(pos.side as string)?.toUpperCase()}
                            </td>
                            <td className="px-4 py-3 text-right text-white">
                              {Number(pos.avg_entry_price as number).toFixed(1)}
                            </td>
                            <td className="px-4 py-3 text-right text-white">
                              {(pos.market as Record<string, unknown>)?.settlement_value != null
                                ? Number((pos.market as Record<string, unknown>).settlement_value as number).toFixed(1)
                                : '—'}
                            </td>
                            <td className={`px-4 py-3 text-right ${Number(pos.realized_pnl as number) >= 0 ? 'text-[#22c55e]' : 'text-[#ef4444]'}`}>
                              ${Number(pos.realized_pnl as number).toFixed(2)}
                            </td>
                            <td className="px-4 py-3 text-right text-[#8b949e] capitalize">{pos.status as string}</td>
                          </tr>
                        ))}
                    </tbody>
                  </table>
                )}
              </div>
            )}
          </>
        )}
      </main>
    </>
  );
}
