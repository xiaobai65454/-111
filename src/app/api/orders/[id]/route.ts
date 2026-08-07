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

    const { data: existingOrder, error: fetchError } = await client
      .from('orders')
      .select('*')
      .eq('id', id)
      .maybeSingle();
    if (fetchError) throw new Error(fetchError.message);
    if (!existingOrder) return NextResponse.json({ error: 'Order not found' }, { status: 404 });

    const newStatus = body.status;
    const oldStatus = existingOrder.status;

    // Update order status
    const { data: order, error } = await client
      .from('orders')
      .update({ status: newStatus, updated_at: new Date().toISOString(), admin_remark: body.admin_remark || null })
      .eq('id', id)
      .select()
      .single();
    if (error) throw new Error(error.message);

    // When order is completed, calculate commissions
    if (newStatus === 'completed' && oldStatus !== 'completed') {
      await calculateCommissions(client, existingOrder);
    }

    return NextResponse.json({ order });
  } catch (error) {
    console.error('Update order error:', error);
    return NextResponse.json({ error: 'Failed to update order' }, { status: 500 });
  }
}

async function calculateCommissions(
  client: ReturnType<typeof getSupabaseClient>,
  order: { id: string; agent_id: string; total_amount: string }
) {
  const totalAmount = parseFloat(order.total_amount);
  let currentAgentId = order.agent_id;
  let level = 1;

  // Walk up the tree up to 3 levels
  while (currentAgentId && level <= 3) {
    // Get current agent's parent
    const { data: agent } = await client
      .from('profiles')
      .select('parent_id, level_id')
      .eq('id', currentAgentId)
      .maybeSingle();

    if (!agent?.parent_id) break;

    const parentId = agent.parent_id;

    // Get parent's level commission rate
    const { data: parentProfile } = await client
      .from('profiles')
      .select('level_id, agent_levels(commission_rate)')
      .eq('id', parentId)
      .maybeSingle();

    const commissionRate = parentProfile?.agent_levels
      ? parseFloat((parentProfile.agent_levels as unknown as { commission_rate: string })?.commission_rate || '0')
      : 0;

    if (commissionRate > 0) {
      const commissionAmount = (totalAmount * commissionRate / 100).toFixed(2);

      await client.from('commissions').insert({
        order_id: order.id,
        agent_id: parentId,
        from_agent_id: order.agent_id,
        level,
        amount: commissionAmount,
        status: 'settled',
      });

      // Update parent's balance
      await client.rpc('update_agent_balance', {
        p_agent_id: parentId,
        p_amount: commissionAmount,
      });
    }

    currentAgentId = parentId;
    level++;
  }
}
