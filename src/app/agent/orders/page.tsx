'use client';

import { useEffect, useState } from 'react';
import { useAuth } from '@/lib/auth-context';
import { cn } from '@/lib/utils';
import {
  FileText,
  Search,
  Package,
  CheckCircle2,
  Clock,
  Truck,
  XCircle,
  Plus,
  Wallet,
  Users,
  UserCircle,
  ShoppingCart,
  Phone,
  CreditCard,
} from 'lucide-react';

interface Order {
  id: string;
  order_no: string;
  quantity: number;
  unit_price: string;
  total_amount: string;
  status: string;
  remark: string | null;
  new_phone_number: string | null;
  customer_name: string | null;
  customer_phone: string | null;
  created_at: string;
  products: { name: string; price: string };
}

const STATUS_MAP: Record<string, { label: string; color: string; bg: string }> = {
  pending: { label: '待审核', color: 'text-amber-600', bg: 'bg-amber-50' },
  approved: { label: '已开卡', color: 'text-blue-600', bg: 'bg-blue-50' },
  shipped: { label: '已寄出', color: 'text-purple-600', bg: 'bg-purple-50' },
  completed: { label: '已完成', color: 'text-green-600', bg: 'bg-green-50' },
  cancelled: { label: '已取消', color: 'text-red-600', bg: 'bg-red-50' },
};

const STATUS_ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
  pending: Clock,
  approved: CheckCircle2,
  shipped: Truck,
  completed: CheckCircle2,
  cancelled: XCircle,
};

const tabs = [
  { key: 'all', label: '全部' },
  { key: 'pending', label: '待审核' },
  { key: 'approved', label: '已开卡' },
  { key: 'shipped', label: '已寄出' },
  { key: 'completed', label: '已完成' },
  { key: 'cancelled', label: '已取消' },
];

export default function AgentOrdersPage() {
  const { session, getAuthHeaders } = useAuth();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('all');
  const [products, setProducts] = useState<Array<{ id: string; name: string; price: string }>>([]);
  const [orderDialog, setOrderDialog] = useState(false);
  const [orderForm, setOrderForm] = useState({
    product_id: '',
    new_phone_number: '',
    customer_name: '',
    customer_phone: '',
    remark: '',
  });
  const [submitting, setSubmitting] = useState(false);
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});

  const fetchOrders = async () => {
    if (!session) return;
    try {
      const res = await fetch('/api/orders', {
        headers: getAuthHeaders(),
      });
      if (res.ok) {
        const data = await res.json();
        setOrders(data.orders || []);
      }
    } catch (err) {
      console.error('Failed to fetch orders:', err);
    } finally {
      setLoading(false);
    }
  };

  const fetchProducts = async () => {
    try {
      const res = await fetch('/api/products?status=active');
      if (res.ok) {
        const data = await res.json();
        setProducts(data.products || []);
      }
    } catch (err) {
      console.error('Failed to fetch products:', err);
    }
  };

  useEffect(() => {
    fetchOrders();
    fetchProducts();
  }, [session, getAuthHeaders]);

  const validateForm = () => {
    const errors: Record<string, string> = {};
    if (!orderForm.product_id) errors.product_id = '请选择号卡商品';
    if (!orderForm.new_phone_number.trim()) {
      errors.new_phone_number = '请输入新办号码';
    }
    if (!orderForm.customer_name.trim()) {
      errors.customer_name = '请输入用户姓名';
    }
    if (!orderForm.customer_phone.trim()) {
      errors.customer_phone = '请输入用户联系方式';
    } else if (!/^1[3-9]\d{9}$/.test(orderForm.customer_phone.trim())) {
      errors.customer_phone = '请输入正确的手机号码';
    }
    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleCreateOrder = async () => {
    if (!validateForm() || !session) return;
    const product = products.find(p => p.id === orderForm.product_id);
    if (!product) return;

    setSubmitting(true);
    try {
      const res = await fetch('/api/orders', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...getAuthHeaders(),
        },
        body: JSON.stringify({
          product_id: orderForm.product_id,
          quantity: 1,
          unit_price: product.price,
          new_phone_number: orderForm.new_phone_number.trim(),
          customer_name: orderForm.customer_name.trim(),
          customer_phone: orderForm.customer_phone.trim(),
          remark: orderForm.remark,
        }),
      });
      if (res.ok) {
        setOrderDialog(false);
        setOrderForm({ product_id: '', new_phone_number: '', customer_name: '', customer_phone: '', remark: '' });
        setFormErrors({});
        fetchOrders();
      }
    } catch (err) {
      console.error('Failed to create order:', err);
    } finally {
      setSubmitting(false);
    }
  };

  const filteredOrders = activeTab === 'all'
    ? orders
    : orders.filter(o => o.status === activeTab);

  const formatMoney = (amount: string) => {
    return `¥${(parseFloat(amount) || 0).toFixed(2)}`;
  };

  return (
    <div className="min-h-screen bg-[#F0F5FF] pb-20">
      {/* 顶部状态 Tab 切换 */}
      <div className="bg-white sticky top-0 z-10 border-b border-gray-200">
        <div className="flex overflow-x-auto px-2 py-2 gap-1">
          {tabs.map((tab) => (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key)}
              className={cn(
                'px-3 py-1.5 rounded-full text-sm whitespace-nowrap transition-colors',
                activeTab === tab.key
                  ? 'bg-[#1677FF] text-white'
                  : 'bg-gray-100 text-gray-600'
              )}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* 订单卡片列表 */}
      <div className="px-4 py-4 space-y-3">
        {loading ? (
          <div className="flex justify-center py-8">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[#1677FF]"></div>
          </div>
        ) : filteredOrders.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 text-gray-400">
            <FileText className="w-12 h-12 mb-3 opacity-50" />
            <p className="text-sm">暂无订单</p>
          </div>
        ) : (
          filteredOrders.map((order) => {
            const status = STATUS_MAP[order.status] || STATUS_MAP.pending;
            const StatusIcon = STATUS_ICONS[order.status] || Clock;
            return (
              <div
                key={order.id}
                className="bg-white rounded-xl p-4"
                style={{ boxShadow: '0 2px 8px rgba(0,0,0,0.06)' }}
              >
                <div className="flex items-start justify-between mb-3">
                  <div>
                    <h3 className="font-medium text-gray-900 text-base">
                      {order.products?.name || '号卡套餐'}
                    </h3>
                    <p className="text-xs text-gray-500 mt-0.5 font-mono">{order.order_no}</p>
                  </div>
                  <span className={cn('px-2 py-1 rounded-full text-xs font-medium', status.bg, status.color)}>
                    {status.label}
                  </span>
                </div>

                {(order.customer_name || order.customer_phone || order.new_phone_number) && (
                  <div className="bg-gray-50 rounded-lg p-3 mb-3 space-y-1.5">
                    {order.customer_name && (
                      <div className="flex items-center gap-2 text-sm">
                        <UserCircle className="w-3.5 h-3.5 text-gray-400" />
                        <span className="text-gray-500">用户姓名</span>
                        <span className="text-gray-900 font-medium">{order.customer_name}</span>
                      </div>
                    )}
                    {order.customer_phone && (
                      <div className="flex items-center gap-2 text-sm">
                        <Phone className="w-3.5 h-3.5 text-gray-400" />
                        <span className="text-gray-500">联系方式</span>
                        <span className="text-gray-900 font-medium">{order.customer_phone}</span>
                      </div>
                    )}
                    {order.new_phone_number && (
                      <div className="flex items-center gap-2 text-sm">
                        <FileText className="w-3.5 h-3.5 text-gray-400" />
                        <span className="text-gray-500">新办号码</span>
                        <span className="text-gray-900 font-medium font-mono">{order.new_phone_number}</span>
                      </div>
                    )}
                  </div>
                )}

                <div className="flex items-center justify-between py-2 border-t border-gray-100">
                  <div className="flex items-center gap-2 text-xs text-gray-500">
                    <StatusIcon className="w-3.5 h-3.5" />
                    <span>{new Date(order.created_at).toLocaleString('zh-CN')}</span>
                  </div>
                  <div className="text-right">
                    <p className="text-xs text-gray-500">佣金</p>
                    <p className="text-sm font-bold text-red-600 font-mono">{formatMoney(order.total_amount)}</p>
                  </div>
                </div>

                {order.remark && (
                  <p className="text-xs text-gray-400 mt-2 pt-2 border-t border-gray-100">
                    备注：{order.remark}
                  </p>
                )}
              </div>
            );
          })
        )}
      </div>

      {/* 号卡报单弹窗 */}
      {orderDialog && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-end sm:items-center justify-center" onClick={() => setOrderDialog(false)}>
          <div
            className="bg-white rounded-t-2xl sm:rounded-2xl w-full sm:max-w-md max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            {/* 弹窗头部 */}
            <div className="sticky top-0 bg-white px-5 pt-5 pb-3 border-b border-gray-100 rounded-t-2xl">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-lg font-bold text-gray-900">号卡报单</h3>
                  <p className="text-xs text-gray-500 mt-0.5">填写客户信息提交报单</p>
                </div>
                <button
                  onClick={() => setOrderDialog(false)}
                  className="w-8 h-8 rounded-full bg-gray-100 flex items-center justify-center"
                >
                  <XCircle className="w-4 h-4 text-gray-400" />
                </button>
              </div>
            </div>

            {/* 表单内容 */}
            <div className="px-5 py-4 space-y-4">
              {/* 选择号卡商品 */}
              <div className="space-y-1.5">
                <label className="text-sm font-medium text-gray-700 flex items-center gap-1.5">
                  <Package className="w-4 h-4 text-[#1677FF]" />
                  选择号卡商品
                  <span className="text-red-500">*</span>
                </label>
                <select
                  className="w-full h-11 px-3 rounded-xl border border-gray-200 bg-white text-sm focus:border-[#1677FF] focus:ring-1 focus:ring-[#1677FF] outline-none transition-colors"
                  value={orderForm.product_id}
                  onChange={(e) => {
                    setOrderForm({ ...orderForm, product_id: e.target.value });
                    if (formErrors.product_id) setFormErrors({ ...formErrors, product_id: '' });
                  }}
                >
                  <option value="">请选择号卡套餐</option>
                  {products.map((p) => (
                    <option key={p.id} value={p.id}>{p.name}（¥{parseFloat(p.price).toFixed(2)}/月）</option>
                  ))}
                </select>
                {formErrors.product_id && (
                  <p className="text-xs text-red-500 mt-1">{formErrors.product_id}</p>
                )}
              </div>

              {/* 新办号码 */}
              <div className="space-y-1.5">
                <label className="text-sm font-medium text-gray-700 flex items-center gap-1.5">
                  <CreditCard className="w-4 h-4 text-[#1677FF]" />
                  新办号码
                  <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  className="w-full h-11 px-3 rounded-xl border border-gray-200 text-sm font-mono focus:border-[#1677FF] focus:ring-1 focus:ring-[#1677FF] outline-none transition-colors"
                  value={orderForm.new_phone_number}
                  onChange={(e) => {
                    setOrderForm({ ...orderForm, new_phone_number: e.target.value });
                    if (formErrors.new_phone_number) setFormErrors({ ...formErrors, new_phone_number: '' });
                  }}
                  placeholder="请输入新办理的手机号码"
                />
                {formErrors.new_phone_number && (
                  <p className="text-xs text-red-500 mt-1">{formErrors.new_phone_number}</p>
                )}
              </div>

              {/* 用户姓名 */}
              <div className="space-y-1.5">
                <label className="text-sm font-medium text-gray-700 flex items-center gap-1.5">
                  <UserCircle className="w-4 h-4 text-[#1677FF]" />
                  用户姓名
                  <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  className="w-full h-11 px-3 rounded-xl border border-gray-200 text-sm focus:border-[#1677FF] focus:ring-1 focus:ring-[#1677FF] outline-none transition-colors"
                  value={orderForm.customer_name}
                  onChange={(e) => {
                    setOrderForm({ ...orderForm, customer_name: e.target.value });
                    if (formErrors.customer_name) setFormErrors({ ...formErrors, customer_name: '' });
                  }}
                  placeholder="请输入用户真实姓名"
                />
                {formErrors.customer_name && (
                  <p className="text-xs text-red-500 mt-1">{formErrors.customer_name}</p>
                )}
              </div>

              {/* 用户联系方式 */}
              <div className="space-y-1.5">
                <label className="text-sm font-medium text-gray-700 flex items-center gap-1.5">
                  <Phone className="w-4 h-4 text-[#1677FF]" />
                  用户联系方式
                  <span className="text-red-500">*</span>
                </label>
                <input
                  type="tel"
                  className="w-full h-11 px-3 rounded-xl border border-gray-200 text-sm font-mono focus:border-[#1677FF] focus:ring-1 focus:ring-[#1677FF] outline-none transition-colors"
                  value={orderForm.customer_phone}
                  onChange={(e) => {
                    setOrderForm({ ...orderForm, customer_phone: e.target.value });
                    if (formErrors.customer_phone) setFormErrors({ ...formErrors, customer_phone: '' });
                  }}
                  placeholder="请输入用户手机号码"
                  maxLength={11}
                />
                {formErrors.customer_phone && (
                  <p className="text-xs text-red-500 mt-1">{formErrors.customer_phone}</p>
                )}
              </div>

              {/* 备注 */}
              <div className="space-y-1.5">
                <label className="text-sm font-medium text-gray-700 flex items-center gap-1.5">
                  <FileText className="w-4 h-4 text-gray-400" />
                  备注信息
                </label>
                <textarea
                  className="w-full h-20 px-3 py-2 rounded-xl border border-gray-200 text-sm focus:border-[#1677FF] focus:ring-1 focus:ring-[#1677FF] outline-none transition-colors resize-none"
                  value={orderForm.remark}
                  onChange={(e) => setOrderForm({ ...orderForm, remark: e.target.value })}
                  placeholder="选填，如有特殊要求请备注"
                />
              </div>
            </div>

            {/* 底部按钮 */}
            <div className="sticky bottom-0 bg-white px-5 py-4 border-t border-gray-100">
              <div className="flex gap-3">
                <button
                  onClick={() => setOrderDialog(false)}
                  className="flex-1 h-11 border border-gray-200 text-gray-600 rounded-xl font-medium hover:bg-gray-50 transition-colors"
                >
                  取消
                </button>
                <button
                  onClick={handleCreateOrder}
                  disabled={submitting}
                  className="flex-1 h-11 bg-[#1677FF] text-white rounded-xl font-medium hover:bg-[#1565E0] transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {submitting ? '提交中...' : '提交报单'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 悬浮报单按钮 */}
      <button
        onClick={() => setOrderDialog(true)}
        className="fixed bottom-24 right-4 bg-[#1677FF] rounded-full flex items-center gap-1.5 px-4 h-12 text-white shadow-lg hover:bg-[#1565E0] transition-colors z-40"
        style={{ boxShadow: '0 4px 12px rgba(22,119,255,0.4)' }}
      >
        <Plus className="w-5 h-5" />
        <span className="text-sm font-medium">号卡报单</span>
      </button>

      {/* 底部 Tab 栏 */}
      <div className="fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 px-2 py-2 flex justify-around items-center z-50">
        <a href="/agent" className="flex flex-col items-center gap-1 px-3 py-1">
          <Wallet className="w-5 h-5 text-gray-400" />
          <span className="text-xs text-gray-400">首页</span>
        </a>
        <a href="/agent/orders" className="flex flex-col items-center gap-1 px-3 py-1">
          <FileText className="w-5 h-5 text-[#1677FF]" />
          <span className="text-xs text-[#1677FF] font-medium">订单</span>
        </a>
        <a href="/agent/orders" className="flex flex-col items-center gap-1 px-3 py-1">
          <ShoppingCart className="w-5 h-5 text-gray-400" />
          <span className="text-xs text-gray-400">商品</span>
        </a>
        <a href="/agent/team" className="flex flex-col items-center gap-1 px-3 py-1">
          <Users className="w-5 h-5 text-gray-400" />
          <span className="text-xs text-gray-400">代理</span>
        </a>
        <a href="/agent/profile" className="flex flex-col items-center gap-1 px-3 py-1">
          <UserCircle className="w-5 h-5 text-gray-400" />
          <span className="text-xs text-gray-400">我的</span>
        </a>
      </div>
    </div>
  );
}
