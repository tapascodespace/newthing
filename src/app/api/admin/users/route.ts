import { NextRequest, NextResponse } from 'next/server';
import { getAuthenticatedUser } from '@/lib/auth/verify';
import { getServiceClient } from '@/lib/supabase/server';

export async function GET(req: NextRequest) {
  const user = await getAuthenticatedUser(req.headers.get('authorization'));
  if (!user) {
    console.log('[ADMIN] Auth failed — no user returned');
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const adminId = process.env.ADMIN_PRIVY_ID || '';
  console.log('[ADMIN] user.privy_id:', JSON.stringify(user.privy_id));
  console.log('[ADMIN] ADMIN_PRIVY_ID:', JSON.stringify(adminId));
  console.log('[ADMIN] match:', user.privy_id === adminId);

  if (!adminId || user.privy_id !== adminId) {
    return NextResponse.json({ error: 'Forbidden', your_privy_id: user.privy_id }, { status: 403 });
  }

  const supabase = getServiceClient();

  // Get users
  const { data: users, error: usersErr } = await supabase
    .from('users')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(50);

  if (usersErr) {
    console.error('[ADMIN] Users query error:', usersErr);
    return NextResponse.json({ error: usersErr.message }, { status: 500 });
  }

  // Get balances separately and merge
  const userIds = (users || []).map(u => u.id);
  const { data: balances } = await supabase
    .from('balances')
    .select('user_id, available, in_orders, in_positions, realized_pnl')
    .in('user_id', userIds.length > 0 ? userIds : ['none']);

  const balMap = new Map((balances || []).map(b => [b.user_id, b]));
  const merged = (users || []).map(u => ({
    ...u,
    balances: balMap.has(u.id) ? [balMap.get(u.id)] : [],
  }));

  return NextResponse.json({ users: merged });
}
