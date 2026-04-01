import { NextRequest, NextResponse } from 'next/server';
import { getAuthenticatedUser } from '@/lib/auth/verify';
import { getServiceClient } from '@/lib/supabase/server';

const ADMIN_PRIVY_ID = process.env.ADMIN_PRIVY_ID || '';

export async function GET(req: NextRequest) {
  const user = await getAuthenticatedUser(req.headers.get('authorization'));
  if (!user || user.privy_id !== ADMIN_PRIVY_ID) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  const supabase = getServiceClient();

  const { data: categories } = await supabase
    .from('categories')
    .select('id, name, slug')
    .order('sort_order');

  const { data: subcategories } = await supabase
    .from('subcategories')
    .select('id, name, slug, category_id, is_group, parent_group_id')
    .order('sort_order');

  return NextResponse.json({ categories, subcategories });
}

export async function POST(req: NextRequest) {
  const user = await getAuthenticatedUser(req.headers.get('authorization'));
  if (!user || user.privy_id !== ADMIN_PRIVY_ID) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  const body = await req.json();
  const {
    name,
    ticker,
    subcategory_id,
    metric,
    value_prefix,
    value_unit,
    years,        // Company mode: [{ year: 2026, min: 120, max: 180 }]
    contracts,    // Sports mode:  [{ label: "Point Margin", min: -20, max: 20 }]
    game_date,    // Sports mode:  ISO datetime string
  } = body;

  const isSportsMode = !!contracts?.length;

  if (!name || !ticker || !subcategory_id) {
    return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
  }

  if (!isSportsMode && (!metric || !years?.length)) {
    return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
  }

  const supabase = getServiceClient();

  if (isSportsMode) {
    // === SPORTS MODE ===
    const slug = `${ticker.toLowerCase().replace(/\s+/g, '-')}`;

    const { data: existing } = await supabase
      .from('market_groups')
      .select('id')
      .eq('slug', slug)
      .single();

    if (existing) {
      return NextResponse.json({ error: `Market group "${slug}" already exists` }, { status: 409 });
    }

    // Create market group (no metric suffix for sports)
    const { data: group, error: groupErr } = await supabase
      .from('market_groups')
      .insert({
        name: `${name} (${ticker})`,
        slug,
        subcategory_id,
        sort_order: 0,
      })
      .select()
      .single();

    if (groupErr) return NextResponse.json({ error: groupErr.message }, { status: 500 });

    // Create a market for each metric/contract
    const markets = contracts.map((c: { label: string; min: number; max: number }, i: number) => {
      const metricSlug = c.label.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '');
      return {
        subcategory_id,
        market_group_id: group.id,
        title: `${name} ${c.label}`,
        short_title: `${ticker} ${c.label}`,
        slug: `${slug}-${metricSlug}`,
        period_label: c.label,
        min_value: c.min,
        max_value: c.max,
        multiplier: 0.01,
        tick_size: 0.5,
        value_prefix: value_prefix || '',
        value_unit: value_unit || '',
        settlement_date: game_date ? new Date(game_date).toISOString() : null,
        settlement_date_estimate: null,
        status: 'active',
        sort_order: i,
      };
    });

    const { data: createdMarkets, error: mkErr } = await supabase
      .from('markets')
      .insert(markets)
      .select();

    if (mkErr) return NextResponse.json({ error: mkErr.message }, { status: 500 });

    return NextResponse.json({ group, markets: createdMarkets });

  } else {
    // === COMPANY MODE (existing behavior) ===
    const slug = `${ticker.toLowerCase()}-${metric.toLowerCase().replace(/\s+/g, '-')}`;

    const { data: existing } = await supabase
      .from('market_groups')
      .select('id')
      .eq('slug', slug)
      .single();

    if (existing) {
      return NextResponse.json({ error: `Market group "${slug}" already exists` }, { status: 409 });
    }

    const { data: group, error: groupErr } = await supabase
      .from('market_groups')
      .insert({
        name: `${name} (${ticker}) ${metric}`,
        slug,
        subcategory_id,
        sort_order: 0,
      })
      .select()
      .single();

    if (groupErr) return NextResponse.json({ error: groupErr.message }, { status: 500 });

    const markets = years.map((y: { year: number; min: number; max: number }) => ({
      subcategory_id,
      market_group_id: group.id,
      title: `${name} FY ${y.year} ${metric}`,
      short_title: `${ticker} FY ${y.year}`,
      slug: `${slug}-fy${y.year}`,
      period_label: `FY ${y.year}`,
      min_value: y.min,
      max_value: y.max,
      multiplier: 0.01,
      tick_size: 1,
      value_prefix: value_prefix || '$',
      value_unit: value_unit || 'B',
      settlement_date_estimate: `Late Feb ${y.year + 1}`,
      status: 'active',
      sort_order: y.year,
    }));

    const { data: createdMarkets, error: mkErr } = await supabase
      .from('markets')
      .insert(markets)
      .select();

    if (mkErr) return NextResponse.json({ error: mkErr.message }, { status: 500 });

    return NextResponse.json({ group, markets: createdMarkets });
  }
}
