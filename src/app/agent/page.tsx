'use client';

import { useEffect, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/lib/auth-context';
import { DollarSign, ShoppingCart, Users, TrendingUp, Copy, Package } from 'lucide-react';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
} from 'recharts';

interface DashboardData {
  stats: {
    profile: {
      name: string;
      balance: string;
      total_sales: string;
      total_orders: number;
      team_count: number;
      invite_code: string;
      agent_levels: { name: string; commission_rate: string } | null;
    };
    myOrders: number;
    recentCommissions: Array<{
      id: string;
      level: number;
      amount: string;
      created_at: string;
      orders: { order_no: string };
    }>;
    teamMembers: Array<{
      id: string;
      name: string;
      email: string;
      total_orders: number;
      created_at: string;
    }>;
    myOrdersList: Array<{
      id: string;
      order_no: string;
      total_amount: string;
      status: string;
      created_at: string;
      products: { name: string };
    }>;
  };
}

const STATUS_MAP: Record<string, { label: string; color: string }> = {
  pending: { label: '待审核', color: 'bg-amber-100 text-amber-700' },
  approved: { label: '已开卡', color: 'bg-blue-100 text-blue-700' },
  shipped: { label: '已寄出', color: 'bg-purple-100 text-purple-700' },
  completed: { label: '已完成', color: 'bg-green-100 text-green-700' },
  cancelled: { label: '已取消', color: 'bg-red-100 text-red-700' },
};

const LEVEL_LABELS: Record<number, string> = {
  1: '直推',
  2: '二级',
  3: '三级',
};

export default function AgentDashboard() {
  const { profile, session } = useAuth();
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [products, setProducts] = useState<Array<{ id: string; name: string; price: string }>>([]);
  const [orderDialog, setOrderDialog] = useState(false);
  const [orderForm, setOrderForm] = useState({ product_id: '', quantity: 1 });

  useEffect(() => {
    const fetchData = async () => {
      if (!session) return;
      try {
        const res = await fetch('/api/dashboard', {
          headers: { 'x-session': session.access_token },
        });
        if (res.ok) {
          const json = await res.json();
          setData(json);
        }
      } catch (err) {
        console.error('Failed to fetch dashboard:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [session]);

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
    fetchProducts();
  }, []);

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
        }),
      });
      if (res.ok) {
        setOrderDialog(false);
        setOrderForm({ product_id: '', quantity: 1 });
        // Refresh data
        const dashRes = await fetch('/api/dashboard', {
          headers: { 'x-session': session.access_token },
        });
        if (dashRes.ok) {
          setData(await dashRes.json());
        }
      }
    } catch (err) {
      console.error('Failed to create order:', err);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  if (!data) {
    return <div className="text-center text-slate-500">加载失败</div>;
  }

  const { profile: agentProfile, myOrders, recentCommissions, teamMembers, myOrdersList } = data.stats;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">我的看板</h1>
          <p className="text-slate-500 mt-1">
            当前等级：
            <span className="text-blue-600 font-medium">
              {agentProfile?.agent_levels?.name || '未设置'}
            </span>
            {agentProfile?.agent_levels?.commission_rate && (
              <span className="text-green-600 ml-2">
                佣金比例 {agentProfile.agent_levels.commission_rate}%
              </span>
            )}
          </p>
        </div>
        <Button onClick={() => setOrderDialog(true)}>
          <Package className="h-4 w-4 mr-2" />
          下单
        </Button>
      </div>

      {/* Stats cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-slate-500">佣金余额</CardTitle>
            <DollarSign className="h-4 w-4 text-green-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600">¥{parseFloat(agentProfile?.balance || '0').toFixed(2)}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-slate-500">我的订单</CardTitle>
            <ShoppingCart className="h-4 w-4 text-blue-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{myOrders}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-slate-500">团队人数</CardTitle>
            <Users className="h-4 w-4 text-purple-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{agentProfile?.team_count || 0}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-slate-500">累计销售额</CardTitle>
            <TrendingUp className="h-4 w-4 text-amber-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">¥{parseFloat(agentProfile?.total_sales || '0').toFixed(2)}</div>
          </CardContent>
        </Card>
      </div>

      {/* Invite code card */}
      <Card className="bg-gradient-to-r from-blue-600 to-blue-700 text-white border-0">
        <CardContent className="pt-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-blue-200 text-sm">我的邀请码</p>
              <p className="text-2xl font-mono font-bold mt-1">{agentProfile?.invite_code || '-'}</p>
              <p className="text-blue-200 text-xs mt-2">分享邀请码给好友，邀请注册成为您的下级代理</p>
            </div>
            <Button
              variant="secondary"
              onClick={() => {
                if (agentProfile?.invite_code) {
                  navigator.clipboard.writeText(agentProfile.invite_code);
                }
              }}
            >
              <Copy className="h-4 w-4 mr-2" />
              复制
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Recent data */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle>最近佣金</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {recentCommissions.length === 0 ? (
                <p className="text-slate-400 text-center py-4">暂无佣金记录</p>
              ) : (
                recentCommissions.map((c) => (
                  <div key={c.id} className="flex items-center justify-between p-3 bg-slate-50 rounded-lg">
                    <div>
                      <p className="text-sm font-medium">{LEVEL_LABELS[c.level] || `第${c.level}级`}佣金</p>
                      <p className="text-xs text-slate-500">{c.orders?.order_no}</p>
                    </div>
                    <p className="text-sm font-medium text-green-600">+¥{parseFloat(c.amount).toFixed(2)}</p>
                  </div>
                ))
              )}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>最近订单</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {myOrdersList.length === 0 ? (
                <p className="text-slate-400 text-center py-4">暂无订单</p>
              ) : (
                myOrdersList.map((order) => (
                  <div key={order.id} className="flex items-center justify-between p-3 bg-slate-50 rounded-lg">
                    <div>
                      <p className="text-sm font-medium">{order.products?.name || '-'}</p>
                      <p className="text-xs text-slate-500">{order.order_no}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-medium">¥{parseFloat(order.total_amount).toFixed(2)}</p>
                      <span className={`text-xs px-2 py-0.5 rounded-full ${STATUS_MAP[order.status]?.color || ''}`}>
                        {STATUS_MAP[order.status]?.label || order.status}
                      </span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Team members */}
      <Card>
        <CardHeader>
          <CardTitle>我的团队</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {teamMembers.length === 0 ? (
              <p className="text-slate-400 text-center py-4">暂无团队成员，分享邀请码邀请好友加入</p>
            ) : (
              teamMembers.map((member) => (
                <div key={member.id} className="flex items-center justify-between p-3 bg-slate-50 rounded-lg">
                  <div className="flex items-center gap-3">
                    <div className="h-8 w-8 rounded-full bg-blue-100 flex items-center justify-center text-sm font-medium text-blue-600">
                      {member.name.charAt(0)}
                    </div>
                    <div>
                      <p className="text-sm font-medium">{member.name}</p>
                      <p className="text-xs text-slate-500">{member.email}</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="text-sm">{member.total_orders} 单</p>
                    <p className="text-xs text-slate-500">
                      加入于 {new Date(member.created_at).toLocaleDateString('zh-CN')}
                    </p>
                  </div>
                </div>
              ))
            )}
          </div>
        </CardContent>
      </Card>

      {/* Order dialog */}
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
              {orderForm.product_id && (
                <div className="p-3 bg-slate-50 rounded-lg text-sm">
                  <div className="flex justify-between">
                    <span className="text-slate-500">单价</span>
                    <span>¥{parseFloat(products.find(p => p.id === orderForm.product_id)?.price || '0').toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between mt-1">
                    <span className="text-slate-500">数量</span>
                    <span>{orderForm.quantity}</span>
                  </div>
                  <div className="flex justify-between mt-1 pt-1 border-t font-medium">
                    <span>合计</span>
                    <span className="text-blue-600">
                      ¥{(parseFloat(products.find(p => p.id === orderForm.product_id)?.price || '0') * orderForm.quantity).toFixed(2)}
                    </span>
                  </div>
                </div>
              )}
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
