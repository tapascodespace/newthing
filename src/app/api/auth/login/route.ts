import { NextRequest, NextResponse } from 'next/server';
import { PrivyClient } from '@privy-io/node';
import { getServiceClient } from '@/lib/supabase/server';

const privy = new PrivyClient({
  appId: process.env.NEXT_PUBLIC_PRIVY_APP_ID!,
  appSecret: process.env.PRIVY_APP_SECRET!,
});

export async function POST(req: NextRequest) {
  try {
    const authHeader = req.headers.get('authorization');
    if (!authHeader?.startsWith('Bearer ')) {
      return NextResponse.json({ error: 'Missing auth token' }, { status: 401 });
    }

    const token = authHeader.replace('Bearer ', '');
    const verifiedClaims = await privy.utils().auth().verifyAccessToken(token);
    const privyId = verifiedClaims.user_id;

    // Get the full user object from Privy
    const privyUser = await privy.users()._get(privyId);

    // Find wallet address — check embedded wallet first, then any wallet
    const allAccounts = privyUser.linked_accounts ?? [];
    const walletAccount =
      allAccounts.find(
        (a) => a.type === 'wallet' &&
               'wallet_client_type' in a &&
               (a as { wallet_client_type: string }).wallet_client_type === 'privy'
      ) ??
      allAccounts.find((a) => a.type === 'wallet');
    const wallet = walletAccount && 'address' in walletAccount
      ? (walletAccount as { address: string }).address
      : null;

    // Find display name from Google account
    const googleAccount = privyUser.linked_accounts?.find(
      (a) => a.type === 'google_oauth'
    );
    const displayName = googleAccount && 'name' in googleAccount
      ? (googleAccount as { name: string }).name
      : null;

    const supabase = getServiceClient();

    // Upsert user
    const { data: user, error: userError } = await supabase
      .from('users')
      .upsert(
        {
          privy_id: privyId,
          wallet_address: wallet,
          display_name: displayName,
          updated_at: new Date().toISOString(),
        },
        { onConflict: 'privy_id' }
      )
      .select()
      .single();

    if (userError) {
      console.error('User upsert error:', userError);
      return NextResponse.json({ error: 'Failed to upsert user' }, { status: 500 });
    }

    // Ensure balance row exists
    const { error: balanceError } = await supabase
      .from('balances')
      .upsert(
        { user_id: user.id },
        { onConflict: 'user_id' }
      );

    if (balanceError) {
      console.error('Balance upsert error:', balanceError);
    }

    return NextResponse.json({ user });
  } catch (error) {
    console.error('Auth error:', error);
    return NextResponse.json({ error: 'Authentication failed' }, { status: 401 });
  }
}
