import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseClient } from '@/storage/database/supabase-client';

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const page = parseInt(searchParams.get('page') || '1');
    const pageSize = parseInt(searchParams.get('pageSize') || '20');
    const search = searchParams.get('search');
    const parentId = searchParams.get('parent_id');

    const client = getSupabaseClient();
    let query = client
      .from('profiles')
      .select('*, agent_levels(name, level)', { count: 'exact' })
      .eq('role', 'agent')
      .order('created_at', { ascending: false })
      .range((page - 1) * pageSize, page * pageSize - 1);

    if (search) {
      query = query.or(`name.ilike.%${search}%,email.ilike.%${search}%`);
    }
    if (parentId) {
      query = query.eq('parent_id', parentId);
    }

    const { data, error, count } = await query;
    if (error) throw new Error(error.message);

    return NextResponse.json({ agents: data, total: count });
  } catch (error) {
    console.error('Get agents error:', error);
    return NextResponse.json({ error: 'Failed to get agents' }, { status: 500 });
  }
}
