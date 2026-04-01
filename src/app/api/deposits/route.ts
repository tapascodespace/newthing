import { NextRequest, NextResponse } from 'next/server';
import { getAuthenticatedUser } from '@/lib/auth/verify';
import { getServiceClient } from '@/lib/supabase/server';
import { ethers } from 'ethers';

const USDC_ABI = [
  'event Transfer(address indexed from, address indexed to, uint256 value)',
];

export async function GET(req: NextRequest) {
  const user = await getAuthenticatedUser(req.headers.get('authorization'));
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const supabase = getServiceClient();
  const { data, error } = await supabase
    .from('deposits')
    .select('*')
    .eq('user_id', user.id)
    .order('created_at', { ascending: false });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ deposits: data });
}

export async function POST(req: NextRequest) {
  const user = await getAuthenticatedUser(req.headers.get('authorization'));
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  try {
    const { amount, tx_hash, wallet_address } = await req.json();

    if (!tx_hash || !wallet_address) {
      return NextResponse.json({ error: 'tx_hash and wallet_address required' }, { status: 400 });
    }

    const supabase = getServiceClient();

    // Check if tx_hash already used
    const { data: existing } = await supabase
      .from('deposits')
      .select('id')
      .eq('tx_hash', tx_hash)
      .single();

    if (existing) {
      return NextResponse.json({ error: 'Transaction already processed' }, { status: 409 });
    }

    // Verify transaction on-chain
    const rpcUrl = process.env.NEXT_PUBLIC_POLYGON_RPC_URL!;
    const provider = new ethers.JsonRpcProvider(rpcUrl);
    const receipt = await provider.getTransactionReceipt(tx_hash);

    if (!receipt || receipt.status !== 1) {
      return NextResponse.json({ error: 'Transaction not confirmed or failed' }, { status: 400 });
    }

    // Parse USDC transfer events
    const usdcAddress = process.env.NEXT_PUBLIC_USDC_CONTRACT_ADDRESS!;
    const exchangeWallet = process.env.NEXT_PUBLIC_EXCHANGE_WALLET_ADDRESS!;
    const iface = new ethers.Interface(USDC_ABI);

    let verifiedAmount = 0;
    for (const log of receipt.logs) {
      if (log.address.toLowerCase() !== usdcAddress.toLowerCase()) continue;
      try {
        const parsed = iface.parseLog({ topics: log.topics as string[], data: log.data });
        if (
          parsed &&
          parsed.name === 'Transfer' &&
          parsed.args.to.toLowerCase() === exchangeWallet.toLowerCase()
        ) {
          // USDC has 6 decimals
          verifiedAmount += Number(ethers.formatUnits(parsed.args.value, 6));
        }
      } catch {
        continue;
      }
    }

    if (verifiedAmount <= 0) {
      return NextResponse.json({ error: 'No valid USDC transfer to exchange wallet found' }, { status: 400 });
    }

    // Use provided amount or verified amount (whichever is smaller for safety)
    const creditAmount = amount ? Math.min(Number(amount), verifiedAmount) : verifiedAmount;

    // Insert deposit record
    const { error: insertErr } = await supabase.from('deposits').insert({
      user_id: user.id,
      amount: creditAmount,
      tx_hash,
      wallet_address,
      status: 'confirmed',
    });

    if (insertErr) {
      return NextResponse.json({ error: 'Failed to record deposit' }, { status: 500 });
    }

    // Credit balance
    const { error: creditErr } = await supabase.rpc('credit_deposit', {
      p_user_id: user.id,
      p_amount: creditAmount,
    });

    if (creditErr) {
      return NextResponse.json({ error: 'Failed to credit balance' }, { status: 500 });
    }

    return NextResponse.json({ success: true, amount: creditAmount });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Deposit failed';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
