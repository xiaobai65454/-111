import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseClient } from '@/storage/database/supabase-client';

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const client = getSupabaseClient();

    const { data: product, error } = await client
      .from('products')
      .select('*, product_commissions(*, agent_levels(name, level))')
      .eq('id', id)
      .maybeSingle();
    if (error) throw new Error(error.message);

    return NextResponse.json({ product });
  } catch (error) {
    console.error('Get product error:', error);
    return NextResponse.json({ error: 'Failed to get product' }, { status: 500 });
  }
}

export async function PUT(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await req.json();
    const client = getSupabaseClient();

    const { commissions, ...productData } = body;

    const { data, error } = await client
      .from('products')
      .update({ ...productData, updated_at: new Date().toISOString() })
      .eq('id', id)
      .select()
      .single();
    if (error) throw new Error(error.message);

    // Update commissions if provided
    if (commissions && Array.isArray(commissions)) {
      // Delete existing commissions
      await client.from('product_commissions').delete().eq('product_id', id);
      // Insert new commissions
      if (commissions.length > 0) {
        const commissionRecords = commissions.map((c: { level_id: string; commission_amount: string }) => ({
          product_id: id,
          level_id: c.level_id,
          commission_amount: c.commission_amount,
        }));
        await client.from('product_commissions').insert(commissionRecords);
      }
    }

    return NextResponse.json({ product: data });
  } catch (error) {
    console.error('Update product error:', error);
    return NextResponse.json({ error: 'Failed to update product' }, { status: 500 });
  }
}

export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const client = getSupabaseClient();

    const { error } = await client
      .from('products')
      .delete()
      .eq('id', id);
    if (error) throw new Error(error.message);

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Delete product error:', error);
    return NextResponse.json({ error: 'Failed to delete product' }, { status: 500 });
  }
}
