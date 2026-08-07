import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseClient } from '@/storage/database/supabase-client';

export async function GET(req: NextRequest) {
  try {
    const token = req.headers.get('x-session');
    const { searchParams } = new URL(req.url);
    const page = parseInt(searchParams.get('page') || '1');
    const pageSize = parseInt(searchParams.get('pageSize') || '20');
    const status = searchParams.get('status');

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
      .from('withdrawals')
      .select('*, profiles(name, email)', { count: 'exact' })
      .order('created_at', { ascending: false })
      .range((page - 1) * pageSize, page * pageSize - 1);

    if (!isAdmin && userId) {
      query = query.eq('agent_id', userId);
    }
    if (status) query = query.eq('status', status);

    const { data, error, count } = await query;
    if (error) throw new Error(error.message);

    return NextResponse.json({ withdrawals: data, total: count });
  } catch (error) {
    console.error('Get withdrawals error:', error);
    return NextResponse.json({ error: 'Failed to get withdrawals' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const token = req.headers.get('x-session');
    if (!token) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const body = await req.json();
    const client = getSupabaseClient();

    const { data: { user }, error: authError } = await client.auth.getUser(token);
    if (authError || !user) return NextResponse.json({ error: 'Invalid token' }, { status: 401 });

    // Check balance
    const { data: profile } = await client
      .from('profiles')
      .select('balance')
      .eq('id', user.id)
      .maybeSingle();

    if (!profile || parseFloat(profile.balance) < parseFloat(body.amount)) {
      return NextResponse.json({ error: 'Insufficient balance' }, { status: 400 });
    }

    const { data, error } = await client
      .from('withdrawals')
      .insert({
        agent_id: user.id,
        amount: body.amount,
        status: 'pending',
        remark: body.remark || null,
      })
      .select()
      .single();
    if (error) throw new Error(error.message);

    // Deduct balance
    await client.rpc('update_agent_balance', {
      p_agent_id: user.id,
      p_amount: `-${body.amount}`,
    });

    return NextResponse.json({ withdrawal: data });
  } catch (error) {
    console.error('Create withdrawal error:', error);
    return NextResponse.json({ error: 'Failed to create withdrawal' }, { status: 500 });
  }
}
