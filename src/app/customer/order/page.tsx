'use client';

import { useState, useEffect, Suspense } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Textarea } from '@/components/ui/textarea';
import {
  Search,
  ChevronLeft,
  MapPin,
  Shield,
  Zap,
  Phone,
  Clock,
  Tag,
  CheckCircle,
  User,
  IdCard,
  MapPin as MapPinIcon,
  MessageSquare,
  AlertCircle,
} from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { useRouter, useSearchParams } from 'next/navigation';

interface Product {
  id: string;
  name: string;
  operator: string;
  monthly_rent: string;
  general_data: string;
  directed_data: string;
  call_minutes: number;
  validity_months: number;
  commission_amount: string;
  age_limit: string;
  area_limit: string;
}

function OrderForm() {
  const { toast } = useToast();
  const router = useRouter();
  const searchParams = useSearchParams();
  const productId = searchParams.get('productId');

  const [product, setProduct] = useState<Product | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [formData, setFormData] = useState({
    customer_name: '',
    customer_phone: '',
    id_card: '',
    address: '',
    remark: '',
  });

  useEffect(() => {
    if (productId) {
      fetchProduct();
    }
  }, [productId]);

  const fetchProduct = async () => {
    try {
      const res = await fetch(`/api/products/${productId}`);
      const data = await res.json();
      setProduct(data.product);
    } catch (error) {
      console.error('Failed to fetch product:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!formData.customer_name || !formData.customer_phone || !formData.id_card || !formData.address) {
      toast({ title: '请填写完整信息', variant: 'destructive' });
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/orders/customer', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          product_id: productId,
          ...formData,
        }),
      });

      const data = await res.json();

      if (res.ok) {
        toast({ title: '提交成功', description: '您的订单已提交，请等待审核' });
        router.push('/customer/success');
      } else {
        toast({ title: '提交失败', description: data.error || '请稍后重试', variant: 'destructive' });
      }
    } catch (error) {
      console.error('Submit error:', error);
      toast({ title: '提交失败', description: '网络错误，请稍后重试', variant: 'destructive' });
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#F0F5FF] flex items-center justify-center">
        <div className="text-gray-400">加载中...</div>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="min-h-screen bg-[#F0F5FF] flex items-center justify-center">
        <div className="text-gray-400">商品不存在</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F0F5FF] pb-24">
      {/* 顶部导航 */}
      <div className="bg-white px-4 py-3 border-b sticky top-0 z-10">
        <div className="flex items-center gap-3">
          <button
            onClick={() => router.back()}
            className="p-1 hover:bg-gray-100 rounded-full"
          >
            <ChevronLeft className="h-5 w-5" />
          </button>
          <h1 className="text-lg font-bold">确认订单</h1>
        </div>
      </div>

      {/* 商品信息 */}
      <div className="bg-white mx-4 mt-4 rounded-xl p-4 shadow-sm">
        <div className="flex gap-3">
          <div className="w-20 h-24 bg-gradient-to-br from-blue-500 to-blue-600 rounded-xl flex flex-col items-center justify-center flex-shrink-0">
            <div className="text-white text-2xl font-bold">{product.general_data}G</div>
            <div className="text-white/80 text-xs">通用流量</div>
          </div>
          <div className="flex-1">
            <div className="flex items-start justify-between mb-2">
              <h3 className="font-bold text-gray-900">{product.name}</h3>
              <Badge className="bg-blue-50 text-blue-600 border-0">{product.operator}</Badge>
            </div>
            <div className="space-y-1.5 text-sm text-gray-600">
              <div className="flex items-center gap-2">
                <Zap className="h-4 w-4 text-[#1677FF]" />
                <span>通用流量 {product.general_data}G</span>
                {product.directed_data && (
                  <span className="text-gray-400">+ 定向{product.directed_data}</span>
                )}
              </div>
              <div className="flex items-center gap-2">
                <Phone className="h-4 w-4 text-[#1677FF]" />
                <span>通话 {product.call_minutes}分钟</span>
                <span className="text-gray-400">|</span>
                <span>月租 ¥{product.monthly_rent}</span>
              </div>
              <div className="flex items-center gap-2">
                <Clock className="h-4 w-4 text-[#1677FF]" />
                <span>有效期 {product.validity_months}个月</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 表单 */}
      <form onSubmit={handleSubmit} className="px-4 mt-4 space-y-4">
        {/* 收货人信息 */}
        <div className="bg-white rounded-xl p-4 shadow-sm space-y-4">
          <div className="flex items-center gap-2 mb-2">
            <User className="h-5 w-5 text-[#1677FF]" />
            <h3 className="font-bold text-gray-900">收货人信息</h3>
          </div>

          <div className="space-y-3">
            <div>
              <label className="text-sm text-gray-600 mb-1 block">收货人姓名 *</label>
              <Input
                placeholder="请输入收货人姓名"
                value={formData.customer_name}
                onChange={(e) => setFormData({ ...formData, customer_name: e.target.value })}
                className="h-12 bg-gray-50 border-0 rounded-lg"
              />
            </div>

            <div>
              <label className="text-sm text-gray-600 mb-1 block">手机号码 *</label>
              <Input
                placeholder="请输入手机号码"
                value={formData.customer_phone}
                onChange={(e) => setFormData({ ...formData, customer_phone: e.target.value })}
                className="h-12 bg-gray-50 border-0 rounded-lg"
              />
            </div>

            <div>
              <label className="text-sm text-gray-600 mb-1 block">身份证号 *</label>
              <div className="relative">
                <IdCard className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                <Input
                  placeholder="请输入身份证号"
                  value={formData.id_card}
                  onChange={(e) => setFormData({ ...formData, id_card: e.target.value })}
                  className="h-12 bg-gray-50 border-0 rounded-lg pl-10"
                />
              </div>
              <p className="text-xs text-gray-400 mt-1 flex items-center gap-1">
                <AlertCircle className="h-3 w-3" />
                身份证信息仅用于实名认证，不会泄露
              </p>
            </div>

            <div>
              <label className="text-sm text-gray-600 mb-1 block">收货地址 *</label>
              <div className="relative">
                <MapPinIcon className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
                <Textarea
                  placeholder="请输入详细收货地址"
                  value={formData.address}
                  onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                  className="bg-gray-50 border-0 rounded-lg pl-10 min-h-[80px]"
                />
              </div>
            </div>

            <div>
              <label className="text-sm text-gray-600 mb-1 block">备注</label>
              <div className="relative">
                <MessageSquare className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
                <Textarea
                  placeholder="如有特殊需求请备注"
                  value={formData.remark}
                  onChange={(e) => setFormData({ ...formData, remark: e.target.value })}
                  className="bg-gray-50 border-0 rounded-lg pl-10 min-h-[60px]"
                />
              </div>
            </div>
          </div>
        </div>

        {/* 提示信息 */}
        <div className="bg-blue-50 rounded-xl p-4">
          <div className="flex items-start gap-2">
            <Shield className="h-5 w-5 text-[#1677FF] mt-0.5" />
            <div className="text-sm text-gray-600">
              <p className="font-medium text-[#1677FF] mb-1">温馨提示</p>
              <p>1. 请确保填写的信息真实有效，否则无法通过审核</p>
              <p>2. 同一身份证30天内只能办理一张号卡</p>
              <p>3. 号卡将免费邮寄到您填写的地址</p>
            </div>
          </div>
        </div>
      </form>

      {/* 底部提交按钮 */}
      <div className="fixed bottom-0 left-0 right-0 bg-white border-t p-4">
        <div className="flex items-center justify-between mb-3">
          <span className="text-gray-600">月租费用</span>
          <span className="text-2xl font-bold text-[#F5222D]">¥{product.monthly_rent}</span>
        </div>
        <Button
          onClick={handleSubmit}
          disabled={submitting}
          className="w-full h-12 bg-[#1677FF] hover:bg-[#1677FF]/90 text-white text-lg font-bold rounded-lg"
        >
          {submitting ? '提交中...' : '提交订单'}
        </Button>
      </div>
    </div>
  );
}

export default function OrderPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen bg-[#F0F5FF] flex items-center justify-center">
        <div className="text-gray-400">加载中...</div>
      </div>
    }>
      <OrderForm />
    </Suspense>
  );
}
