import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseClient } from '@/storage/database/supabase-client';

// Transform database fields to frontend expected fields
function transformToFrontend(dbProduct: Record<string, unknown>): Record<string, unknown> {
  return {
    ...dbProduct,
    general_data: dbProduct.data_amount || 0,
    call_minutes: dbProduct.talk_time || 0,
    validity_months: parseInt(String(dbProduct.validity_period || '12').replace('个月', '').replace('月', '')) || 12,
    commission_amount: dbProduct.commission || '0',
    age_limit: dbProduct.min_age && dbProduct.max_age ? `${dbProduct.min_age}-${dbProduct.max_age}岁` : null,
    area_limit: dbProduct.forbidden_area || null,
  };
}

// Transform frontend fields to database fields
function transformToDatabase(frontendData: Record<string, unknown>): Record<string, unknown> {
  const dbData: Record<string, unknown> = { ...frontendData };
  
  // Map frontend fields to database fields
  if (frontendData.general_data !== undefined) {
    dbData.data_amount = frontendData.general_data;
    delete dbData.general_data;
  }
  if (frontendData.call_minutes !== undefined) {
    dbData.talk_time = frontendData.call_minutes;
    delete dbData.call_minutes;
  }
  if (frontendData.validity_months !== undefined) {
    dbData.validity_period = `${frontendData.validity_months}个月`;
    delete dbData.validity_months;
  }
  if (frontendData.commission_amount !== undefined) {
    dbData.commission = frontendData.commission_amount;
    delete dbData.commission_amount;
  }
  if (frontendData.age_limit !== undefined) {
    const ageMatch = String(frontendData.age_limit).match(/(\d+)-(\d+)/);
    if (ageMatch) {
      dbData.min_age = parseInt(ageMatch[1]);
      dbData.max_age = parseInt(ageMatch[2]);
    }
    delete dbData.age_limit;
  }
  if (frontendData.area_limit !== undefined) {
    dbData.forbidden_area = frontendData.area_limit;
    delete dbData.area_limit;
  }
  
  // Map monthly_rent to price if price is not provided
  if (frontendData.price === undefined && frontendData.monthly_rent !== undefined) {
    dbData.price = frontendData.monthly_rent;
  }
  
  // Remove fields that don't exist in database
  delete dbData.promo_url;
  delete dbData.main_image;
  delete dbData.id;
  delete dbData.created_at;
  delete dbData.updated_at;
  delete dbData.product_commissions;
  
  return dbData;
}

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

    return NextResponse.json({ product: product ? transformToFrontend(product) : null });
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

    // Transform frontend fields to database fields
    const dbData = transformToDatabase(productData);

    const { data, error } = await client
      .from('products')
      .update({ ...dbData, updated_at: new Date().toISOString() })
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

    return NextResponse.json({ product: transformToFrontend(data) });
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
