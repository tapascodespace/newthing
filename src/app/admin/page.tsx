'use client';

import { useState, useEffect, useCallback } from 'react';
import Navbar from '@/components/layout/navbar';
import { useAuth } from '@/hooks/use-auth';
import { useApi } from '@/hooks/use-api';
import { usePrivy } from '@privy-io/react-auth';

interface UserRow {
  id: string;
  privy_id: string;
  wallet_address: string;
  email?: string;
  created_at: string;
  balances?: { available: number; in_orders: number; in_positions: number; realized_pnl: number }[];
}

interface Category {
  id: string;
  name: string;
  slug: string;
}

interface Subcategory {
  id: string;
  name: string;
  slug: string;
  category_id: string;
  is_group: boolean;
  parent_group_id: string | null;
}

interface MarketRow {
  id: string;
  title: string;
  short_title: string;
  period_label: string;
  min_value: number;
  max_value: number;
  description: string | null;
  settlement_date: string | null;
  settlement_date_estimate: string | null;
  status: string;
  market_group_id: string;
  group_name: string;
}

type AdminTab = 'users' | 'markets' | 'add-company';

export default function AdminPage() {
  const { authenticated, login, walletAddress } = useAuth();
  const { apiFetch } = useApi();
  const { getAccessToken, user: privyUser } = usePrivy();

  const [tab, setTab] = useState<AdminTab>('users');
  const [authorized, setAuthorized] = useState<boolean | null>(null);
  const myPrivyId = privyUser?.id ?? null;

  // === Users tab ===
  const [users, setUsers] = useState<UserRow[]>([]);
  const [usersLoading, setUsersLoading] = useState(false);
  const [targetWallet, setTargetWallet] = useState('');
  const [creditAmount, setCreditAmount] = useState('');
  const [note, setNote] = useState('');
  const [creditLoading, setCreditLoading] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // === Markets tab ===
  const [markets, setMarkets] = useState<MarketRow[]>([]);
  const [marketsLoading, setMarketsLoading] = useState(false);
  const [editingMarket, setEditingMarket] = useState<MarketRow | null>(null);
  const [editForm, setEditForm] = useState<Partial<MarketRow>>({});
  const [editSaving, setEditSaving] = useState(false);
  const [marketSearch, setMarketSearch] = useState('');
  const [settleValue, setSettleValue] = useState('');
  const [settleSource, setSettleSource] = useState('');
  const [settleLoading, setSettleLoading] = useState(false);

  // === Add Company tab ===
  const [categories, setCategories] = useState<Category[]>([]);
  const [subcategories, setSubcategories] = useState<Subcategory[]>([]);
  const [companyName, setCompanyName] = useState('');
  const [companyTicker, setCompanyTicker] = useState('');
  const [selectedSubcategory, setSelectedSubcategory] = useState('');
  const [metricType, setMetricType] = useState('Revenue');
  const [valuePrefix, setValuePrefix] = useState('$');
  const [valueUnit, setValueUnit] = useState('B');
  const [yearRows, setYearRows] = useState([
    { year: 2026, min: '', max: '' },
    { year: 2027, min: '', max: '' },
    { year: 2028, min: '', max: '' },
  ]);
  const [addLoading, setAddLoading] = useState(false);

  // === Sports mode ===
  const [metricRows, setMetricRows] = useState([{ metric: '', min: '', max: '' }]);
  const [gameDate, setGameDate] = useState('');

  // === Add Subcategory ===
  const [showAddSub, setShowAddSub] = useState(false);
  const [newSubName, setNewSubName] = useState('');
  const [newSubCategoryId, setNewSubCategoryId] = useState('');
  const [newSubParentId, setNewSubParentId] = useState('');
  const [addSubLoading, setAddSubLoading] = useState(false);

  // Detect if selected subcategory belongs to Sports category
  const selectedSub = subcategories.find(s => s.id === selectedSubcategory);
  const selectedCat = selectedSub ? categories.find(c => c.id === selectedSub.category_id) : null;
  const isSportsMode = selectedCat?.slug === 'sports';

  // --- Auth check + load users ---
  const loadUsers = useCallback(async () => {
    setUsersLoading(true);
    try {
      const token = await getAccessToken();
      const res = await fetch('/api/admin/users', {
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      });
      const data = await res.json();
      if (res.status === 403 || res.status === 401) {
        setAuthorized(false);
      } else {
        setAuthorized(true);
        setUsers(data.users || []);
      }
    } catch {
      setAuthorized(false);
    } finally {
      setUsersLoading(false);
    }
  }, [getAccessToken]);

  useEffect(() => {
    if (authenticated) loadUsers();
  }, [authenticated, loadUsers]);

  // --- Load markets ---
  const loadMarkets = useCallback(async () => {
    setMarketsLoading(true);
    try {
      const token = await getAccessToken();
      const res = await fetch('/api/markets', {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      const allMarkets: MarketRow[] = [];
      for (const group of data.market_groups || []) {
        for (const m of group.markets || []) {
          allMarkets.push({ ...m, group_name: group.name });
        }
      }
      setMarkets(allMarkets);
    } catch {
      // ignore
    } finally {
      setMarketsLoading(false);
    }
  }, [getAccessToken]);

  // --- Load categories for add company ---
  const loadCategories = useCallback(async () => {
    try {
      const data = await apiFetch('/api/admin/companies');
      setCategories(data.categories || []);
      setSubcategories(data.subcategories || []);
    } catch {
      // ignore
    }
  }, [apiFetch]);

  useEffect(() => {
    if (authorized && tab === 'markets' && markets.length === 0) loadMarkets();
    if (authorized && tab === 'add-company' && categories.length === 0) loadCategories();
  }, [authorized, tab, markets.length, categories.length, loadMarkets, loadCategories]);

  // --- Handlers ---
  const handleCredit = async () => {
    if (!targetWallet || !creditAmount) return;
    setCreditLoading(true);
    setMessage(null);
    try {
      const result = await apiFetch('/api/admin/credit-balance', {
        method: 'POST',
        body: JSON.stringify({ target_wallet: targetWallet, amount: Number(creditAmount), note }),
      });
      setMessage({
        type: 'success',
        text: `Credited $${creditAmount} to ${result.user.email || targetWallet.slice(0, 10) + '...'} — new balance: $${result.new_balance.toFixed(2)}`,
      });
      setTargetWallet('');
      setCreditAmount('');
      setNote('');
      loadUsers();
    } catch (e) {
      setMessage({ type: 'error', text: e instanceof Error ? e.message : 'Failed' });
    } finally {
      setCreditLoading(false);
    }
  };

  const startEdit = (m: MarketRow) => {
    setEditingMarket(m);
    setEditForm({
      min_value: m.min_value,
      max_value: m.max_value,
      description: m.description || '',
      settlement_date_estimate: m.settlement_date_estimate || '',
      status: m.status,
    });
  };

  const handleSaveMarket = async () => {
    if (!editingMarket) return;
    setEditSaving(true);
    try {
      await apiFetch(`/api/admin/markets/${editingMarket.id}`, {
        method: 'PATCH',
        body: JSON.stringify({
          ...editForm,
          min_value: editForm.min_value != null ? Number(editForm.min_value) : undefined,
          max_value: editForm.max_value != null ? Number(editForm.max_value) : undefined,
        }),
      });
      setEditingMarket(null);
      loadMarkets();
      setMessage({ type: 'success', text: `Updated ${editingMarket.short_title}` });
    } catch (e) {
      setMessage({ type: 'error', text: e instanceof Error ? e.message : 'Failed' });
    } finally {
      setEditSaving(false);
    }
  };

  const handleSettle = async () => {
    if (!editingMarket || !settleValue) return;
    setSettleLoading(true);
    try {
      const token = await getAccessToken();
      const res = await fetch('/api/admin/settle', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          market_id: editingMarket.id,
          settlement_value: Number(settleValue),
          source: settleSource || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Settlement failed');
      setEditingMarket(null);
      setSettleValue('');
      setSettleSource('');
      loadMarkets();
      setMessage({ type: 'success', text: `Settled! ${data.settled_positions} positions paid out, ${data.cancelled_orders} orders cancelled.` });
    } catch (e) {
      setMessage({ type: 'error', text: e instanceof Error ? e.message : 'Settlement failed' });
    } finally {
      setSettleLoading(false);
    }
  };

  const handleAddCompany = async () => {
    if (!companyName || !companyTicker || !selectedSubcategory) return;

    if (isSportsMode) {
      const validMetrics = metricRows.filter(r => r.metric && r.min && r.max);
      if (validMetrics.length === 0) {
        setMessage({ type: 'error', text: 'Add at least one metric with min/max values' });
        return;
      }
      setAddLoading(true);
      setMessage(null);
      try {
        const result = await apiFetch('/api/admin/companies', {
          method: 'POST',
          body: JSON.stringify({
            name: companyName,
            ticker: companyTicker.toUpperCase(),
            subcategory_id: selectedSubcategory,
            metric: 'Game Stats',
            value_prefix: valuePrefix,
            value_unit: valueUnit,
            contracts: validMetrics.map(r => ({ label: r.metric, min: Number(r.min), max: Number(r.max) })),
            game_date: gameDate || null,
          }),
        });
        setMessage({ type: 'success', text: `Created ${result.group.name} with ${result.markets.length} markets` });
        setCompanyName('');
        setCompanyTicker('');
        setMetricRows([{ metric: '', min: '', max: '' }]);
        setGameDate('');
      } catch (e) {
        setMessage({ type: 'error', text: e instanceof Error ? e.message : 'Failed' });
      } finally {
        setAddLoading(false);
      }
    } else {
      const validYears = yearRows.filter(y => y.min && y.max);
      if (validYears.length === 0) {
        setMessage({ type: 'error', text: 'Add at least one year with min/max values' });
        return;
      }
      setAddLoading(true);
      setMessage(null);
      try {
        const result = await apiFetch('/api/admin/companies', {
          method: 'POST',
          body: JSON.stringify({
            name: companyName,
            ticker: companyTicker.toUpperCase(),
            subcategory_id: selectedSubcategory,
            metric: metricType,
            value_prefix: valuePrefix,
            value_unit: valueUnit,
            years: validYears.map(y => ({ year: y.year, min: Number(y.min), max: Number(y.max) })),
          }),
        });
        setMessage({ type: 'success', text: `Created ${result.group.name} with ${result.markets.length} markets` });
        setCompanyName('');
        setCompanyTicker('');
        setMetricType('Revenue');
        setYearRows([
          { year: 2026, min: '', max: '' },
          { year: 2027, min: '', max: '' },
          { year: 2028, min: '', max: '' },
        ]);
      } catch (e) {
        setMessage({ type: 'error', text: e instanceof Error ? e.message : 'Failed' });
      } finally {
        setAddLoading(false);
      }
    }
  };

  const handleAddSubcategory = async () => {
    if (!newSubName || !newSubCategoryId) return;
    setAddSubLoading(true);
    setMessage(null);
    try {
      await apiFetch('/api/admin/subcategories', {
        method: 'POST',
        body: JSON.stringify({
          name: newSubName,
          category_id: newSubCategoryId,
          parent_group_id: newSubParentId || null,
        }),
      });
      setMessage({ type: 'success', text: `Created subcategory "${newSubName}"` });
      setNewSubName('');
      setNewSubParentId('');
      setShowAddSub(false);
      loadCategories(); // Refresh the dropdown
    } catch (e) {
      setMessage({ type: 'error', text: e instanceof Error ? e.message : 'Failed to create subcategory' });
    } finally {
      setAddSubLoading(false);
    }
  };

  const filteredMarkets = marketSearch
    ? markets.filter(m => {
        const q = marketSearch.toLowerCase();
        return m.title.toLowerCase().includes(q) ||
          m.short_title.toLowerCase().includes(q) ||
          m.group_name.toLowerCase().includes(q);
      })
    : markets;

  // Group subcategories by category for the dropdown
  const leafSubs = subcategories.filter(s => !s.is_group);

  // --- Render ---
  if (!authenticated) {
    return (
      <>
        <Navbar />
        <main className="flex-1 flex items-center justify-center">
          <div className="text-center">
            <p className="text-[#8b949e] mb-4">Log in to access the admin panel.</p>
            <button onClick={login} className="px-6 py-2 bg-white text-black font-medium rounded-lg">Log In</button>
          </div>
        </main>
      </>
    );
  }

  if (authorized === false) {
    return (
      <>
        <Navbar />
        <main className="flex-1 flex items-center justify-center">
          <div className="text-center">
            <div className="text-4xl mb-4">🚫</div>
            <h1 className="text-xl font-bold text-white mb-2">Not Authorized</h1>
            <p className="text-[#8b949e] text-sm mb-3">Your account is not an admin.</p>
            {myPrivyId && (
              <div className="bg-[#161b22] border border-[#30363d] rounded-lg p-3 text-left mb-3">
                <p className="text-xs text-[#8b949e] mb-1">Your Privy ID — add this to <code className="text-[#3B82F6]">.env.local</code>:</p>
                <p className="font-mono text-xs text-white break-all">{myPrivyId}</p>
              </div>
            )}
            <p className="text-[#8b949e] text-xs">Set <code className="text-[#3B82F6]">ADMIN_PRIVY_ID=your-id-above</code> in .env.local, then restart.</p>
          </div>
        </main>
      </>
    );
  }

  return (
    <>
      <Navbar />
      <main className="flex-1 px-4 py-6 max-w-5xl mx-auto w-full">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-xl font-bold text-white">Admin Panel</h1>
            <p className="text-xs text-[#8b949e] mt-1">Manage users, markets, and companies.</p>
          </div>
          <div className="text-xs text-[#8b949e] font-mono bg-[#161b22] border border-[#30363d] px-3 py-1 rounded-lg">
            {walletAddress?.slice(0, 6)}...{walletAddress?.slice(-4)}
          </div>
        </div>

        {/* Tabs */}
        <div className="flex gap-1 mb-6 bg-[#161b22] rounded-lg p-1 border border-[#30363d]">
          {([
            { key: 'users', label: 'Users & Balances' },
            { key: 'markets', label: 'Edit Markets' },
            { key: 'add-company', label: 'Add Company / Metric' },
          ] as { key: AdminTab; label: string }[]).map(t => (
            <button
              key={t.key}
              onClick={() => { setTab(t.key); setMessage(null); }}
              className={`flex-1 py-2 text-sm font-medium rounded-md transition-colors ${
                tab === t.key ? 'bg-[#1c2333] text-white' : 'text-[#8b949e] hover:text-white'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* Message */}
        {message && (
          <div className={`mb-4 p-3 rounded-lg text-sm ${message.type === 'success' ? 'bg-[#22c55e]/10 text-[#22c55e]' : 'bg-[#ef4444]/10 text-[#ef4444]'}`}>
            {message.text}
          </div>
        )}

        {/* ====== USERS TAB ====== */}
        {tab === 'users' && (
          <>
            {/* Credit form */}
            <div className="bg-[#161b22] border border-[#30363d] rounded-xl p-6 mb-6">
              <h2 className="text-sm font-semibold text-white mb-4">Credit Balance</h2>
              <div className="grid grid-cols-1 gap-3 md:grid-cols-3 mb-3">
                <div className="md:col-span-2">
                  <label className="text-xs text-[#8b949e] mb-1 block">Wallet address</label>
                  <input type="text" value={targetWallet} onChange={e => setTargetWallet(e.target.value)} placeholder="0x..."
                    className="w-full px-3 py-2 bg-[#0d1117] border border-[#30363d] rounded-lg text-white text-sm font-mono placeholder:text-[#8b949e] focus:outline-none focus:border-[#3B82F6]" />
                </div>
                <div>
                  <label className="text-xs text-[#8b949e] mb-1 block">Amount (USDC)</label>
                  <input type="number" value={creditAmount} onChange={e => setCreditAmount(e.target.value)} placeholder="100"
                    className="w-full px-3 py-2 bg-[#0d1117] border border-[#30363d] rounded-lg text-white text-sm placeholder:text-[#8b949e] focus:outline-none focus:border-[#3B82F6] [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none" />
                </div>
              </div>
              <div className="mb-4">
                <label className="text-xs text-[#8b949e] mb-1 block">Note (optional)</label>
                <input type="text" value={note} onChange={e => setNote(e.target.value)} placeholder="e.g. test credit"
                  className="w-full px-3 py-2 bg-[#0d1117] border border-[#30363d] rounded-lg text-white text-sm placeholder:text-[#8b949e] focus:outline-none focus:border-[#3B82F6]" />
              </div>
              <button onClick={handleCredit} disabled={creditLoading || !targetWallet || !creditAmount}
                className="px-6 py-2 bg-[#3B82F6] hover:bg-[#2563EB] text-white text-sm font-semibold rounded-lg transition-colors disabled:opacity-50">
                {creditLoading ? 'Crediting...' : 'Credit Balance'}
              </button>
            </div>

            {/* Users table */}
            <div className="bg-[#161b22] border border-[#30363d] rounded-xl overflow-hidden">
              <div className="px-4 py-3 border-b border-[#30363d] flex items-center justify-between">
                <h2 className="text-sm font-semibold text-white">All Users ({users.length})</h2>
                <button onClick={loadUsers} className="text-xs text-[#3B82F6] hover:text-[#60a5fa]">↻ Refresh</button>
              </div>
              {usersLoading ? (
                <div className="p-8 text-center text-sm text-[#8b949e]">Loading...</div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-xs">
                    <thead>
                      <tr className="border-b border-[#30363d] text-[#8b949e]">
                        <th className="text-left px-4 py-2 font-medium">Email</th>
                        <th className="text-left px-4 py-2 font-medium">Wallet</th>
                        <th className="text-right px-4 py-2 font-medium">Available</th>
                        <th className="text-right px-4 py-2 font-medium">In Orders</th>
                        <th className="text-right px-4 py-2 font-medium">Total</th>
                        <th className="text-right px-4 py-2 font-medium">Joined</th>
                        <th className="px-4 py-2"></th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#30363d]">
                      {users.map(u => {
                        const bal = u.balances?.[0];
                        return (
                          <tr key={u.id} className="hover:bg-[#1c2333] transition-colors">
                            <td className="px-4 py-3 text-[#8b949e]">{u.email || '—'}</td>
                            <td className="px-4 py-3 font-mono text-white">{u.wallet_address ? `${u.wallet_address.slice(0, 6)}...${u.wallet_address.slice(-4)}` : '—'}</td>
                            <td className="px-4 py-3 text-right text-[#22c55e] font-medium">${(bal?.available ?? 0).toFixed(2)}</td>
                            <td className="px-4 py-3 text-right text-[#8b949e]">${(bal?.in_orders ?? 0).toFixed(2)}</td>
                            <td className="px-4 py-3 text-right text-white">${((bal?.available ?? 0) + (bal?.in_orders ?? 0) + (bal?.in_positions ?? 0)).toFixed(2)}</td>
                            <td className="px-4 py-3 text-right text-[#8b949e]">{new Date(u.created_at).toLocaleDateString()}</td>
                            <td className="px-4 py-3 text-right">
                              {u.wallet_address && (
                                <button onClick={() => { setTargetWallet(u.wallet_address); window.scrollTo({ top: 0, behavior: 'smooth' }); }}
                                  className="text-[#3B82F6] hover:text-[#60a5fa] transition-colors">Credit →</button>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                  {users.length === 0 && <div className="p-8 text-center text-sm text-[#8b949e]">No users yet</div>}
                </div>
              )}
            </div>
          </>
        )}

        {/* ====== MARKETS TAB ====== */}
        {tab === 'markets' && (
          <>
            {/* Edit modal */}
            {editingMarket && (
              <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60" onClick={() => setEditingMarket(null)}>
                <div className="bg-[#161b22] border border-[#30363d] rounded-xl p-6 w-full max-w-md" onClick={e => e.stopPropagation()}>
                  <h3 className="text-sm font-semibold text-white mb-4">Edit: {editingMarket.short_title}</h3>
                  <div className="grid grid-cols-2 gap-3 mb-3">
                    <div>
                      <label className="text-xs text-[#8b949e] mb-1 block">Min Value</label>
                      <input type="text" inputMode="numeric" value={editForm.min_value ?? ''} onChange={e => setEditForm(f => ({ ...f, min_value: e.target.value as unknown as number }))}
                        className="w-full px-3 py-2 bg-[#0d1117] border border-[#30363d] rounded-lg text-white text-sm focus:outline-none focus:border-[#3B82F6]" />
                    </div>
                    <div>
                      <label className="text-xs text-[#8b949e] mb-1 block">Max Value</label>
                      <input type="text" inputMode="numeric" value={editForm.max_value ?? ''} onChange={e => setEditForm(f => ({ ...f, max_value: e.target.value as unknown as number }))}
                        className="w-full px-3 py-2 bg-[#0d1117] border border-[#30363d] rounded-lg text-white text-sm focus:outline-none focus:border-[#3B82F6] [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none" />
                    </div>
                  </div>
                  <div className="mb-3">
                    <label className="text-xs text-[#8b949e] mb-1 block">Description</label>
                    <textarea value={editForm.description ?? ''} onChange={e => setEditForm(f => ({ ...f, description: e.target.value }))} rows={3}
                      className="w-full px-3 py-2 bg-[#0d1117] border border-[#30363d] rounded-lg text-white text-sm focus:outline-none focus:border-[#3B82F6] resize-none" />
                  </div>
                  <div className="mb-3">
                    <label className="text-xs text-[#8b949e] mb-1 block">Settlement Estimate</label>
                    <input type="text" value={editForm.settlement_date_estimate ?? ''} onChange={e => setEditForm(f => ({ ...f, settlement_date_estimate: e.target.value }))}
                      className="w-full px-3 py-2 bg-[#0d1117] border border-[#30363d] rounded-lg text-white text-sm focus:outline-none focus:border-[#3B82F6]" />
                  </div>
                  <div className="mb-4">
                    <label className="text-xs text-[#8b949e] mb-1 block">Status</label>
                    <select value={editForm.status ?? 'open'} onChange={e => setEditForm(f => ({ ...f, status: e.target.value }))}
                      className="w-full px-3 py-2 bg-[#0d1117] border border-[#30363d] rounded-lg text-white text-sm focus:outline-none focus:border-[#3B82F6]">
                      <option value="open">Open</option>
                      <option value="closed">Closed</option>
                      <option value="settled">Settled</option>
                    </select>
                  </div>
                  {/* Settle section */}
                  {editingMarket.status !== 'settled' && (
                    <div className="mb-4 p-3 bg-[#0d1117] border border-[#30363d] rounded-lg">
                      <label className="text-xs text-[#f59e0b] font-semibold mb-2 block">Settle Market</label>
                      <div className="grid grid-cols-2 gap-2 mb-2">
                        <div>
                          <label className="text-xs text-[#8b949e] mb-1 block">Settlement Value</label>
                          <input type="text" inputMode="numeric" value={settleValue} onChange={e => setSettleValue(e.target.value)}
                            placeholder="e.g. 5 or -8"
                            className="w-full px-3 py-2 bg-[#161b22] border border-[#30363d] rounded-lg text-white text-sm focus:outline-none focus:border-[#1a1a1a]" />
                        </div>
                        <div>
                          <label className="text-xs text-[#8b949e] mb-1 block">Source (optional)</label>
                          <input type="text" value={settleSource} onChange={e => setSettleSource(e.target.value)}
                            placeholder="e.g. Illinois 75 - UConn 70"
                            className="w-full px-3 py-2 bg-[#161b22] border border-[#30363d] rounded-lg text-white text-sm focus:outline-none focus:border-[#1a1a1a]" />
                        </div>
                      </div>
                      <button onClick={handleSettle} disabled={settleLoading || !settleValue}
                        className="w-full py-2 bg-[#f59e0b] hover:bg-[#d97706] text-black text-sm font-semibold rounded-lg disabled:opacity-50">
                        {settleLoading ? 'Settling...' : 'Settle & Pay Out'}
                      </button>
                    </div>
                  )}

                  <div className="flex gap-3">
                    <button onClick={handleSaveMarket} disabled={editSaving}
                      className="flex-1 py-2 bg-[#3B82F6] hover:bg-[#2563EB] text-white text-sm font-semibold rounded-lg disabled:opacity-50">
                      {editSaving ? 'Saving...' : 'Save Changes'}
                    </button>
                    <button onClick={() => setEditingMarket(null)} className="px-4 py-2 text-[#8b949e] hover:text-white text-sm rounded-lg border border-[#30363d]">Cancel</button>
                  </div>
                </div>
              </div>
            )}

            {/* Search + table */}
            <div className="bg-[#161b22] border border-[#30363d] rounded-xl overflow-hidden">
              <div className="px-4 py-3 border-b border-[#30363d] flex items-center gap-3">
                <h2 className="text-sm font-semibold text-white shrink-0">All Markets ({filteredMarkets.length})</h2>
                <input type="text" value={marketSearch} onChange={e => setMarketSearch(e.target.value)} placeholder="Search markets..."
                  className="flex-1 px-3 py-1.5 bg-[#0d1117] border border-[#30363d] rounded-lg text-white text-xs placeholder:text-[#8b949e] focus:outline-none focus:border-[#3B82F6]" />
                <button onClick={loadMarkets} className="text-xs text-[#3B82F6] hover:text-[#60a5fa] shrink-0">↻ Refresh</button>
              </div>
              {marketsLoading ? (
                <div className="p-8 text-center text-sm text-[#8b949e]">Loading...</div>
              ) : (
                <div className="overflow-x-auto max-h-[600px] overflow-y-auto">
                  <table className="w-full text-xs">
                    <thead className="sticky top-0 bg-[#161b22]">
                      <tr className="border-b border-[#30363d] text-[#8b949e]">
                        <th className="text-left px-4 py-2 font-medium">Market</th>
                        <th className="text-left px-4 py-2 font-medium">Period</th>
                        <th className="text-right px-4 py-2 font-medium">Min</th>
                        <th className="text-right px-4 py-2 font-medium">Max</th>
                        <th className="text-left px-4 py-2 font-medium">Status</th>
                        <th className="px-4 py-2"></th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#30363d]">
                      {filteredMarkets.map(m => (
                        <tr key={m.id} className="hover:bg-[#1c2333] transition-colors">
                          <td className="px-4 py-3 text-white">{m.group_name}</td>
                          <td className="px-4 py-3 text-[#8b949e]">{m.period_label}</td>
                          <td className="px-4 py-3 text-right text-white">{m.min_value}</td>
                          <td className="px-4 py-3 text-right text-white">{m.max_value}</td>
                          <td className="px-4 py-3">
                            <span className={`px-2 py-0.5 rounded text-[10px] font-medium ${
                              m.status === 'open' ? 'bg-[#22c55e]/15 text-[#22c55e]' :
                              m.status === 'settled' ? 'bg-[#3B82F6]/15 text-[#3B82F6]' :
                              'bg-[#8b949e]/15 text-[#8b949e]'
                            }`}>{m.status}</span>
                          </td>
                          <td className="px-4 py-3 text-right">
                            <button onClick={() => startEdit(m)} className="text-[#3B82F6] hover:text-[#60a5fa]">Edit</button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  {filteredMarkets.length === 0 && <div className="p-8 text-center text-sm text-[#8b949e]">No markets found</div>}
                </div>
              )}
            </div>
          </>
        )}

        {/* ====== ADD COMPANY TAB ====== */}
        {tab === 'add-company' && (
          <>
          {/* Add Subcategory section */}
          <div className="bg-[#161b22] border border-[#30363d] rounded-xl overflow-hidden mb-6">
            <button
              onClick={() => setShowAddSub(!showAddSub)}
              className="w-full px-6 py-3 flex items-center justify-between text-sm font-medium text-[#8b949e] hover:text-white transition-colors"
            >
              <span>+ Add Subcategory</span>
              <svg className={`w-4 h-4 transition-transform ${showAddSub ? 'rotate-180' : ''}`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
              </svg>
            </button>
            {showAddSub && (
              <div className="px-6 pb-4 space-y-3">
                <p className="text-xs text-[#8b949e]">Create a new subcategory (e.g. Cricket under Sports, or IPL under Cricket).</p>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  <div>
                    <label className="text-xs text-[#8b949e] mb-1 block">Category</label>
                    <select value={newSubCategoryId} onChange={e => { setNewSubCategoryId(e.target.value); setNewSubParentId(''); }}
                      className="w-full px-3 py-2 bg-[#0d1117] border border-[#30363d] rounded-lg text-white text-sm focus:outline-none focus:border-[#3B82F6]">
                      <option value="">Select category...</option>
                      {categories.map(c => (
                        <option key={c.id} value={c.id}>{c.name}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="text-xs text-[#8b949e] mb-1 block">Parent group (optional)</label>
                    <select value={newSubParentId} onChange={e => setNewSubParentId(e.target.value)}
                      className="w-full px-3 py-2 bg-[#0d1117] border border-[#30363d] rounded-lg text-white text-sm focus:outline-none focus:border-[#3B82F6]">
                      <option value="">None (top-level)</option>
                      {subcategories.filter(s => s.is_group && s.category_id === newSubCategoryId).map(s => (
                        <option key={s.id} value={s.id}>{s.name}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="text-xs text-[#8b949e] mb-1 block">Name</label>
                    <input type="text" value={newSubName} onChange={e => setNewSubName(e.target.value)}
                      placeholder="e.g. Cricket, IPL, NFL"
                      className="w-full px-3 py-2 bg-[#0d1117] border border-[#30363d] rounded-lg text-white text-sm placeholder:text-[#8b949e] focus:outline-none focus:border-[#3B82F6]" />
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <button onClick={handleAddSubcategory} disabled={addSubLoading || !newSubName || !newSubCategoryId}
                    className="px-4 py-2 bg-[#3B82F6] hover:bg-[#2563EB] text-white text-sm font-semibold rounded-lg transition-colors disabled:opacity-50">
                    {addSubLoading ? 'Creating...' : 'Create Subcategory'}
                  </button>
                  <span className="text-xs text-[#8b949e]">
                    {newSubParentId ? 'Will be a leaf under the selected group' : 'Will be a group (can contain sub-items)'}
                  </span>
                </div>
              </div>
            )}
          </div>

          <div className="bg-[#161b22] border border-[#30363d] rounded-xl p-6">
            <h2 className="text-sm font-semibold text-white mb-1">
              {isSportsMode ? 'Add Sports Event' : 'Add Company or Metric'}
            </h2>
            <p className="text-xs text-[#8b949e] mb-4">
              {isSportsMode
                ? 'Creates a market group with contracts for each metric. Select a game date for settlement.'
                : 'Creates a market group with contracts for each year. Use this to add a new company or add a new metric (e.g. EBITDA, EPS) for an existing company.'}
            </p>

            {/* Row 1: Name + Code/Ticker */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
              <div>
                <label className="text-xs text-[#8b949e] mb-1 block">{isSportsMode ? 'Event Name' : 'Company Name'}</label>
                <input type="text" value={companyName} onChange={e => setCompanyName(e.target.value)}
                  placeholder={isSportsMode ? 'e.g. Illinois vs UConn' : 'e.g. NVIDIA'}
                  className="w-full px-3 py-2 bg-[#0d1117] border border-[#30363d] rounded-lg text-white text-sm placeholder:text-[#8b949e] focus:outline-none focus:border-[#3B82F6]" />
              </div>
              <div>
                <label className="text-xs text-[#8b949e] mb-1 block">{isSportsMode ? 'Event Code' : 'Ticker'}</label>
                <input type="text" value={companyTicker} onChange={e => setCompanyTicker(e.target.value.toUpperCase())}
                  placeholder={isSportsMode ? 'e.g. ILL-UCONN' : 'e.g. NVDA'}
                  className="w-full px-3 py-2 bg-[#0d1117] border border-[#30363d] rounded-lg text-white text-sm font-mono placeholder:text-[#8b949e] focus:outline-none focus:border-[#3B82F6]" />
              </div>
            </div>

            {/* Row 2: Category + (Metric Type or Game Date) + Prefix/Unit */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
              <div>
                <label className="text-xs text-[#8b949e] mb-1 block">Category / Subcategory</label>
                <select value={selectedSubcategory} onChange={e => {
                  setSelectedSubcategory(e.target.value);
                  // Auto-set defaults when switching to/from sports
                  const sub = subcategories.find(s => s.id === e.target.value);
                  const cat = sub ? categories.find(c => c.id === sub.category_id) : null;
                  if (cat?.slug === 'sports') {
                    setValuePrefix('');
                    setValueUnit('');
                  } else {
                    setValuePrefix('$');
                    setValueUnit('B');
                  }
                }}
                  className="w-full px-3 py-2 bg-[#0d1117] border border-[#30363d] rounded-lg text-white text-sm focus:outline-none focus:border-[#3B82F6]">
                  <option value="">Select...</option>
                  {categories.map(cat => (
                    <optgroup key={cat.id} label={cat.name}>
                      {leafSubs.filter(s => s.category_id === cat.id).map(s => (
                        <option key={s.id} value={s.id}>{s.name}</option>
                      ))}
                    </optgroup>
                  ))}
                </select>
              </div>
              {isSportsMode ? (
                <div>
                  <label className="text-xs text-[#8b949e] mb-1 block">Game Date & Time</label>
                  <input type="datetime-local" value={gameDate} onChange={e => setGameDate(e.target.value)}
                    className="w-full px-3 py-2 bg-[#0d1117] border border-[#30363d] rounded-lg text-white text-sm focus:outline-none focus:border-[#3B82F6]" />
                </div>
              ) : (
                <div>
                  <label className="text-xs text-[#8b949e] mb-1 block">Metric Type</label>
                  <input
                    type="text"
                    list="metric-suggestions"
                    value={metricType}
                    onChange={e => setMetricType(e.target.value)}
                    placeholder="e.g. Revenue"
                    className="w-full px-3 py-2 bg-[#0d1117] border border-[#30363d] rounded-lg text-white text-sm focus:outline-none focus:border-[#3B82F6]"
                  />
                  <datalist id="metric-suggestions">
                    <option value="Revenue" />
                    <option value="EBITDA" />
                    <option value="EPS" />
                    <option value="Net Income" />
                    <option value="Gross Profit" />
                    <option value="Segment Revenue" />
                    <option value="Free Cash Flow" />
                  </datalist>
                </div>
              )}
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-xs text-[#8b949e] mb-1 block">Prefix</label>
                  <input type="text" value={valuePrefix} onChange={e => setValuePrefix(e.target.value)}
                    placeholder={isSportsMode ? '' : '$'}
                    className="w-full px-3 py-2 bg-[#0d1117] border border-[#30363d] rounded-lg text-white text-sm focus:outline-none focus:border-[#3B82F6]" />
                </div>
                <div>
                  <label className="text-xs text-[#8b949e] mb-1 block">Unit</label>
                  <select value={valueUnit} onChange={e => setValueUnit(e.target.value)}
                    className="w-full px-3 py-2 bg-[#0d1117] border border-[#30363d] rounded-lg text-white text-sm focus:outline-none focus:border-[#3B82F6]">
                    <option value="B">B (Billions)</option>
                    <option value="M">M (Millions)</option>
                    <option value="">None</option>
                    <option value="pts">pts (Points)</option>
                  </select>
                </div>
              </div>
            </div>

            {/* Sports: Metric rows */}
            {isSportsMode ? (
              <div className="mb-4">
                <div className="flex items-center justify-between mb-2">
                  <label className="text-xs text-[#8b949e]">Contracts (Metrics)</label>
                  <button onClick={() => setMetricRows(r => [...r, { metric: '', min: '', max: '' }])}
                    className="text-xs text-[#3B82F6] hover:text-[#60a5fa]">+ Add Metric</button>
                </div>
                <div className="space-y-2">
                  {metricRows.map((row, i) => (
                    <div key={i} className="grid grid-cols-[1fr_1fr_1fr_32px] gap-2 items-center">
                      <input type="text" value={row.metric}
                        onChange={e => setMetricRows(r => r.map((v, j) => j === i ? { ...v, metric: e.target.value } : v))}
                        placeholder="e.g. Point Margin"
                        list="sport-metric-suggestions"
                        className="px-3 py-2 bg-[#0d1117] border border-[#30363d] rounded-lg text-white text-sm placeholder:text-[#8b949e] focus:outline-none focus:border-[#3B82F6]" />
                      <input type="number" value={row.min}
                        onChange={e => setMetricRows(r => r.map((v, j) => j === i ? { ...v, min: e.target.value } : v))}
                        placeholder="Min"
                        className="px-3 py-2 bg-[#0d1117] border border-[#30363d] rounded-lg text-white text-sm placeholder:text-[#8b949e] focus:outline-none focus:border-[#3B82F6] [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none" />
                      <input type="number" value={row.max}
                        onChange={e => setMetricRows(r => r.map((v, j) => j === i ? { ...v, max: e.target.value } : v))}
                        placeholder="Max"
                        className="px-3 py-2 bg-[#0d1117] border border-[#30363d] rounded-lg text-white text-sm placeholder:text-[#8b949e] focus:outline-none focus:border-[#3B82F6] [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none" />
                      {metricRows.length > 1 && (
                        <button onClick={() => setMetricRows(r => r.filter((_, j) => j !== i))} className="text-[#ef4444] hover:text-[#f87171] text-lg">×</button>
                      )}
                    </div>
                  ))}
                </div>
                <datalist id="sport-metric-suggestions">
                  <option value="Point Margin" />
                  <option value="Total Points" />
                  <option value="Total 3-Pointers" />
                  <option value="Total Rebounds" />
                  <option value="Total Assists" />
                  <option value="1st Half Total" />
                </datalist>
              </div>
            ) : (
              /* Company: Year rows */
              <div className="mb-4">
                <div className="flex items-center justify-between mb-2">
                  <label className="text-xs text-[#8b949e]">Contract Years</label>
                  <button onClick={() => setYearRows(r => [...r, { year: (r[r.length - 1]?.year || 2025) + 1, min: '', max: '' }])}
                    className="text-xs text-[#3B82F6] hover:text-[#60a5fa]">+ Add Year</button>
                </div>
                <div className="space-y-2">
                  {yearRows.map((row, i) => (
                    <div key={i} className="grid grid-cols-[80px_1fr_1fr_32px] gap-2 items-center">
                      <input type="number" value={row.year} onChange={e => setYearRows(r => r.map((v, j) => j === i ? { ...v, year: Number(e.target.value) } : v))}
                        className="px-2 py-2 bg-[#0d1117] border border-[#30363d] rounded-lg text-white text-sm text-center focus:outline-none focus:border-[#3B82F6] [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none" />
                      <input type="number" value={row.min} onChange={e => setYearRows(r => r.map((v, j) => j === i ? { ...v, min: e.target.value } : v))} placeholder="Min"
                        className="px-3 py-2 bg-[#0d1117] border border-[#30363d] rounded-lg text-white text-sm placeholder:text-[#8b949e] focus:outline-none focus:border-[#3B82F6] [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none" />
                      <input type="number" value={row.max} onChange={e => setYearRows(r => r.map((v, j) => j === i ? { ...v, max: e.target.value } : v))} placeholder="Max"
                        className="px-3 py-2 bg-[#0d1117] border border-[#30363d] rounded-lg text-white text-sm placeholder:text-[#8b949e] focus:outline-none focus:border-[#3B82F6] [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none" />
                      {yearRows.length > 1 && (
                        <button onClick={() => setYearRows(r => r.filter((_, j) => j !== i))} className="text-[#ef4444] hover:text-[#f87171] text-lg">×</button>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            <button onClick={handleAddCompany} disabled={addLoading || !companyName || !companyTicker || !selectedSubcategory}
              className="px-6 py-2 bg-[#22c55e] hover:bg-[#16a34a] text-white text-sm font-semibold rounded-lg transition-colors disabled:opacity-50">
              {addLoading ? 'Creating...' : isSportsMode ? 'Create Event Markets' : 'Create Markets'}
            </button>
          </div>
          </>
        )}
      </main>
    </>
  );
}
