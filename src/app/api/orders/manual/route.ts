import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseClient } from '@/storage/database/supabase-client';

// POST /api/orders/manual - 手动报单
export async function POST(req: NextRequest) {
  try {
    const token = req.headers.get('x-session');
    const isAdminRequest = req.headers.get('x-admin-request') === 'true';

    const client = getSupabaseClient();

    let agentId: string | null = null;
    if (isAdminRequest) {
      // 管理端请求，使用第一个 admin 用户作为 agent
      const { data: adminProfile } = await client.from('profiles').select('id').eq('role', 'admin').limit(1).maybeSingle();
      agentId = adminProfile?.id || null;
    } else {
      if (!token) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
      const { data: { user }, error: authError } = await client.auth.getUser(token);
      if (authError || !user) return NextResponse.json({ error: 'Invalid token' }, { status: 401 });
      agentId = user.id;
    }

    const body = await req.json();

    // Validate required fields
    if (!body.product_id) return NextResponse.json({ error: '请选择套餐' }, { status: 400 });
    if (!body.customer_name || body.customer_name.length < 2 || body.customer_name.length > 20) {
      return NextResponse.json({ error: '客户姓名需为2-20个字符' }, { status: 400 });
    }
    if (!body.customer_phone || !/^1[3-9]\d{9}$/.test(body.customer_phone)) {
      return NextResponse.json({ error: '请输入正确的手机号' }, { status: 400 });
    }
    if (!body.handling_method) {
      return NextResponse.json({ error: '请选择办理方式' }, { status: 400 });
    }

    // Look up product
    const { data: product, error: productError } = await client
      .from('products')
      .select('price')
      .eq('id', body.product_id)
      .single();
    if (productError) throw new Error('Product not found');

    // Generate order number
    const orderNo = `ORD${Date.now()}${Math.random().toString(36).substring(2, 6).toUpperCase()}`;

    const { data: order, error } = await client
      .from('orders')
      .insert({
        order_no: orderNo,
        agent_id: agentId,
        product_id: body.product_id,
        quantity: 1,
        unit_price: product.price || 0,
        total_amount: (product.price || 0).toFixed(2),
        status: 'pending',
        source: 'manual',
        order_source: 'manual',
        customer_name: body.customer_name,
        customer_phone: body.customer_phone,
        customer_id_card: body.customer_id_card || null,
        customer_address: body.customer_address || null,
        selected_number: body.selected_number || null,
        new_phone_number: body.new_phone_number || null,
        handling_method: body.handling_method,
        handling_other: body.handling_other || null,
        evidence_images: body.evidence_images || null,
        remark: body.remark || null,
      })
      .select()
      .single();
    if (error) throw new Error(error.message);

    // Send message to admins
    try {
      const { data: admins } = await client.from('profiles').select('id').eq('role', 'admin');
      if (admins) {
        for (const admin of admins) {
          await client.from('messages').insert({
            user_id: admin.id,
            type: 'order',
            title: '新手动报单',
            content: `代理提交了手动报单：${body.customer_name}，${body.customer_phone}`,
            related_order_id: order.id,
          });
        }
      }
    } catch (msgError) {
      console.warn('Failed to send admin notification:', msgError);
    }

    return NextResponse.json({ order });
  } catch (error) {
    console.error('Create manual order error:', error);
    return NextResponse.json({ error: error instanceof Error ? error.message : 'Failed to create manual order' }, { status: 500 });
  }
}
