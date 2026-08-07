import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseClient } from '@/storage/database/supabase-client';

export async function PUT(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await req.json();
    const client = getSupabaseClient();

    const { data: existing, error: fetchError } = await client
      .from('withdrawals')
      .select('*')
      .eq('id', id)
      .maybeSingle();
    if (fetchError) throw new Error(fetchError.message);
    if (!existing) return NextResponse.json({ error: 'Withdrawal not found' }, { status: 404 });

    const { data, error } = await client
      .from('withdrawals')
      .update({
        status: body.status,
        admin_remark: body.admin_remark || null,
        updated_at: new Date().toISOString(),
      })
      .eq('id', id)
      .select()
      .single();
    if (error) throw new Error(error.message);

    // If rejected, refund the balance
    if (body.status === 'rejected' && existing.status === 'pending') {
      await client.rpc('update_agent_balance', {
        p_agent_id: existing.agent_id,
        p_amount: existing.amount,
      });
    }

    return NextResponse.json({ withdrawal: data });
  } catch (error) {
    console.error('Update withdrawal error:', error);
    return NextResponse.json({ error: 'Failed to update withdrawal' }, { status: 500 });
  }
}
