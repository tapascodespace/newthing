import { NextRequest, NextResponse } from 'next/server';
import { getAuthenticatedUser } from '@/lib/auth/verify';
import { getServiceClient } from '@/lib/supabase/server';

const ADMIN_PRIVY_ID = process.env.ADMIN_PRIVY_ID || '';

export async function POST(req: NextRequest) {
  const user = await getAuthenticatedUser(req.headers.get('authorization'));
  if (!user || user.privy_id !== ADMIN_PRIVY_ID) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  const { name, category_id, parent_group_id } = await req.json();

  if (!name || !category_id) {
    return NextResponse.json({ error: 'name and category_id required' }, { status: 400 });
  }

  const supabase = getServiceClient();
  const slug = name.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '');

  // If parent_group_id is provided, this is a leaf under a group
  // Otherwise, check if this should be a group or a leaf
  const isLeaf = !!parent_group_id;

  const { data, error } = await supabase
    .from('subcategories')
    .insert({
      category_id,
      name,
      slug,
      is_group: !isLeaf,
      parent_group_id: parent_group_id || null,
      sort_order: 0,
    })
    .select()
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ subcategory: data });
}
