import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseClient } from '@/storage/database/supabase-client';

export async function GET(request: NextRequest) {
  try {
    const supabase = getSupabaseClient();
    const { data, error } = await supabase
      .from('system_config')
      .select('*')
      .order('config_key');

    if (error) throw error;

    return NextResponse.json({ data });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function PUT(request: NextRequest) {
  try {
    const supabase = getSupabaseClient();
    const body = await request.json();
    const { key, value } = body;

    const { data: existing } = await supabase
      .from('system_config')
      .select('id')
      .eq('config_key', key)
      .single();

    let result;
    if (existing) {
      result = await supabase
        .from('system_config')
        .update({ config_value: value, updated_at: new Date().toISOString() })
        .eq('config_key', key);
    } else {
      result = await supabase
        .from('system_config')
        .insert({ config_key: key, config_value: value });
    }

    if (result.error) throw result.error;

    return NextResponse.json({ success: true });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}