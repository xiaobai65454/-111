import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseClient } from '@/storage/database/supabase-client';

export async function GET(request: NextRequest) {
  try {
    const supabase = getSupabaseClient();
    const { searchParams } = new URL(request.url);
    const status = searchParams.get('status');

    let query = supabase.from('lucky_numbers').select('*').order('created_at', { ascending: false });

    if (status && status !== 'all') {
      query = query.eq('status', status);
    }

    const { data, error } = await query;

    if (error) throw error;

    return NextResponse.json({ data });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const supabase = getSupabaseClient();
    const body = await request.json();

    const { data: existing } = await supabase
      .from('lucky_numbers')
      .select('id')
      .eq('number', body.number)
      .single();

    if (existing) {
      return NextResponse.json({ error: '该号码已存在' }, { status: 400 });
    }

    const { data, error } = await supabase
      .from('lucky_numbers')
      .insert({
        number: body.number,
        pattern: body.pattern || null,
        level: body.level || 'pretty',
        price: parseFloat(body.price) || 0,
        operator: body.operator || null,
        status: 'available',
      })
      .select()
      .single();

    if (error) throw error;

    return NextResponse.json({ data });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}