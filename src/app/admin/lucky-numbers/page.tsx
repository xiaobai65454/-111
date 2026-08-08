'use client';

import { useState, useEffect } from 'react';
import { useAuth } from '@/lib/auth-context';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useToast } from '@/hooks/use-toast';
import { Badge } from '@/components/ui/badge';
import { Gem, Plus, Search, Trash2, Edit3, Download } from 'lucide-react';
import * as XLSX from 'xlsx';

const levelMap: Record<string, { label: string; className: string }> = {
  normal: { label: '普通', className: 'bg-gray-100 text-gray-600' },
  pretty: { label: '靓号', className: 'bg-[#f0f9ff] text-[#1890ff]' },
  premium: { label: '精品', className: 'bg-[#f9f0ff] text-[#722ed1]' },
  super: { label: '超级', className: 'bg-[#fff7e6] text-[#fa8c16]' },
  king: { label: '至尊', className: 'bg-[#fff2f0] text-[#f5222d]' },
};

const statusMap: Record<string, { label: string; className: string }> = {
  available: { label: '可售', className: 'bg-[#f6ffed] text-[#52c41a]' },
  reserved: { label: '已预留', className: 'bg-[#fff7e6] text-[#fa8c16]' },
  sold: { label: '已售', className: 'bg-[#f0f0f0] text-[#999]' },
};

export default function LuckyNumbersPage() {
  const { getAuthHeaders } = useAuth();
  const { toast } = useToast();
  const [numbers, setNumbers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [showAdd, setShowAdd] = useState(false);
  const [form, setForm] = useState({
    number: '',
    pattern: '',
    level: 'pretty',
    price: '',
    operator: '移动',
  });

  useEffect(() => {
    loadNumbers();
  }, [statusFilter]);

  const loadNumbers = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (statusFilter !== 'all') params.set('status', statusFilter);
      const res = await fetch(`/api/lucky-numbers?${params}`, { headers: await getAuthHeaders() });
      if (res.ok) {
        const data = await res.json();
        setNumbers(data.data || []);
      }
    } catch (err) {
      console.error('加载失败', err);
    } finally {
      setLoading(false);
    }
  };

  const handleAdd = async () => {
    if (!form.number.trim()) {
      toast({ title: '请输入号码', variant: 'destructive' });
      return;
    }
    try {
      const res = await fetch('/api/lucky-numbers', {
        method: 'POST',
        headers: { ...(await getAuthHeaders()), 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      if (res.ok) {
        toast({ title: '添加成功' });
        setShowAdd(false);
        setForm({ number: '', pattern: '', level: 'pretty', price: '', operator: '移动' });
        loadNumbers();
      } else {
        const err = await res.json();
        toast({ title: err.error || '添加失败', variant: 'destructive' });
      }
    } catch (err) {
      toast({ title: '添加失败', variant: 'destructive' });
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('确定删除该号码？')) return;
    try {
      const res = await fetch(`/api/lucky-numbers/${id}`, {
        method: 'DELETE',
        headers: await getAuthHeaders(),
      });
      if (res.ok) {
        toast({ title: '删除成功' });
        loadNumbers();
      }
    } catch (err) {
      toast({ title: '删除失败', variant: 'destructive' });
    }
  };

  const handleExport = () => {
    const ws = XLSX.utils.json_to_sheet(numbers);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, '靓号池');
    XLSX.writeFile(wb, '靓号池.xlsx');
  };

  const filteredNumbers = numbers.filter((n: any) =>
    n.number?.includes(search) || n.pattern?.includes(search)
  );

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Gem className="h-6 w-6 text-[#722ed1]" />
          <div>
            <h1 className="text-xl font-bold">靓号管理</h1>
            <p className="text-sm text-[#999]">靓号池管理，支持号码分级和定价</p>
          </div>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={handleExport}>
            <Download className="h-3 w-3 mr-1" />导出
          </Button>
          <Button size="sm" onClick={() => setShowAdd(true)}>
            <Plus className="h-3 w-3 mr-1" />添加号码
          </Button>
        </div>
      </div>

      {/* Filter */}
      <Card className="p-4">
        <div className="flex items-center gap-4">
          <div className="relative flex-1 max-w-xs">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#999]" />
            <Input
              placeholder="搜索号码..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9"
            />
          </div>
          <div className="flex gap-1">
            {[
              { key: 'all', label: '全部' },
              { key: 'available', label: '可售' },
              { key: 'reserved', label: '已预留' },
              { key: 'sold', label: '已售' },
            ].map((item) => (
              <button
                key={item.key}
                onClick={() => setStatusFilter(item.key)}
                className={`px-3 py-1.5 rounded-full text-xs font-medium transition-all ${
                  statusFilter === item.key
                    ? 'bg-[#1677FF] text-white'
                    : 'bg-[#f5f5f5] text-[#666] hover:bg-[#eee]'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>
      </Card>

      {/* Add form */}
      {showAdd && (
        <Card className="p-5 border-2 border-[#1677FF]">
          <h3 className="font-semibold mb-4 flex items-center gap-2">
            <Plus className="h-4 w-4 text-[#1677FF]" />添加靓号
          </h3>
          <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
            <div>
              <label className="text-xs text-[#999] mb-1 block">手机号码 *</label>
              <Input
                placeholder="13812345678"
                value={form.number}
                onChange={(e) => setForm({ ...form, number: e.target.value })}
              />
            </div>
            <div>
              <label className="text-xs text-[#999] mb-1 block">号码规则</label>
              <Input
                placeholder="AABB/ABAB"
                value={form.pattern}
                onChange={(e) => setForm({ ...form, pattern: e.target.value })}
              />
            </div>
            <div>
              <label className="text-xs text-[#999] mb-1 block">等级</label>
              <select
                value={form.level}
                onChange={(e) => setForm({ ...form, level: e.target.value })}
                className="w-full h-10 rounded-lg border border-[#e5e7eb] px-3 text-sm"
              >
                <option value="normal">普通</option>
                <option value="pretty">靓号</option>
                <option value="premium">精品</option>
                <option value="super">超级</option>
                <option value="king">至尊</option>
              </select>
            </div>
            <div>
              <label className="text-xs text-[#999] mb-1 block">价格</label>
              <Input
                placeholder="0"
                type="number"
                value={form.price}
                onChange={(e) => setForm({ ...form, price: e.target.value })}
              />
            </div>
            <div>
              <label className="text-xs text-[#999] mb-1 block">运营商</label>
              <select
                value={form.operator}
                onChange={(e) => setForm({ ...form, operator: e.target.value })}
                className="w-full h-10 rounded-lg border border-[#e5e7eb] px-3 text-sm"
              >
                <option value="移动">移动</option>
                <option value="联通">联通</option>
                <option value="电信">电信</option>
                <option value="广电">广电</option>
              </select>
            </div>
          </div>
          <div className="flex gap-2 mt-4">
            <Button onClick={handleAdd}>确认添加</Button>
            <Button variant="outline" onClick={() => setShowAdd(false)}>取消</Button>
          </div>
        </Card>
      )}

      {/* Table */}
      <Card className="p-0 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="bg-[#fafafa] text-left">
                <th className="px-4 py-3 text-xs font-medium text-[#999]">号码</th>
                <th className="px-4 py-3 text-xs font-medium text-[#999]">规则</th>
                <th className="px-4 py-3 text-xs font-medium text-[#999]">等级</th>
                <th className="px-4 py-3 text-xs font-medium text-[#999]">运营商</th>
                <th className="px-4 py-3 text-xs font-medium text-[#999]">价格</th>
                <th className="px-4 py-3 text-xs font-medium text-[#999]">状态</th>
                <th className="px-4 py-3 text-xs font-medium text-[#999]">操作</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#f0f0f0]">
              {loading ? (
                <tr>
                  <td colSpan={7} className="px-4 py-12 text-center">
                    <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-[#1677FF] mx-auto" />
                  </td>
                </tr>
              ) : filteredNumbers.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-12 text-center text-[#999]">
                    <Gem className="h-8 w-8 mx-auto mb-2 text-[#ccc]" />
                    暂无靓号数据
                  </td>
                </tr>
              ) : (
                filteredNumbers.map((item: any) => {
                  const levelInfo = levelMap[item.level] || levelMap.normal;
                  const statusInfo = statusMap[item.status] || statusMap.available;
                  return (
                    <tr key={item.id} className="hover:bg-[#fafafa]">
                      <td className="px-4 py-3">
                        <span className="font-mono font-bold text-sm">{item.number}</span>
                      </td>
                      <td className="px-4 py-3 text-sm text-[#666]">{item.pattern || '-'}</td>
                      <td className="px-4 py-3">
                        <Badge className={`text-xs ${levelInfo.className}`}>{levelInfo.label}</Badge>
                      </td>
                      <td className="px-4 py-3 text-sm">{item.operator || '-'}</td>
                      <td className="px-4 py-3 text-sm font-bold text-[#ff3d63]">
                        {Number(item.price) > 0 ? `¥${Number(item.price).toFixed(2)}` : '免费'}
                      </td>
                      <td className="px-4 py-3">
                        <Badge className={`text-xs ${statusInfo.className}`}>{statusInfo.label}</Badge>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex gap-2">
                          <Button variant="ghost" size="sm" onClick={() => handleDelete(item.id)}>
                            <Trash2 className="h-3 w-3 text-[#f5222d]" />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}