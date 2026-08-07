import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseClient } from '@/storage/database/supabase-client';

// Transform database fields to frontend expected fields
function transformProduct(dbProduct: Record<string, unknown>): Record<string, unknown> {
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

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const page = parseInt(searchParams.get('page') || '1');
    const pageSize = parseInt(searchParams.get('pageSize') || '20');
    const status = searchParams.get('status');
    const search = searchParams.get('search');
    const operator = searchParams.get('operator');

    const client = getSupabaseClient();
    let query = client
      .from('products')
      .select('*', { count: 'exact' })
      .order('sort_order', { ascending: true })
      .order('created_at', { ascending: false })
      .range((page - 1) * pageSize, page * pageSize - 1);

    if (status) query = query.eq('status', status);
    if (operator) query = query.eq('operator', operator);
    if (search) query = query.ilike('name', `%${search}%`);

    const { data, error, count } = await query;
    if (error) throw new Error(error.message);

    // Transform database fields to frontend expected fields
    const products = (data || []).map(transformProduct);

    return NextResponse.json({ products, total: count });
  } catch (error) {
    console.error('Get products error:', error);
    return NextResponse.json({ error: 'Failed to get products' }, { status: 500 });
  }
}

// Transform frontend fields to database fields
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
  
  return dbData;
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const client = getSupabaseClient();

    // Transform frontend fields to database fields
    const dbData = transformToDatabase(body);

    const { data, error } = await client
      .from('products')
      .insert(dbData)
      .select()
      .single();
    if (error) throw new Error(error.message);

    return NextResponse.json({ product: transformToFrontend(data) });
  } catch (error) {
    console.error('Create product error:', error);
    return NextResponse.json({ error: 'Failed to create product' }, { status: 500 });
  }
}
