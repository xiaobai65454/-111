'use client';

import { useAuth } from '@/lib/auth-context';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  Wallet,
  TrendingUp,
  Users,
  ShoppingCart,
  Package,
  FileText,
  UserCircle,
  DollarSign,
  Bell,
  QrCode,
  Copy,
  CheckCircle2,
  ArrowUpRight,
  ArrowDownRight,
} from 'lucide-react';
import { cn } from '@/lib/utils';

export default function AgentHomePage() {
  const { profile, getAuthHeaders } = useAuth();
  const [dashboard, setDashboard] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const fetchDashboard = async () => {
      try {
        const res = await fetch('/api/dashboard', {
          headers: getAuthHeaders(),
        });
        if (res.ok) {
          const data = await res.json();
          setDashboard(data);
        }
      } catch (error) {
        console.error('Failed to fetch dashboard:', error);
      } finally {
        setLoading(false);
      }
    };
    fetchDashboard();
  }, [getAuthHeaders]);

  const handleCopyInvite = () => {
    if (profile?.invite_code) {
      navigator.clipboard.writeText(profile.invite_code);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const formatMoney = (amount: number) => {
    return `¥${(amount || 0).toFixed(2)}`;
  };

  const quickActions = [
    { href: '/agent/orders', label: '商品', icon: Package, color: 'bg-blue-100 text-blue-600' },
    { href: '/agent/orders', label: '订单', icon: FileText, color: 'bg-green-100 text-green-600' },
    { href: '/agent/team', label: '代理', icon: Users, color: 'bg-purple-100 text-purple-600' },
    { href: '/agent/withdraw', label: '财务', icon: DollarSign, color: 'bg-orange-100 text-orange-600' },
  ];

  const dataCards = [
    { label: '今日激活', value: dashboard?.todayOrders || 0, icon: TrendingUp, color: 'text-blue-600', bg: 'bg-blue-50' },
    { label: '昨日激活', value: dashboard?.yesterdayOrders || 0, icon: ArrowUpRight, color: 'text-green-600', bg: 'bg-green-50' },
    { label: '累计激活', value: dashboard?.totalOrders || 0, icon: CheckCircle2, color: 'text-purple-600', bg: 'bg-purple-50' },
    { label: '号卡总数', value: dashboard?.totalProducts || 0, icon: Package, color: 'text-orange-600', bg: 'bg-orange-50' },
  ];

  return (
    <div className="min-h-screen bg-[#F0F5FF] pb-20">
      {/* 顶部用户信息区 */}
      <div className="bg-gradient-to-r from-[#1890FF] to-[#1677FF] px-4 pt-6 pb-8 text-white">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-full bg-white/20 flex items-center justify-center backdrop-blur-sm">
              <UserCircle className="w-8 h-8" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-medium text-lg">{profile?.name || '用户'}</span>
                <span className="px-2 py-0.5 bg-white/20 rounded text-xs backdrop-blur-sm">已实名</span>
              </div>
              <p className="text-xs text-white/70 mt-0.5">{profile?.email}</p>
            </div>
          </div>
          <button className="p-2 hover:bg-white/10 rounded-full transition-colors">
            <QrCode className="w-5 h-5" />
          </button>
        </div>

        {/* 余额显示 */}
        <div className="mt-4">
          <p className="text-xs text-white/70 mb-1">累计收益 (元)</p>
          <p className="text-3xl font-bold font-mono">
            {formatMoney(dashboard?.totalCommissions || profile?.balance || 0)}
          </p>
        </div>
      </div>

      {/* 数据卡片区 */}
      <div className="px-4 -mt-4">
        <div className="grid grid-cols-2 gap-3">
          {dataCards.map((card, index) => (
            <div
              key={index}
              className="bg-white rounded-xl p-4 shadow-sm"
              style={{ boxShadow: '0 2px 8px rgba(0,0,0,0.06)' }}
            >
              <div className={cn('w-8 h-8 rounded-lg flex items-center justify-center mb-2', card.bg)}>
                <card.icon className={cn('w-4 h-4', card.color)} />
              </div>
              <p className="text-2xl font-bold font-mono text-gray-900">{card.value}</p>
              <p className="text-xs text-gray-500 mt-1">{card.label}</p>
            </div>
          ))}
        </div>
      </div>

      {/* 快捷功能区 */}
      <div className="px-4 mt-4">
        <div
          className="bg-white rounded-xl p-4"
          style={{ boxShadow: '0 2px 8px rgba(0,0,0,0.06)' }}
        >
          <div className="grid grid-cols-4 gap-4">
            {quickActions.map((action, index) => (
              <Link key={index} href={action.href} className="flex flex-col items-center gap-2">
                <div className={cn('w-12 h-12 rounded-full flex items-center justify-center', action.color)}>
                  <action.icon className="w-6 h-6" />
                </div>
                <span className="text-xs text-gray-600">{action.label}</span>
              </Link>
            ))}
          </div>
        </div>
      </div>

      {/* 收益趋势区 */}
      <div className="px-4 mt-4">
        <div
          className="bg-white rounded-xl p-4"
          style={{ boxShadow: '0 2px 8px rgba(0,0,0,0.06)' }}
        >
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-medium text-gray-900">近期收益</h3>
            <Link href="/agent/commissions" className="text-xs text-[#1677FF]">
              查看全部
            </Link>
          </div>
          <div className="h-40 flex items-center justify-center text-gray-400">
            <div className="text-center">
              <TrendingUp className="w-8 h-8 mx-auto mb-2 opacity-50" />
              <p className="text-sm">暂无数据</p>
            </div>
          </div>
        </div>
      </div>

      {/* 消息通知条 */}
      <div className="px-4 mt-4">
        <div
          className="bg-white rounded-xl p-3 flex items-center justify-between"
          style={{ boxShadow: '0 2px 8px rgba(0,0,0,0.06)' }}
        >
          <div className="flex items-center gap-2">
            <Bell className="w-4 h-4 text-[#1677FF]" />
            <span className="text-sm text-gray-600">您有 3 条新消息</span>
          </div>
          <ArrowUpRight className="w-4 h-4 text-gray-400" />
        </div>
      </div>

      {/* 推荐码区域 */}
      <div className="px-4 mt-4">
        <div
          className="bg-white rounded-xl p-4"
          style={{ boxShadow: '0 2px 8px rgba(0,0,0,0.06)' }}
        >
          <h3 className="font-medium text-gray-900 mb-3">我的推荐码</h3>
          <div className="flex items-center justify-between py-2 border-b border-gray-100">
            <div>
              <p className="text-sm text-gray-600">邀请码</p>
              <p className="font-mono font-medium text-gray-900">{profile?.invite_code || '-'}</p>
            </div>
            <button
              onClick={handleCopyInvite}
              className={cn(
                'px-3 py-1.5 rounded-lg text-xs font-medium transition-colors',
                copied
                  ? 'bg-green-50 text-green-600'
                  : 'bg-red-50 text-red-600 hover:bg-red-100'
              )}
            >
              {copied ? '已复制' : '复制'}
            </button>
          </div>
        </div>
      </div>

      {/* 底部 Tab 栏 */}
      <div className="fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 px-2 py-2 flex justify-around items-center z-50">
        <Link href="/agent" className="flex flex-col items-center gap-1 px-3 py-1">
          <Wallet className="w-5 h-5 text-[#1677FF]" />
          <span className="text-xs text-[#1677FF] font-medium">首页</span>
        </Link>
        <Link href="/agent/orders" className="flex flex-col items-center gap-1 px-3 py-1">
          <FileText className="w-5 h-5 text-gray-400" />
          <span className="text-xs text-gray-400">订单</span>
        </Link>
        <Link href="/agent/orders" className="flex flex-col items-center gap-1 px-3 py-1">
          <ShoppingCart className="w-5 h-5 text-gray-400" />
          <span className="text-xs text-gray-400">商品</span>
        </Link>
        <Link href="/agent/team" className="flex flex-col items-center gap-1 px-3 py-1">
          <Users className="w-5 h-5 text-gray-400" />
          <span className="text-xs text-gray-400">代理</span>
        </Link>
        <Link href="/agent/profile" className="flex flex-col items-center gap-1 px-3 py-1">
          <UserCircle className="w-5 h-5 text-gray-400" />
          <span className="text-xs text-gray-400">我的</span>
        </Link>
      </div>
    </div>
  );
}
