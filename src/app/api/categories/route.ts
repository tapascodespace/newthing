import { NextResponse } from 'next/server';
import { getServiceClient } from '@/lib/supabase/server';

export async function GET() {
  const supabase = getServiceClient();

  const { data, error } = await supabase
    .from('categories')
    .select(`
      *,
      subcategories(*)
    `)
    .order('sort_order');

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ categories: data });
}
