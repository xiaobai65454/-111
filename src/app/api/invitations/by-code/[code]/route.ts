import { NextResponse } from 'next/server';
import { getSupabaseClient } from '@/storage/database/supabase-client';

export async function GET(
  request: Request,
  { params }: { params: Promise<{ code: string }> }
) {
  try {
    const { code } = await params;
    
    // 使用服务角色查询，无需认证
    const supabaseUrl = process.env.COZE_SUPABASE_URL;
    const serviceKey = process.env.COZE_SUPABASE_SERVICE_ROLE_KEY;
    
    if (!supabaseUrl || !serviceKey) {
      return NextResponse.json({ error: 'Server configuration error' }, { status: 500 });
    }

    const { createClient } = await import('@supabase/supabase-js');
    const supabase = createClient(supabaseUrl, serviceKey);

    // 查找最新的邀请记录（按邀请码）
    const { data: invitation, error } = await supabase
      .from('invitations')
      .select(`
        *,
        inviter:inviter_id(id, name, invite_code)
      `)
      .eq('invite_code', code)
      .order('created_at', { ascending: false })
      .limit(1)
      .single();

    if (error || !invitation) {
      return NextResponse.json({ error: 'Invitation not found' }, { status: 404 });
    }

    // 获取等级信息
    let levelName = null;
    if (invitation.level_id) {
      const { data: level } = await supabase
        .from('agent_levels')
        .select('name')
        .eq('id', invitation.level_id)
        .single();
      levelName = level?.name || null;
    }

    return NextResponse.json({
      invitation: {
        inviter_id: invitation.inviter_id,
        inviter_name: invitation.inviter?.name,
        level_id: invitation.level_id,
        level_name: levelName,
        note: invitation.note,
      }
    });
  } catch (error) {
    console.error('Get invitation by code error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
