import { NextResponse } from 'next/server';
import { getSupabaseClient } from '@/storage/database/supabase-client';

// GET: 获取当前代理的邀请列表
export async function GET(request: Request) {
  try {
    const token = request.headers.get('x-session');
    if (!token) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const client = await getSupabaseClient(token);
    const { data: { user } } = await client.auth.getUser();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // 获取当前用户信息
    const { data: profile } = await client
      .from('profiles')
      .select('id, name, invite_code')
      .eq('id', user.id)
      .single();

    if (!profile) {
      return NextResponse.json({ error: 'Profile not found' }, { status: 404 });
    }

    // 获取邀请列表
    const { data: invitations, error } = await client
      .from('invitations')
      .select(`
        *,
        invited_profile:invited_id(id, name, email, level_id, agent_levels(name))
      `)
      .eq('inviter_id', profile.id)
      .order('created_at', { ascending: false });

    if (error) {
      console.error('Fetch invitations error:', error);
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ invitations: invitations || [] });
  } catch (error) {
    console.error('Get invitations error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

// POST: 创建邀请链接
export async function POST(request: Request) {
  try {
    const token = request.headers.get('x-session');
    if (!token) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const client = await getSupabaseClient(token);
    const { data: { user } } = await client.auth.getUser();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // 获取当前用户信息
    const { data: profile } = await client
      .from('profiles')
      .select('id, name, invite_code')
      .eq('id', user.id)
      .single();

    if (!profile) {
      return NextResponse.json({ error: 'Profile not found' }, { status: 404 });
    }

    const body = await request.json();
    const { level_id, note } = body;

    // 验证等级是否存在
    if (level_id) {
      const { data: level } = await client
        .from('agent_levels')
        .select('id')
        .eq('id', level_id)
        .single();

      if (!level) {
        return NextResponse.json({ error: 'Invalid level' }, { status: 400 });
      }
    }

    // 创建邀请记录
    const { data: invitation, error } = await client
      .from('invitations')
      .insert({
        inviter_id: profile.id,
        invite_code: profile.invite_code,
        level_id: level_id || null,
        note: note || null,
      })
      .select()
      .single();

    if (error) {
      console.error('Create invitation error:', error);
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ invitation });
  } catch (error) {
    console.error('Create invitation error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
