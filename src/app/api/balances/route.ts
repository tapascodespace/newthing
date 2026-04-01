import { NextRequest, NextResponse } from 'next/server';
import { getAuthenticatedUser } from '@/lib/auth/verify';
import { getServiceClient } from '@/lib/supabase/server';

export async function GET(req: NextRequest) {
  const user = await getAuthenticatedUser(req.headers.get('authorization'));
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const supabase = getServiceClient();

  const { data, error } = await supabase
    .from('balances')
    .select('*')
    .eq('user_id', user.id)
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({
    available: Number(data.available),
    in_orders: Number(data.in_orders),
    in_positions: Number(data.in_positions),
    realized_pnl: Number(data.realized_pnl),
    total: Number(data.available) + Number(data.in_orders) + Number(data.in_positions),
  });
}
