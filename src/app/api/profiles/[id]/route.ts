import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseClient } from '@/storage/database/supabase-client';

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const client = getSupabaseClient();

    const { data: profile, error } = await client
      .from('profiles')
      .select('*, agent_levels(name, level, commission_rate)')
      .eq('id', id)
      .maybeSingle();
    if (error) throw new Error(error.message);

    return NextResponse.json({ profile });
  } catch (error) {
    console.error('Get profile by id error:', error);
    return NextResponse.json({ error: 'Failed to get profile' }, { status: 500 });
  }
}
