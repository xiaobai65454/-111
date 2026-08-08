import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseClient } from '@/storage/database/supabase-client';

export async function GET(req: NextRequest) {
  try {
    const token = req.headers.get('x-session');
    const { searchParams } = new URL(req.url);
    const page = parseInt(searchParams.get('page') || '1');
    const pageSize = parseInt(searchParams.get('pageSize') || '20');
    const status = searchParams.get('status');
    const agentId = searchParams.get('agent_id');
    const orderSource = searchParams.get('order_source');
    const hasReport = searchParams.get('has_report');

    const client = getSupabaseClient();

    // If not admin, filter by own orders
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
      .from('orders')
      .select('*, products(name, price), profiles(name, email)', { count: 'exact' })
      .order('created_at', { ascending: false })
      .range((page - 1) * pageSize, page * pageSize - 1);

    if (!isAdmin && userId) {
      query = query.eq('agent_id', userId);
    } else if (agentId) {
      query = query.eq('agent_id', agentId);
    }
    if (status) query = query.eq('status', status);
    if (orderSource) query = query.eq('order_source', orderSource);
    if (hasReport === 'true') {
      query = query.not('customer_name', 'is', null);
    }

    const { data, error, count } = await query;
    if (error) throw new Error(error.message);

    return NextResponse.json({ orders: data, total: count });
  } catch (error) {
    console.error('Get orders error:', error);
    return NextResponse.json({ error: 'Failed to get orders' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const token = req.headers.get('x-session');
    const isAdminRequest = req.headers.get('x-admin-request') === 'true';
    const body = await req.json();
    const client = getSupabaseClient();

    let userId: string | null = null;

    // Admin requests don't require user token
    if (!isAdminRequest) {
      if (!token) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
      const { data: { user }, error: authError } = await client.auth.getUser(token);
      if (authError || !user) return NextResponse.json({ error: 'Invalid token' }, { status: 401 });
      userId = user.id;
    } else {
      // For admin requests, use the agent_id from body if provided
      userId = body.agent_id || null;
    }

    // Generate order number
    const orderNo = `ORD${Date.now()}${Math.random().toString(36).substring(2, 6).toUpperCase()}`;

    // Look up product price if not provided
    let unitPrice = body.unit_price;
    if (!unitPrice) {
      const { data: product, error: productError } = await client
        .from('products')
        .select('price')
        .eq('id', body.product_id)
        .single();
      if (productError) throw new Error('Product not found');
      unitPrice = product.price || 0;
    }

    const totalAmount = (parseFloat(unitPrice) * body.quantity).toFixed(2);

    const { data: order, error } = await client
      .from('orders')
      .insert({
        order_no: orderNo,
        agent_id: userId,
        product_id: body.product_id,
        quantity: body.quantity,
        unit_price: unitPrice,
        total_amount: totalAmount,
        status: 'pending',
        order_source: 'agent',
        new_phone_number: body.new_phone_number || null,
        customer_name: body.customer_name || null,
        customer_phone: body.customer_phone || null,
        remark: body.remark || null,
      })
      .select()
      .single();
    if (error) throw new Error(error.message);

    // Update agent stats (optional, may not exist in all databases)
    try {
      await client.rpc('update_agent_order_stats', {
        p_agent_id: userId,
        p_amount: totalAmount,
      });
    } catch (rpcError) {
      console.warn('update_agent_order_stats RPC not available:', rpcError);
    }

    return NextResponse.json({ order });
  } catch (error) {
    console.error('Create order error:', error);
    return NextResponse.json({ error: 'Failed to create order' }, { status: 500 });
  }
}
