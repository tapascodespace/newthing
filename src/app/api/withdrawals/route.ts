import { NextRequest, NextResponse } from 'next/server';
import { getAuthenticatedUser } from '@/lib/auth/verify';
import { getServiceClient } from '@/lib/supabase/server';
import { ethers } from 'ethers';

const USDC_ABI = [
  'function transfer(address to, uint256 amount) returns (bool)',
];

export async function GET(req: NextRequest) {
  const user = await getAuthenticatedUser(req.headers.get('authorization'));
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const supabase = getServiceClient();
  const { data, error } = await supabase
    .from('withdrawals')
    .select('*')
    .eq('user_id', user.id)
    .order('created_at', { ascending: false });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ withdrawals: data });
}

export async function POST(req: NextRequest) {
  const user = await getAuthenticatedUser(req.headers.get('authorization'));
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  try {
    const { amount, destination_address } = await req.json();

    if (!amount || !destination_address) {
      return NextResponse.json({ error: 'amount and destination_address required' }, { status: 400 });
    }

    if (!ethers.isAddress(destination_address)) {
      return NextResponse.json({ error: 'Invalid destination address' }, { status: 400 });
    }

    const supabase = getServiceClient();

    // Deduct from balance (atomic — will fail if insufficient)
    const { error: deductErr } = await supabase.rpc('deduct_withdrawal', {
      p_user_id: user.id,
      p_amount: Number(amount),
    });

    if (deductErr) {
      return NextResponse.json({ error: 'Insufficient balance' }, { status: 400 });
    }

    // Insert withdrawal record
    const { data: withdrawal, error: insertErr } = await supabase
      .from('withdrawals')
      .insert({
        user_id: user.id,
        amount: Number(amount),
        destination_address,
        status: 'pending',
      })
      .select()
      .single();

    if (insertErr || !withdrawal) {
      // Rollback: re-credit balance
      await supabase.rpc('credit_deposit', {
        p_user_id: user.id,
        p_amount: Number(amount),
      });
      return NextResponse.json({ error: 'Failed to create withdrawal' }, { status: 500 });
    }

    // Send USDC on-chain
    try {
      const rpcUrl = process.env.NEXT_PUBLIC_POLYGON_RPC_URL!;
      const provider = new ethers.JsonRpcProvider(rpcUrl);
      const wallet = new ethers.Wallet(process.env.EXCHANGE_WALLET_PRIVATE_KEY!, provider);
      const usdcContract = new ethers.Contract(
        process.env.NEXT_PUBLIC_USDC_CONTRACT_ADDRESS!,
        USDC_ABI,
        wallet
      );

      // Convert to 6 decimal USDC format
      const usdcAmount = ethers.parseUnits(String(amount), 6);
      const tx = await usdcContract.transfer(destination_address, usdcAmount);

      // Update withdrawal with tx hash
      await supabase
        .from('withdrawals')
        .update({ tx_hash: tx.hash, status: 'submitted' })
        .eq('id', withdrawal.id);

      // Wait for confirmation
      await tx.wait();

      await supabase
        .from('withdrawals')
        .update({ status: 'confirmed' })
        .eq('id', withdrawal.id);

      await supabase.rpc('confirm_withdrawal', { p_amount: Number(amount) });

      return NextResponse.json({ success: true, tx_hash: tx.hash });
    } catch (txError) {
      // On-chain tx failed — mark withdrawal as failed and refund
      await supabase
        .from('withdrawals')
        .update({ status: 'failed' })
        .eq('id', withdrawal.id);

      await supabase.rpc('credit_deposit', {
        p_user_id: user.id,
        p_amount: Number(amount),
      });

      const message = txError instanceof Error ? txError.message : 'Transaction failed';
      return NextResponse.json({ error: `On-chain transfer failed: ${message}` }, { status: 500 });
    }
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Withdrawal failed';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
