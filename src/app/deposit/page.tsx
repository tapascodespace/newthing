'use client';

import { useState, useEffect } from 'react';
import Navbar from '@/components/layout/navbar';
import { useAuth } from '@/hooks/use-auth';
import { useApi } from '@/hooks/use-api';
import { usePrivy, useWallets } from '@privy-io/react-auth';
import { ethers } from 'ethers';

const USDC_ABI = [
  'function approve(address spender, uint256 amount) returns (bool)',
  'function transfer(address to, uint256 amount) returns (bool)',
  'function balanceOf(address account) view returns (uint256)',
];

export default function DepositPage() {
  const { authenticated, login, walletAddress } = useAuth();
  const { exportWallet } = usePrivy();
  const { wallets } = useWallets();
  const { apiFetch } = useApi();

  const [tab, setTab] = useState<'deposit' | 'withdraw'>('deposit');
  const [amount, setAmount] = useState('');
  const [withdrawAddress, setWithdrawAddress] = useState('');
  const [balance, setBalance] = useState({ available: 0, in_orders: 0, in_positions: 0, total: 0 });
  const [deposits, setDeposits] = useState<Record<string, unknown>[]>([]);
  const [withdrawals, setWithdrawals] = useState<Record<string, unknown>[]>([]);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [walletUsdcBalance, setWalletUsdcBalance] = useState<string | null>(null);
  const [balanceLoading, setBalanceLoading] = useState(false);
  const [copied, setCopied] = useState(false);

  const exchangeWallet = process.env.NEXT_PUBLIC_EXCHANGE_WALLET_ADDRESS || '';

  // Fetch on-chain USDC balance via server-side API (avoids CORS + public RPC issues)
  const fetchWalletBalance = async (address: string) => {
    try {
      setBalanceLoading(true);
      const res = await fetch(`/api/wallet-balance?address=${address}`);
      if (!res.ok) throw new Error('API error');
      const data = await res.json();
      setWalletUsdcBalance(data.usdc ?? '—');
    } catch (e) {
      console.error('fetchWalletBalance error:', e);
      setWalletUsdcBalance('—');
    } finally {
      setBalanceLoading(false);
    }
  };

  useEffect(() => {
    if (!authenticated) return;
    Promise.all([
      apiFetch('/api/balances'),
      apiFetch('/api/deposits'),
      apiFetch('/api/withdrawals'),
    ]).then(([bal, dep, wth]) => {
      setBalance(bal);
      setDeposits(dep.deposits || []);
      setWithdrawals(wth.withdrawals || []);
    });
  }, [authenticated, apiFetch]);

  useEffect(() => {
    if (walletAddress) fetchWalletBalance(walletAddress);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [walletAddress]);

  const handleDeposit = async () => {
    if (!amount || Number(amount) <= 0) return;
    setLoading(true);
    setMessage(null);

    try {
      // Use Privy embedded wallet directly
      const embeddedWallet = wallets.find(w => w.walletClientType === 'privy');
      if (!embeddedWallet) throw new Error('No embedded wallet found. Please log in again.');

      const provider = await embeddedWallet.getEthereumProvider();
      const ethersProvider = new ethers.BrowserProvider(provider);
      const signer = await ethersProvider.getSigner();

      const usdcAddress = process.env.NEXT_PUBLIC_USDC_CONTRACT_ADDRESS!;
      const usdc = new ethers.Contract(usdcAddress, USDC_ABI, signer);

      // Transfer USDC to exchange wallet
      const usdcAmount = ethers.parseUnits(amount, 6);
      const tx = await usdc.transfer(exchangeWallet, usdcAmount);
      await tx.wait();

      // Report to backend
      await apiFetch('/api/deposits', {
        method: 'POST',
        body: JSON.stringify({
          amount: Number(amount),
          tx_hash: tx.hash,
          wallet_address: walletAddress,
        }),
      });

      setMessage({ type: 'success', text: `Deposited $${amount} USDC successfully!` });
      setAmount('');

      // Refresh balances
      const [bal, dep] = await Promise.all([
        apiFetch('/api/balances'),
        apiFetch('/api/deposits'),
      ]);
      setBalance(bal);
      setDeposits(dep.deposits || []);
      if (walletAddress) fetchWalletBalance(walletAddress);
    } catch (err) {
      setMessage({ type: 'error', text: err instanceof Error ? err.message : 'Deposit failed' });
    } finally {
      setLoading(false);
    }
  };

  const handleWithdraw = async () => {
    if (!amount || Number(amount) <= 0) return;
    setLoading(true);
    setMessage(null);

    try {
      const dest = withdrawAddress || walletAddress;
      if (!dest) throw new Error('No destination address');

      const result = await apiFetch('/api/withdrawals', {
        method: 'POST',
        body: JSON.stringify({
          amount: Number(amount),
          destination_address: dest,
        }),
      });

      setMessage({ type: 'success', text: `Withdrawal submitted! TX: ${result.tx_hash}` });
      setAmount('');

      const [bal, wth] = await Promise.all([
        apiFetch('/api/balances'),
        apiFetch('/api/withdrawals'),
      ]);
      setBalance(bal);
      setWithdrawals(wth.withdrawals || []);
    } catch (err) {
      setMessage({ type: 'error', text: err instanceof Error ? err.message : 'Withdrawal failed' });
    } finally {
      setLoading(false);
    }
  };

  if (!authenticated) {
    return (
      <>
        <Navbar />
        <main className="flex-1 flex items-center justify-center">
          <div className="text-center">
            <h1 className="text-xl font-bold text-white mb-2">Deposit / Withdraw</h1>
            <p className="text-[#8b949e] mb-4">Log in to manage your funds.</p>
            <button onClick={login} className="px-6 py-2 bg-white text-black font-medium rounded-lg">
              Log In
            </button>
          </div>
        </main>
      </>
    );
  }

  return (
    <>
      <Navbar />
      <main className="flex-1 px-4 py-6 max-w-xl mx-auto w-full">
        {/* Balance display */}
        <div className="grid grid-cols-2 gap-3 mb-6">
          {/* Wallet (on-chain) */}
          <div className="bg-[#0a0a0a] border border-[#1a1a1a] rounded-xl p-5 text-center">
            <div className="text-xs text-[#8b949e] mb-1">Wallet Balance</div>
            <div className="text-2xl font-bold text-white">
              {balanceLoading ? (
                <span className="inline-block w-16 h-7 bg-[#111111] rounded animate-pulse" />
              ) : (
                `$${walletUsdcBalance ?? '—'}`
              )}
            </div>
            <div className="text-xs text-[#8b949e] mt-1">USDC on Polygon</div>
            <button
              onClick={() => walletAddress && fetchWalletBalance(walletAddress)}
              className="mt-2 text-[10px] text-[#f59e0b] hover:text-[#60a5fa] transition-colors"
            >
              ↻ Refresh
            </button>
          </div>

          {/* Exchange (internal) */}
          <div className="bg-[#0a0a0a] border border-[#1a1a1a] rounded-xl p-5 text-center">
            <div className="text-xs text-[#8b949e] mb-1">Exchange Balance</div>
            <div className="text-2xl font-bold text-white">${balance.available.toFixed(2)}</div>
            <div className="text-xs text-[#8b949e] mt-1">Available to trade</div>
            <div className="text-[10px] text-[#8b949e] mt-1">
              +${balance.in_orders.toFixed(2)} in orders
            </div>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex mb-6 bg-[#0a0a0a] rounded-lg p-1 border border-[#1a1a1a]">
          <button
            onClick={() => { setTab('deposit'); setMessage(null); }}
            className={`flex-1 py-2 text-sm font-medium rounded-md transition-colors ${
              tab === 'deposit' ? 'bg-[#111111] text-white' : 'text-[#8b949e] hover:text-white'
            }`}
          >
            Deposit
          </button>
          <button
            onClick={() => { setTab('withdraw'); setMessage(null); }}
            className={`flex-1 py-2 text-sm font-medium rounded-md transition-colors ${
              tab === 'withdraw' ? 'bg-[#111111] text-white' : 'text-[#8b949e] hover:text-white'
            }`}
          >
            Withdraw
          </button>
        </div>

        {/* Deposit */}
        {tab === 'deposit' && (
          <div className="bg-[#0a0a0a] border border-[#1a1a1a] rounded-xl p-6">
            <div className="mb-4">
              <div className="text-xs text-[#8b949e] mb-1">Your wallet</div>
              <div className="text-sm text-white font-mono bg-[#000000] px-3 py-2 rounded-lg break-all">
                {walletAddress || 'No wallet connected'}
              </div>
              {walletAddress && (
                <div className="flex gap-2 mt-2">
                  <button
                    onClick={() => {
                      navigator.clipboard.writeText(walletAddress);
                      setCopied(true);
                      setTimeout(() => setCopied(false), 2000);
                    }}
                    className="flex-1 flex items-center justify-center gap-2 py-2 bg-[#111111] hover:bg-[#243044] border border-[#1a1a1a] rounded-lg text-sm text-[#8b949e] hover:text-white transition-colors"
                  >
                    {copied ? (
                      <>
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="text-[#22c55e]"><polyline points="20 6 9 17 4 12"/></svg>
                        <span className="text-[#22c55e]">Copied!</span>
                      </>
                    ) : (
                      <>
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>
                        Copy address
                      </>
                    )}
                  </button>
                  <button
                    onClick={() => exportWallet()}
                    className="flex-1 flex items-center justify-center gap-2 py-2 bg-[#111111] hover:bg-[#243044] border border-[#1a1a1a] rounded-lg text-sm text-[#8b949e] hover:text-white transition-colors"
                  >
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>
                    Export wallet
                  </button>
                </div>
              )}
            </div>

            <div className="mb-4">
              <div className="text-xs text-[#8b949e] mb-1">Exchange wallet (send USDC here)</div>
              <div className="text-sm text-white font-mono bg-[#000000] px-3 py-2 rounded-lg break-all">
                {exchangeWallet || 'Not configured'}
              </div>
            </div>

            <div className="mb-4">
              <label className="text-xs text-[#8b949e] mb-1 block">Amount (USDC)</label>
              <div className="relative">
                <input
                  type="number"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  placeholder="0.00"
                  className="w-full px-3 py-2 bg-[#000000] border border-[#1a1a1a] rounded-lg text-white text-sm placeholder:text-[#8b949e] focus:outline-none focus:border-[#1a1a1a] [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                />
                {walletUsdcBalance && walletUsdcBalance !== '—' && (
                  <button
                    onClick={() => setAmount(walletUsdcBalance)}
                    className="absolute right-2 top-1/2 -translate-y-1/2 text-xs text-[#f59e0b] hover:text-[#60a5fa]"
                  >
                    Max
                  </button>
                )}
              </div>
              {walletUsdcBalance && walletUsdcBalance !== '—' && (
                <div className="text-xs text-[#8b949e] mt-1">Wallet: ${walletUsdcBalance} available</div>
              )}
            </div>

            <div className="flex items-center gap-2 mb-4 text-xs text-[#8b949e]">
              <div className="w-5 h-5 rounded-full bg-[#8247e5] flex items-center justify-center text-white text-[8px] font-bold">P</div>
              Polygon Network
            </div>

            <button
              onClick={handleDeposit}
              disabled={loading || !amount}
              className="w-full py-3 bg-[#D4A017] text-black font-bold rounded-xl hover:bg-[#B8891A] transition-colors disabled:opacity-50"
            >
              {loading ? 'Processing...' : 'Deposit'}
            </button>
          </div>
        )}

        {/* Withdraw */}
        {tab === 'withdraw' && (
          <div className="bg-[#0a0a0a] border border-[#1a1a1a] rounded-xl p-6">
            <div className="mb-4">
              <label className="text-xs text-[#8b949e] mb-1 block">Amount (USDC)</label>
              <div className="relative">
                <input
                  type="number"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  placeholder="0.00"
                  className="w-full px-3 py-2 bg-[#000000] border border-[#1a1a1a] rounded-lg text-white text-sm placeholder:text-[#8b949e] focus:outline-none focus:border-[#1a1a1a] [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                />
                <button
                  onClick={() => setAmount(balance.available.toFixed(2))}
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-xs text-[#f59e0b] hover:text-[#60a5fa]"
                >
                  Max
                </button>
              </div>
              <div className="text-xs text-[#8b949e] mt-1">Max: ${balance.available.toFixed(2)}</div>
            </div>

            <div className="mb-4">
              <label className="text-xs text-[#8b949e] mb-1 block">Destination address</label>
              <input
                type="text"
                value={withdrawAddress}
                onChange={(e) => setWithdrawAddress(e.target.value)}
                placeholder={walletAddress || '0x...'}
                className="w-full px-3 py-2 bg-[#000000] border border-[#1a1a1a] rounded-lg text-white text-sm font-mono placeholder:text-[#8b949e] focus:outline-none focus:border-[#1a1a1a]"
              />
              <div className="text-xs text-[#8b949e] mt-1">Leave empty to withdraw to your connected wallet</div>
            </div>

            <div className="text-xs text-[#8b949e] mb-4">
              Usually under 30 seconds on Polygon
            </div>

            <button
              onClick={handleWithdraw}
              disabled={loading || !amount || Number(amount) > balance.available}
              className="w-full py-3 bg-[#D4A017] text-black font-bold rounded-xl hover:bg-[#B8891A] transition-colors disabled:opacity-50"
            >
              {loading ? 'Processing...' : 'Withdraw'}
            </button>
          </div>
        )}

        {/* Message */}
        {message && (
          <div className={`mt-4 p-3 rounded-lg text-sm ${
            message.type === 'success' ? 'bg-[#22c55e]/10 text-[#22c55e]' : 'bg-[#ef4444]/10 text-[#ef4444]'
          }`}>
            {message.text}
          </div>
        )}

        {/* History */}
        <div className="mt-6 bg-[#0a0a0a] border border-[#1a1a1a] rounded-xl overflow-hidden">
          <div className="px-4 py-3 border-b border-[#1a1a1a]">
            <h3 className="text-sm font-semibold text-white">
              {tab === 'deposit' ? 'Deposit' : 'Withdrawal'} History
            </h3>
          </div>
          {(tab === 'deposit' ? deposits : withdrawals).length === 0 ? (
            <div className="px-4 py-8 text-center text-sm text-[#8b949e]">
              No {tab === 'deposit' ? 'deposits' : 'withdrawals'} yet
            </div>
          ) : (
            <div className="divide-y divide-[#1a1a1a]">
              {(tab === 'deposit' ? deposits : withdrawals).map((item: Record<string, unknown>) => (
                <div key={item.id as string} className="flex items-center justify-between px-4 py-3 text-xs">
                  <span className="text-white">${Number(item.amount).toFixed(2)}</span>
                  <span className={`capitalize ${
                    item.status === 'confirmed' ? 'text-[#22c55e]' :
                    item.status === 'failed' ? 'text-[#ef4444]' : 'text-[#8b949e]'
                  }`}>
                    {item.status as string}
                  </span>
                  <span className="text-[#8b949e]">{new Date(item.created_at as string).toLocaleString()}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </main>
    </>
  );
}
