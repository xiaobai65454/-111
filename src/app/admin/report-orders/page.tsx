'use client';

import { useEffect, useState } from 'react';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Upload, Phone, User, CreditCard, Search, Clock, CheckCircle, Plus } from 'lucide-react';
import * as XLSX from 'xlsx';
import { useRouter } from 'next/navigation';

interface ReportOrder {
  id: string;
  order_no: string;
  total_amount: string;
  quantity: number;
  unit_price: string;
  status: string;
  new_phone_number: string | null;
  customer_name: string | null;
  customer_phone: string | null;
  remark: string | null;
  admin_remark: string | null;
  created_at: string;
  products: { name: string; price: string };
  profiles: { name: string; email: string };
}

const STATUS_MAP: Record<string, { label: string; color: string }> = {
  pending: { label: '待审核', color: 'bg-amber-100 text-amber-700' },
  approved: { label: '已开卡', color: 'bg-blue-100 text-blue-700' },
  shipped: { label: '已寄出', color: 'bg-purple-100 text-purple-700' },
  completed: { label: '已完成', color: 'bg-green-100 text-green-700' },
  cancelled: { label: '已取消', color: 'bg-red-100 text-red-700' },
};

export default function ReportOrdersPage() {
  const [orders, setOrders] = useState<ReportOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [status, setStatus] = useState('');
  const [searchKeyword, setSearchKeyword] = useState('');
  const router = useRouter();

  const fetchOrders = async () => {
    try {
      const params = new URLSearchParams();
      if (status) params.set('status', status);
      params.set('has_report', 'true');
      const res = await fetch(`/api/orders?${params}`);
      if (res.ok) {
        const data = await res.json();
        setOrders(data.orders || []);
      }
    } catch (err) {
      console.error('Failed to fetch report orders:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOrders();
  }, [status]);

  const handleExportExcel = () => {
    const exportData = filteredOrders.map(order => ({
      '订单号': order.order_no,
      '代理': order.profiles?.name || '-',
      '商品': order.products?.name || '-',
      '新办号码': order.new_phone_number || '-',
      '用户姓名': order.customer_name || '-',
      '联系方式': order.customer_phone || '-',
      '总金额': order.total_amount,
      '状态': STATUS_MAP[order.status]?.label || order.status,
      '报单时间': order.created_at ? new Date(order.created_at).toLocaleString('zh-CN') : '',
      '备注': order.remark || '',
    }));

    const worksheet = XLSX.utils.json_to_sheet(exportData);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, '号卡报单');
    XLSX.writeFile(workbook, `号卡报单_${new Date().toISOString().slice(0, 10)}.xlsx`);
  };

  const filteredOrders = orders.filter(order => {
    if (!searchKeyword) return true;
    const kw = searchKeyword.toLowerCase();
    return (
      order.order_no?.toLowerCase().includes(kw) ||
      order.customer_name?.toLowerCase().includes(kw) ||
      order.customer_phone?.includes(kw) ||
      order.new_phone_number?.includes(kw) ||
      order.profiles?.name?.toLowerCase().includes(kw) ||
      order.products?.name?.toLowerCase().includes(kw)
    );
  });

  const pendingCount = orders.filter(o => o.status === 'pending').length;
  const completedCount = orders.filter(o => o.status === 'completed').length;
  const totalAmount = orders.reduce((sum, o) => sum + parseFloat(o.total_amount || '0'), 0);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">号卡报单</h1>
        <p className="text-slate-500 mt-1">代理提交的线下号卡报单汇总，审核请在订单管理中处理</p>
      </div>

      {/* 统计卡片 */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card>
          <CardContent className="pt-5">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-amber-50 flex items-center justify-center">
                <Clock className="w-5 h-5 text-amber-600" />
              </div>
              <div>
                <p className="text-2xl font-bold text-slate-900">{pendingCount}</p>
                <p className="text-xs text-slate-500">待审核</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-5">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-green-50 flex items-center justify-center">
                <CheckCircle className="w-5 h-5 text-green-600" />
              </div>
              <div>
                <p className="text-2xl font-bold text-slate-900">{completedCount}</p>
                <p className="text-xs text-slate-500">已完成</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-5">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-blue-50 flex items-center justify-center">
                <CreditCard className="w-5 h-5 text-blue-600" />
              </div>
              <div>
                <p className="text-2xl font-bold text-red-600">¥{totalAmount.toFixed(2)}</p>
                <p className="text-xs text-slate-500">报单总额</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* 新建报单按钮 */}
      <div className="flex justify-end mb-3">
        <Button onClick={() => router.push('/agent/report')} className="bg-[#0d6efd] hover:bg-[#0b5ed7]">
          <Plus className="h-4 w-4 mr-2" />
          新建报单
        </Button>
      </div>

      <Card>
        <CardHeader>
          <div className="flex items-center gap-4 flex-wrap">
            <select
              className="h-9 px-3 rounded-md border border-slate-200 bg-white text-sm"
              value={status}
              onChange={(e) => setStatus(e.target.value)}
            >
              <option value="">全部状态</option>
              {Object.entries(STATUS_MAP).map(([key, val]) => (
                <option key={key} value={key}>{val.label}</option>
              ))}
            </select>
            <div className="relative flex-1 min-w-[200px] max-w-sm">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
              <input
                type="text"
                className="w-full h-9 pl-9 pr-3 rounded-md border border-slate-200 bg-white text-sm outline-none focus:border-blue-500"
                placeholder="搜索订单号/姓名/手机号/代理..."
                value={searchKeyword}
                onChange={(e) => setSearchKeyword(e.target.value)}
              />
            </div>
            <Button variant="outline" size="sm" onClick={handleExportExcel} className="ml-auto">
              <Upload className="h-4 w-4 mr-2 rotate-180" />
              导出 Excel
            </Button>
          </div>
        </CardHeader>
        <CardContent>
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
                    <th className="text-left py-3 px-4 font-medium text-slate-500">代理</th>
                    <th className="text-left py-3 px-4 font-medium text-slate-500">商品</th>
                    <th className="text-left py-3 px-4 font-medium text-slate-500">新办号码</th>
                    <th className="text-left py-3 px-4 font-medium text-slate-500">用户姓名</th>
                    <th className="text-left py-3 px-4 font-medium text-slate-500">联系方式</th>
                    <th className="text-right py-3 px-4 font-medium text-slate-500">金额</th>
                    <th className="text-center py-3 px-4 font-medium text-slate-500">状态</th>
                    <th className="text-center py-3 px-4 font-medium text-slate-500">报单时间</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredOrders.map((order) => (
                    <tr key={order.id} className="border-b border-slate-100 hover:bg-slate-50">
                      <td className="py-3 px-4 font-mono text-xs">{order.order_no}</td>
                      <td className="py-3 px-4">{order.profiles?.name || '-'}</td>
                      <td className="py-3 px-4">{order.products?.name || '-'}</td>
                      <td className="py-3 px-4 font-mono text-blue-600">{order.new_phone_number || '-'}</td>
                      <td className="py-3 px-4">{order.customer_name || '-'}</td>
                      <td className="py-3 px-4 font-mono">{order.customer_phone || '-'}</td>
                      <td className="py-3 px-4 text-right font-mono">¥{parseFloat(order.total_amount).toFixed(2)}</td>
                      <td className="py-3 px-4 text-center">
                        <span className={`px-2 py-1 rounded-full text-xs ${STATUS_MAP[order.status]?.color || ''}`}>
                          {STATUS_MAP[order.status]?.label || order.status}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-center text-xs text-slate-500">
                        {order.created_at ? new Date(order.created_at).toLocaleString('zh-CN', {
                          year: 'numeric',
                          month: '2-digit',
                          day: '2-digit',
                          hour: '2-digit',
                          minute: '2-digit'
                        }) : '-'}
                      </td>
                    </tr>
                  ))}
                  {filteredOrders.length === 0 && (
                    <tr>
                      <td colSpan={9} className="py-8 text-center text-slate-400">暂无报单记录</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
