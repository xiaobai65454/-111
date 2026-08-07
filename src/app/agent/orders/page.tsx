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
} from 'lucide-react';

interface Order {
  id: string;
  order_no: string;
  quantity: number;
  unit_price: string;
  total_amount: string;
  status: string;
  remark: string | null;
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

const STATUS_ICONS: Record<string, any> = {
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
  const [orderForm, setOrderForm] = useState({ product_id: '', quantity: 1, remark: '' });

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

  const handleCreateOrder = async () => {
    if (!orderForm.product_id || !session) return;
    const product = products.find(p => p.id === orderForm.product_id);
    if (!product) return;

    try {
      const res = await fetch('/api/orders', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...getAuthHeaders(),
        },
        body: JSON.stringify({
          product_id: orderForm.product_id,
          quantity: orderForm.quantity,
          unit_price: product.price,
          remark: orderForm.remark,
        }),
      });
      if (res.ok) {
        setOrderDialog(false);
        setOrderForm({ product_id: '', quantity: 1, remark: '' });
        fetchOrders();
      }
    } catch (err) {
      console.error('Failed to create order:', err);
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

      {/* 下单对话框 */}
      {orderDialog && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4" onClick={() => setOrderDialog(false)}>
          <div className="bg-white rounded-xl p-6 w-full max-w-md" onClick={(e) => e.stopPropagation()}>
            <h3 className="text-lg font-bold mb-4">提交订单</h3>
            <div className="space-y-4">
              <div className="space-y-2">
                <label className="text-sm font-medium">选择商品</label>
                <select
                  className="w-full h-10 px-3 rounded-lg border border-gray-200 bg-white text-sm"
                  value={orderForm.product_id}
                  onChange={(e) => setOrderForm({ ...orderForm, product_id: e.target.value })}
                >
                  <option value="">请选择商品</option>
                  {products.map((p) => (
                    <option key={p.id} value={p.id}>{p.name} - {formatMoney(p.price)}</option>
                  ))}
                </select>
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">数量</label>
                <input
                  type="number"
                  min="1"
                  className="w-full h-10 px-3 rounded-lg border border-gray-200 text-sm"
                  value={orderForm.quantity}
                  onChange={(e) => setOrderForm({ ...orderForm, quantity: parseInt(e.target.value) || 1 })}
                />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">备注</label>
                <input
                  type="text"
                  className="w-full h-10 px-3 rounded-lg border border-gray-200 text-sm"
                  value={orderForm.remark}
                  onChange={(e) => setOrderForm({ ...orderForm, remark: e.target.value })}
                  placeholder="可选备注信息"
                />
              </div>
              <div className="flex gap-2">
                <button
                  onClick={handleCreateOrder}
                  className="flex-1 h-10 bg-[#1677FF] text-white rounded-lg font-medium hover:bg-[#1565E0] transition-colors"
                >
                  提交订单
                </button>
                <button
                  onClick={() => setOrderDialog(false)}
                  className="flex-1 h-10 border border-gray-200 text-gray-600 rounded-lg font-medium hover:bg-gray-50 transition-colors"
                >
                  取消
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 悬浮下单按钮 */}
      <button
        onClick={() => setOrderDialog(true)}
        className="fixed bottom-24 right-4 w-14 h-14 bg-[#1677FF] rounded-full flex items-center justify-center text-white shadow-lg hover:bg-[#1565E0] transition-colors z-40"
        style={{ boxShadow: '0 4px 12px rgba(22,119,255,0.4)' }}
      >
        <Plus className="w-6 h-6" />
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
