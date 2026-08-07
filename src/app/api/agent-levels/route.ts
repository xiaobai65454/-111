import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseClient } from '@/storage/database/supabase-client';

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const client = getSupabaseClient();

    const { data, error } = await client
      .from('agent_levels')
      .select('*')
      .order('level', { ascending: true });
    if (error) throw new Error(error.message);

    return NextResponse.json({ levels: data });
  } catch (error) {
    console.error('Get levels error:', error);
    return NextResponse.json({ error: 'Failed to get levels' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const client = getSupabaseClient();

    const { data, error } = await client
      .from('agent_levels')
      .insert(body)
      .select()
      .single();
    if (error) throw new Error(error.message);

    return NextResponse.json({ level: data });
  } catch (error) {
    console.error('Create level error:', error);
    return NextResponse.json({ error: 'Failed to create level' }, { status: 500 });
  }
}
