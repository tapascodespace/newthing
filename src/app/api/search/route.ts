import { NextRequest, NextResponse } from 'next/server';
import { getServiceClient } from '@/lib/supabase/server';

export async function GET(req: NextRequest) {
  const supabase = getServiceClient();
  const q = new URL(req.url).searchParams.get('q')?.trim();

  if (!q || q.length < 1) {
    return NextResponse.json({ results: [] });
  }

  // Search market_groups by name (company name + ticker)
  const { data, error } = await supabase
    .from('market_groups')
    .select(`
      id,
      name,
      slug,
      subcategory:subcategories!inner(
        name,
        category:categories!inner(name, slug)
      ),
      markets(
        id,
        title,
        short_title,
        period_label,
        ticker,
        value_prefix,
        value_unit
      )
    `)
    .ilike('name', `%${q}%`)
    .order('name')
    .limit(8);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ results: data });
}
