'use client';

import { useEffect, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Package } from 'lucide-react';
import { useAuth } from '@/lib/auth-context';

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

const STATUS_MAP: Record<string, { label: string; color: string }> = {
  pending: { label: '待审核', color: 'bg-amber-100 text-amber-700' },
  approved: { label: '已开卡', color: 'bg-blue-100 text-blue-700' },
  shipped: { label: '已寄出', color: 'bg-purple-100 text-purple-700' },
  completed: { label: '已完成', color: 'bg-green-100 text-green-700' },
  cancelled: { label: '已取消', color: 'bg-red-100 text-red-700' },
};

export default function AgentOrdersPage() {
  const { session } = useAuth();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [products, setProducts] = useState<Array<{ id: string; name: string; price: string }>>([]);
  const [orderDialog, setOrderDialog] = useState(false);
  const [orderForm, setOrderForm] = useState({ product_id: '', quantity: 1, remark: '' });

  const fetchOrders = async () => {
    if (!session) return;
    try {
      const res = await fetch('/api/orders', {
        headers: { 'x-session': session.access_token },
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
  }, [session]);

  const handleCreateOrder = async () => {
    if (!orderForm.product_id || !session) return;
    const product = products.find(p => p.id === orderForm.product_id);
    if (!product) return;

    try {
      const res = await fetch('/api/orders', {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'x-session': session.access_token,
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

  const handleExport = () => {
    // Simple CSV export
    const headers = ['订单号', '商品', '数量', '单价', '总金额', '状态', '创建时间'];
    const rows = orders.map(o => [
      o.order_no,
      o.products?.name || '',
      o.quantity.toString(),
      o.unit_price,
      o.total_amount,
      STATUS_MAP[o.status]?.label || o.status,
      new Date(o.created_at).toLocaleString('zh-CN'),
    ]);
    const csv = [headers, ...rows].map(r => r.join(',')).join('\n');
    const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `orders_${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">我的订单</h1>
          <p className="text-slate-500 mt-1">查看和管理我的订单</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={handleExport}>导出订单</Button>
          <Button onClick={() => setOrderDialog(true)}>
            <Package className="h-4 w-4 mr-2" />
            下单
          </Button>
        </div>
      </div>

      <Card>
        <CardContent className="pt-6">
          {loading ? (
            <div className="flex justify-center py-8">
              <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-blue-600"></div>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-slate-200">
                    <th className="text-left py-3 px-4 font-medium text-slate-500">订单号</th>
                    <th className="text-left py-3 px-4 font-medium text-slate-500">商品</th>
                    <th className="text-center py-3 px-4 font-medium text-slate-500">数量</th>
                    <th className="text-right py-3 px-4 font-medium text-slate-500">金额</th>
                    <th className="text-center py-3 px-4 font-medium text-slate-500">状态</th>
                    <th className="text-left py-3 px-4 font-medium text-slate-500">时间</th>
                  </tr>
                </thead>
                <tbody>
                  {orders.map((order) => (
                    <tr key={order.id} className="border-b border-slate-100 hover:bg-slate-50">
                      <td className="py-3 px-4 font-mono text-xs">{order.order_no}</td>
                      <td className="py-3 px-4">{order.products?.name || '-'}</td>
                      <td className="py-3 px-4 text-center">{order.quantity}</td>
                      <td className="py-3 px-4 text-right font-mono">¥{parseFloat(order.total_amount).toFixed(2)}</td>
                      <td className="py-3 px-4 text-center">
                        <span className={`px-2 py-1 rounded-full text-xs ${STATUS_MAP[order.status]?.color || ''}`}>
                          {STATUS_MAP[order.status]?.label || order.status}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-slate-500">
                        {new Date(order.created_at).toLocaleString('zh-CN')}
                      </td>
                    </tr>
                  ))}
                  {orders.length === 0 && (
                    <tr>
                      <td colSpan={6} className="py-8 text-center text-slate-400">暂无订单</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      {orderDialog && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4" onClick={() => setOrderDialog(false)}>
          <div className="bg-white rounded-xl p-6 w-full max-w-md" onClick={(e) => e.stopPropagation()}>
            <h3 className="text-lg font-bold mb-4">提交订单</h3>
            <div className="space-y-4">
              <div className="space-y-2">
                <label className="text-sm font-medium">选择商品</label>
                <select
                  className="w-full h-9 px-3 rounded-md border border-slate-200 bg-white text-sm"
                  value={orderForm.product_id}
                  onChange={(e) => setOrderForm({ ...orderForm, product_id: e.target.value })}
                >
                  <option value="">请选择商品</option>
                  {products.map((p) => (
                    <option key={p.id} value={p.id}>{p.name} - ¥{parseFloat(p.price).toFixed(2)}</option>
                  ))}
                </select>
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">数量</label>
                <input
                  type="number"
                  min="1"
                  className="w-full h-9 px-3 rounded-md border border-slate-200 text-sm"
                  value={orderForm.quantity}
                  onChange={(e) => setOrderForm({ ...orderForm, quantity: parseInt(e.target.value) || 1 })}
                />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">备注</label>
                <input
                  type="text"
                  className="w-full h-9 px-3 rounded-md border border-slate-200 text-sm"
                  value={orderForm.remark}
                  onChange={(e) => setOrderForm({ ...orderForm, remark: e.target.value })}
                  placeholder="可选备注信息"
                />
              </div>
              <div className="flex gap-2">
                <Button onClick={handleCreateOrder} className="flex-1">提交订单</Button>
                <Button variant="outline" onClick={() => setOrderDialog(false)}>取消</Button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
