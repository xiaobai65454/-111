import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseClient } from '@/storage/database/supabase-client';

export async function GET(req: NextRequest) {
  try {
    const token = req.headers.get('x-session');
    const { searchParams } = new URL(req.url);
    const page = parseInt(searchParams.get('page') || '1');
    const pageSize = parseInt(searchParams.get('pageSize') || '20');

    const client = getSupabaseClient();

    let userId: string | null = null;
    let isAdmin = false;
    if (token) {
      const { data: { user } } = await client.auth.getUser(token);
      if (user) {
        userId = user.id;
        const { data: profile } = await client.from('profiles').select('role').eq('id', user.id).maybeSingle();
        isAdmin = profile?.role === 'admin';
      }
    }

    let query = client
      .from('commissions')
      .select('*, orders(order_no), profiles(name, email)', { count: 'exact' })
      .order('created_at', { ascending: false })
      .range((page - 1) * pageSize, page * pageSize - 1);

    if (!isAdmin && userId) {
      query = query.eq('agent_id', userId);
    }

    const { data, error, count } = await query;
    if (error) throw new Error(error.message);

    return NextResponse.json({ commissions: data, total: count });
  } catch (error) {
    console.error('Get commissions error:', error);
    return NextResponse.json({ error: 'Failed to get commissions' }, { status: 500 });
  }
}
