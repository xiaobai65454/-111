'use client';

import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Search,
  ChevronDown,
  MapPin,
  Star,
  Shield,
  Zap,
  Phone,
  Clock,
  Tag,
  CheckCircle,
  ArrowLeft,
  Wifi,
  Signal,
  CreditCard,
} from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { useRouter } from 'next/navigation';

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
  main_image: string;
  promo_url: string;
  status: string;
  tags: string;
}

export default function CustomerPage() {
  const { toast } = useToast();
  const router = useRouter();
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [operatorFilter, setOperatorFilter] = useState('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [sortBy, setSortBy] = useState('default');
  const [showFilter, setShowFilter] = useState(false);

  useEffect(() => {
    fetchProducts();
  }, [operatorFilter, sortBy]);

  const fetchProducts = async () => {
    try {
      const params = new URLSearchParams();
      if (operatorFilter && operatorFilter !== 'all') params.append('operator', operatorFilter);
      if (searchTerm) params.append('search', searchTerm);
      params.append('status', 'active');

      const res = await fetch(`/api/products?${params.toString()}`);
      const data = await res.json();
      let sortedProducts = data.products || [];

      // 排序
      if (sortBy === 'price_asc') {
        sortedProducts = sortedProducts.sort((a: Product, b: Product) =>
          parseFloat(a.monthly_rent) - parseFloat(b.monthly_rent)
        );
      } else if (sortBy === 'price_desc') {
        sortedProducts = sortedProducts.sort((a: Product, b: Product) =>
          parseFloat(b.monthly_rent) - parseFloat(a.monthly_rent)
        );
      } else if (sortBy === 'data_desc') {
        sortedProducts = sortedProducts.sort((a: Product, b: Product) =>
          parseFloat(b.general_data || '0') - parseFloat(a.general_data || '0')
        );
      }

      setProducts(sortedProducts);
    } catch (error) {
      console.error('Failed to fetch products:', error);
    } finally {
      setLoading(false);
    }
  };

  const getOperatorIcon = (operator: string) => {
    switch (operator) {
      case '移动':
        return <Signal className="h-4 w-4" />;
      case '联通':
        return <Wifi className="h-4 w-4" />;
      case '电信':
        return <Zap className="h-4 w-4" />;
      case '广电':
        return <Phone className="h-4 w-4" />;
      default:
        return <Tag className="h-4 w-4" />;
    }
  };

  const getOperatorColor = (operator: string) => {
    switch (operator) {
      case '移动':
        return 'text-blue-600 bg-blue-50';
      case '联通':
        return 'text-red-600 bg-red-50';
      case '电信':
        return 'text-green-600 bg-green-50';
      case '广电':
        return 'text-purple-600 bg-purple-50';
      default:
        return 'text-gray-600 bg-gray-50';
    }
  };

  const handleOrder = (product: Product) => {
    // 跳转到下单页面
    router.push(`/customer/order?productId=${product.id}`);
  };

  return (
    <div className="min-h-screen bg-[#F0F5FF]">
      {/* 顶部店铺信息 */}
      <div className="bg-gradient-to-r from-[#1890FF] to-[#1677FF] text-white">
        <div className="px-4 py-6">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-16 h-16 bg-white/20 rounded-xl flex items-center justify-center">
              <Shield className="h-8 w-8" />
            </div>
            <div className="flex-1">
              <h1 className="text-xl font-bold">官方通信产品整合店</h1>
              <div className="flex items-center gap-2 mt-1">
                <div className="flex items-center gap-1">
                  <Star className="h-4 w-4 fill-yellow-400 text-yellow-400" />
                  <span className="text-sm">4.98</span>
                </div>
                <span className="text-sm text-white/80">官方正品保障</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 地区选择 */}
      <div className="bg-white px-4 py-3 border-b">
        <button
          onClick={() => toast({ title: '功能开发中', description: '地区选择功能即将上线' })}
          className="flex items-center gap-2 text-gray-700"
        >
          <MapPin className="h-4 w-4 text-[#1677FF]" />
          <span className="font-medium">北京</span>
          <ChevronDown className="h-4 w-4" />
        </button>
      </div>

      {/* 筛选条件 */}
      <div className="bg-white px-4 py-3 border-b">
        <div className="flex items-center gap-4">
          <button
            onClick={() => setShowFilter(!showFilter)}
            className="flex items-center gap-1 text-gray-700"
          >
            <span>优惠月租</span>
            <ChevronDown className={`h-4 w-4 transition-transform ${showFilter ? 'rotate-180' : ''}`} />
          </button>
          <button
            onClick={() => setSortBy('data_desc')}
            className="flex items-center gap-1 text-gray-700"
          >
            <span>可用流量</span>
            <ChevronDown className="h-4 w-4" />
          </button>
          <button
            onClick={() => setSortBy('price_asc')}
            className="flex items-center gap-1 text-gray-700"
          >
            <span>通话时长</span>
            <ChevronDown className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* 运营商Tab */}
      <div className="bg-white px-4 py-3 border-b">
        <Tabs value={operatorFilter} onValueChange={setOperatorFilter}>
          <TabsList className="w-full bg-transparent p-0 h-auto">
            <TabsTrigger
              value="all"
              className="flex-1 data-[state=active]:bg-transparent data-[state=active]:shadow-none data-[state=active]:text-[#1677FF] data-[state=active]:font-bold"
            >
              精选
            </TabsTrigger>
            <TabsTrigger
              value="电信"
              className="flex-1 data-[state=active]:bg-transparent data-[state=active]:shadow-none data-[state=active]:text-[#1677FF] data-[state=active]:font-bold"
            >
              电信
            </TabsTrigger>
            <TabsTrigger
              value="联通"
              className="flex-1 data-[state=active]:bg-transparent data-[state=active]:shadow-none data-[state=active]:text-[#1677FF] data-[state=active]:font-bold"
            >
              联通
            </TabsTrigger>
            <TabsTrigger
              value="移动"
              className="flex-1 data-[state=active]:bg-transparent data-[state=active]:shadow-none data-[state=active]:text-[#1677FF] data-[state=active]:font-bold"
            >
              移动
            </TabsTrigger>
            <TabsTrigger
              value="广电"
              className="flex-1 data-[state=active]:bg-transparent data-[state=active]:shadow-none data-[state=active]:text-[#1677FF] data-[state=active]:font-bold"
            >
              广电
            </TabsTrigger>
          </TabsList>
        </Tabs>
      </div>

      {/* 分类Tab */}
      <div className="bg-white px-4 py-3 border-b">
        <div className="flex items-center gap-6">
          <button className="flex items-center gap-1 text-[#1677FF] font-medium">
            <Tag className="h-4 w-4" />
            <span>全部</span>
          </button>
          <button className="flex items-center gap-1 text-gray-600">
            <Signal className="h-4 w-4" />
            <span>号卡</span>
          </button>
          <button className="flex items-center gap-1 text-gray-600">
            <Wifi className="h-4 w-4" />
            <span>宽带</span>
          </button>
          <button className="flex items-center gap-1 text-gray-600">
            <CreditCard className="h-4 w-4" />
            <span>设备</span>
          </button>
        </div>
      </div>

      {/* 搜索栏 */}
      <div className="bg-white px-4 py-3 border-b">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
          <Input
            placeholder="搜索商品名称..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && fetchProducts()}
            className="pl-10 h-10 bg-gray-50 border-0 rounded-lg"
          />
        </div>
      </div>

      {/* 商品列表 */}
      <div className="p-4 space-y-3">
        {loading ? (
          <div className="flex items-center justify-center py-20">
            <div className="text-gray-400">加载中...</div>
          </div>
        ) : products.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20">
            <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mb-4">
              <Tag className="h-8 w-8 text-gray-400" />
            </div>
            <div className="text-gray-400">暂无数据</div>
          </div>
        ) : (
          products.map((product) => (
            <div key={product.id} className="bg-white rounded-xl p-4 shadow-sm">
              <div className="flex gap-3">
                {/* 左侧流量图 */}
                <div className="w-20 h-24 bg-gradient-to-br from-blue-500 to-blue-600 rounded-xl flex flex-col items-center justify-center flex-shrink-0 relative overflow-hidden">
                  {product.tags?.includes('主推') && (
                    <div className="absolute top-0 right-0 bg-red-500 text-white text-xs px-2 py-0.5 rounded-bl-lg">
                      主推
                    </div>
                  )}
                  <div className="text-white text-2xl font-bold">{product.general_data}G</div>
                  <div className="text-white/80 text-xs">通用流量</div>
                </div>

                {/* 右侧信息 */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between mb-2">
                    <h3 className="font-bold text-gray-900">{product.name}</h3>
                    <Badge className={`${getOperatorColor(product.operator)} border-0`}>
                      {getOperatorIcon(product.operator)}
                      <span className="ml-1">{product.operator}</span>
                    </Badge>
                  </div>

                  <div className="space-y-1.5 text-sm text-gray-600 mb-3">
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
                      {product.area_limit && (
                        <span className="text-gray-400">| {product.area_limit}</span>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <CheckCircle className="h-4 w-4 text-green-500" />
                      <span className="text-sm text-gray-500">官方正品</span>
                    </div>
                    <Button
                      onClick={() => handleOrder(product)}
                      className="bg-[#1677FF] hover:bg-[#1677FF]/90 text-white"
                    >
                      立即办理
                    </Button>
                  </div>
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      {/* 返回首页按钮 */}
      <div className="fixed bottom-6 left-4">
        <Button
          variant="outline"
          size="icon"
          className="rounded-full w-12 h-12 bg-white shadow-lg"
          onClick={() => router.push('/')}
        >
          <ArrowLeft className="h-5 w-5" />
        </Button>
      </div>
    </div>
  );
}
