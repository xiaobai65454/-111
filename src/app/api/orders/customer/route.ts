import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

// 服务端使用 SUPABASE_URL（非 NEXT_PUBLIC_）
const supabaseUrl = process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://br-perky-scup-2b56eb69.supabase2.aidap-global.cn-beijing.volces.com';
// 使用 service_role key 绕过 RLS
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_ANON_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJleHAiOjMzNjY3MDI1MDcsInJvbGUiOiJhbm9uIn0.4yOnncK_g0uEPsQIKUB2MfsHSKJorcpKjDSNnQDTFG4';

const supabase = createClient(supabaseUrl, supabaseKey);

// 用户下单接口（无需登录）
export async function POST(request: Request) {
  try {
    const body = await request.json();
    const {
      product_id,
      customer_name,
      customer_phone,
      id_card,
      address,
      remark,
    } = body;

    // 验证必填字段
    if (!product_id || !customer_name || !customer_phone || !id_card || !address) {
      return NextResponse.json(
        { error: '请填写完整信息' },
        { status: 400 }
      );
    }

    // 获取商品信息
    const { data: product, error: productError } = await supabase
      .from('products')
      .select('*')
      .eq('id', product_id)
      .single();

    if (productError || !product) {
      return NextResponse.json(
        { error: '商品不存在' },
        { status: 404 }
      );
    }

    // 生成订单号
    const orderNo = `ORD${Date.now()}${Math.random().toString(36).substr(2, 4).toUpperCase()}`;

    // 创建订单
    const unitPrice = product.monthly_rent || product.price || 0;
    const { data: order, error: orderError } = await supabase
      .from('orders')
      .insert({
        order_no: orderNo,
        product_id: product_id,
        quantity: 1,
        unit_price: unitPrice,
        total_amount: unitPrice,
        status: 'pending',
        order_source: 'customer',
        customer_name,
        customer_phone,
        id_card,
        address,
        remark,
        created_at: new Date().toISOString(),
      })
      .select()
      .single();

    if (orderError) {
      console.error('Order creation error:', orderError);
      return NextResponse.json(
        { error: '订单创建失败' },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      order_no: orderNo,
      message: '订单提交成功，请等待审核',
    });
  } catch (error) {
    console.error('Customer order error:', error);
    return NextResponse.json(
      { error: '服务器错误' },
      { status: 500 }
    );
  }
}
