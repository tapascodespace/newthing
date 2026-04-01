import { NextRequest, NextResponse } from 'next/server';
import { getServiceClient } from '@/lib/supabase/server';

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ slug: string }> }
) {
  const { slug } = await params;
  const supabase = getServiceClient();

  const { data: category, error } = await supabase
    .from('categories')
    .select(`
      *,
      subcategories(
        *,
        market_groups(
          id,
          markets(id)
        )
      )
    `)
    .eq('slug', slug)
    .single();

  if (error || !category) {
    return NextResponse.json({ error: 'Category not found' }, { status: 404 });
  }

  // Add market counts to subcategories
  const subcategoriesWithCounts = (category.subcategories || []).map((sub: {
    market_groups: { markets: { id: string }[] }[];
    [key: string]: unknown;
  }) => ({
    ...sub,
    market_count: (sub.market_groups || []).reduce(
      (sum: number, mg: { markets: { id: string }[] }) => sum + (mg.markets?.length || 0),
      0
    ),
  }));

  return NextResponse.json({
    ...category,
    subcategories: subcategoriesWithCounts,
  });
}
