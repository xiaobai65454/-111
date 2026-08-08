'use client';

import { useEffect, useState } from 'react';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Eye, Upload, Phone, User, CreditCard, Search, CheckCircle, XCircle, Clock } from 'lucide-react';
import * as XLSX from 'xlsx';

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

const REVIEW_STATUS_OPTIONS = [
  { value: 'pending', label: '待审核' },
  { value: 'approved', label: '已开卡' },
  { value: 'shipped', label: '已寄出' },
  { value: 'completed', label: '已完成（结算佣金）' },
  { value: 'cancelled', label: '已取消' },
];

export default function ReportOrdersPage() {
  const [orders, setOrders] = useState<ReportOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [status, setStatus] = useState('');
  const [searchKeyword, setSearchKeyword] = useState('');
  const [detailDialog, setDetailDialog] = useState(false);
  const [reviewDialog, setReviewDialog] = useState(false);
  const [selectedOrder, setSelectedOrder] = useState<ReportOrder | null>(null);
  const [newStatus, setNewStatus] = useState('');
  const [adminRemark, setAdminRemark] = useState('');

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
      '管理备注': order.admin_remark || '',
    }));

    const worksheet = XLSX.utils.json_to_sheet(exportData);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, '号卡报单');
    XLSX.writeFile(workbook, `号卡报单_${new Date().toISOString().slice(0, 10)}.xlsx`);
  };

  const handleReview = async () => {
    if (!selectedOrder) return;
    try {
      const res = await fetch(`/api/orders/${selectedOrder.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: newStatus, admin_remark: adminRemark }),
      });
      if (res.ok) {
        setReviewDialog(false);
        setDetailDialog(false);
        fetchOrders();
      }
    } catch (err) {
      console.error('Failed to review order:', err);
    }
  };

  const openReviewDialog = (order: ReportOrder) => {
    setSelectedOrder(order);
    setNewStatus(order.status);
    setAdminRemark(order.admin_remark || '');
    setReviewDialog(true);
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

  // Stats
  const pendingCount = orders.filter(o => o.status === 'pending').length;
  const completedCount = orders.filter(o => o.status === 'completed').length;
  const totalAmount = orders.reduce((sum, o) => sum + parseFloat(o.total_amount || '0'), 0);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">号卡报单</h1>
        <p className="text-slate-500 mt-1">审核代理提交的线下号卡报单，完成后自动结算佣金</p>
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
                    <th className="text-center py-3 px-4 font-medium text-slate-500">操作</th>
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
                      <td className="py-3 px-4 text-center">
                        <div className="flex items-center justify-center gap-1">
                          <Button variant="ghost" size="sm" onClick={() => { setSelectedOrder(order); setDetailDialog(true); }}>
                            <Eye className="h-4 w-4 mr-1" />
                            详情
                          </Button>
                          {order.status === 'pending' && (
                            <Button variant="ghost" size="sm" className="text-blue-600" onClick={() => openReviewDialog(order)}>
                              <CheckCircle className="h-4 w-4 mr-1" />
                              审核
                            </Button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                  {filteredOrders.length === 0 && (
                    <tr>
                      <td colSpan={10} className="py-8 text-center text-slate-400">暂无报单记录</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* 详情弹窗 */}
      {detailDialog && selectedOrder && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4" onClick={() => setDetailDialog(false)}>
          <div className="bg-white rounded-xl p-6 w-full max-w-md max-h-[90vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold">报单详情</h3>
              <span className={`px-2 py-1 rounded-full text-xs ${STATUS_MAP[selectedOrder.status]?.color || ''}`}>
                {STATUS_MAP[selectedOrder.status]?.label || selectedOrder.status}
              </span>
            </div>
            <div className="space-y-3">
              <div className="flex items-center gap-3 p-3 bg-blue-50 rounded-lg">
                <CreditCard className="w-5 h-5 text-blue-600" />
                <div>
                  <p className="text-xs text-blue-600">新办号码</p>
                  <p className="font-mono font-medium text-blue-900">{selectedOrder.new_phone_number || '-'}</p>
                </div>
              </div>
              <div className="flex items-center gap-3 p-3 bg-green-50 rounded-lg">
                <User className="w-5 h-5 text-green-600" />
                <div>
                  <p className="text-xs text-green-600">用户姓名</p>
                  <p className="font-medium text-green-900">{selectedOrder.customer_name || '-'}</p>
                </div>
              </div>
              <div className="flex items-center gap-3 p-3 bg-purple-50 rounded-lg">
                <Phone className="w-5 h-5 text-purple-600" />
                <div>
                  <p className="text-xs text-purple-600">联系方式</p>
                  <p className="font-mono font-medium text-purple-900">{selectedOrder.customer_phone || '-'}</p>
                </div>
              </div>
              <div className="border-t pt-3 mt-3 space-y-2">
                <div className="flex justify-between text-sm">
                  <span className="text-slate-500">订单号</span>
                  <span className="font-mono text-xs">{selectedOrder.order_no}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-slate-500">商品</span>
                  <span>{selectedOrder.products?.name || '-'}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-slate-500">代理</span>
                  <span>{selectedOrder.profiles?.name || '-'}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-slate-500">报单金额</span>
                  <span className="font-mono text-red-600 font-medium">¥{parseFloat(selectedOrder.total_amount).toFixed(2)}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-slate-500">报单时间</span>
                  <span className="text-xs">{selectedOrder.created_at ? new Date(selectedOrder.created_at).toLocaleString('zh-CN') : '-'}</span>
                </div>
                {selectedOrder.remark && (
                  <div className="text-sm">
                    <span className="text-slate-500">备注：</span>
                    <span>{selectedOrder.remark}</span>
                  </div>
                )}
                {selectedOrder.admin_remark && (
                  <div className="text-sm">
                    <span className="text-slate-500">管理备注：</span>
                    <span>{selectedOrder.admin_remark}</span>
                  </div>
                )}
              </div>
            </div>
            <div className="flex gap-2 mt-4">
              {selectedOrder.status === 'pending' && (
                <Button
                  className="flex-1 bg-[#1677FF] text-white"
                  onClick={() => { setDetailDialog(false); openReviewDialog(selectedOrder); }}
                >
                  审核处理
                </Button>
              )}
              <Button variant="outline" className="flex-1" onClick={() => setDetailDialog(false)}>
                关闭
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* 审核弹窗 */}
      {reviewDialog && selectedOrder && (
        <div className="fixed inset-0 bg-black/50 z-[60] flex items-center justify-center p-4" onClick={() => setReviewDialog(false)}>
          <div className="bg-white rounded-xl p-6 w-full max-w-md" onClick={(e) => e.stopPropagation()}>
            <h3 className="text-lg font-bold mb-1">审核报单</h3>
            <p className="text-sm text-slate-500 mb-4">
              订单：{selectedOrder.order_no} | {selectedOrder.products?.name}
            </p>

            {/* 报单信息摘要 */}
            <div className="bg-slate-50 rounded-lg p-3 mb-4 space-y-1 text-sm">
              <div className="flex justify-between">
                <span className="text-slate-500">新办号码</span>
                <span className="font-mono text-blue-600">{selectedOrder.new_phone_number}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">用户姓名</span>
                <span>{selectedOrder.customer_name}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">联系方式</span>
                <span className="font-mono">{selectedOrder.customer_phone}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">报单金额</span>
                <span className="font-mono text-red-600">¥{parseFloat(selectedOrder.total_amount).toFixed(2)}</span>
              </div>
            </div>

            <div className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-sm font-medium text-slate-700">审核状态</label>
                <select
                  className="w-full h-10 px-3 rounded-lg border border-slate-200 bg-white text-sm"
                  value={newStatus}
                  onChange={(e) => setNewStatus(e.target.value)}
                >
                  {REVIEW_STATUS_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>{opt.label}</option>
                  ))}
                </select>
                {newStatus === 'completed' && (
                  <p className="text-xs text-green-600 mt-1">审核为"已完成"后，系统将自动计算并分配多级佣金</p>
                )}
              </div>
              <div className="space-y-1.5">
                <label className="text-sm font-medium text-slate-700">管理备注</label>
                <textarea
                  className="w-full h-20 px-3 py-2 rounded-lg border border-slate-200 text-sm resize-none"
                  value={adminRemark}
                  onChange={(e) => setAdminRemark(e.target.value)}
                  placeholder="选填，审核备注信息"
                />
              </div>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  className="flex-1"
                  onClick={() => setReviewDialog(false)}
                >
                  取消
                </Button>
                <Button
                  className="flex-1 bg-[#1677FF] text-white"
                  onClick={handleReview}
                >
                  确认审核
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
