import { NextRequest, NextResponse } from 'next/server';
import { getAuthenticatedUser } from '@/lib/auth/verify';
import { getServiceClient } from '@/lib/supabase/server';

const ADMIN_PRIVY_ID = process.env.ADMIN_PRIVY_ID || '';

export async function POST(req: NextRequest) {
  const user = await getAuthenticatedUser(req.headers.get('authorization'));
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  if (!ADMIN_PRIVY_ID || user.privy_id !== ADMIN_PRIVY_ID) {
    return NextResponse.json({ error: 'Forbidden', your_privy_id: user.privy_id }, { status: 403 });
  }

  const { target_wallet, amount, note } = await req.json();

  if (!target_wallet || !amount || Number(amount) <= 0) {
    return NextResponse.json({ error: 'target_wallet and amount required' }, { status: 400 });
  }

  const supabase = getServiceClient();

  // Look up the target user by wallet address
  const { data: targetUser, error: lookupErr } = await supabase
    .from('users')
    .select('id, privy_id, wallet_address, display_name')
    .ilike('wallet_address', target_wallet)
    .single();

  if (lookupErr || !targetUser) {
    return NextResponse.json({ error: 'User not found with that wallet address' }, { status: 404 });
  }

  // Credit their balance using the existing RPC
  const { error: creditErr } = await supabase.rpc('credit_deposit', {
    p_user_id: targetUser.id,
    p_amount: Number(amount),
  });

  if (creditErr) {
    return NextResponse.json({ error: creditErr.message }, { status: 500 });
  }

  // Log it in deposits table with a special tx_hash so it's traceable
  await supabase.from('deposits').insert({
    user_id: targetUser.id,
    amount: Number(amount),
    tx_hash: `admin_credit_${Date.now()}`,
    wallet_address: targetUser.wallet_address,
    status: 'confirmed',
  });

  // Fetch updated balance
  const { data: bal } = await supabase
    .from('balances')
    .select('available, total')
    .eq('user_id', targetUser.id)
    .single();

  return NextResponse.json({
    success: true,
    user: targetUser,
    credited: Number(amount),
    new_balance: bal?.available ?? 0,
    note: note || null,
  });
}
