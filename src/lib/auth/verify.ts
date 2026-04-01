import { PrivyClient } from '@privy-io/node';
import { getServiceClient } from '@/lib/supabase/server';

const privy = new PrivyClient({
  appId: process.env.NEXT_PUBLIC_PRIVY_APP_ID!,
  appSecret: process.env.PRIVY_APP_SECRET!,
});

/**
 * Verify Privy access token and return the user's database ID.
 * Returns null if auth fails.
 */
export async function getAuthenticatedUser(authHeader: string | null): Promise<{ id: string; privy_id: string; wallet_address: string | null } | null> {
  if (!authHeader?.startsWith('Bearer ')) return null;

  try {
    const token = authHeader.replace('Bearer ', '');
    const claims = await privy.utils().auth().verifyAccessToken(token);

    const supabase = getServiceClient();
    const { data: user } = await supabase
      .from('users')
      .select('id, privy_id, wallet_address')
      .eq('privy_id', claims.user_id)
      .single();

    return user;
  } catch {
    return null;
  }
}
