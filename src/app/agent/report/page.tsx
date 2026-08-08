'use client';

import { useEffect, useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/lib/auth-context';
import {
  ArrowLeft,
  Camera,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  FilePlus,
  ImageIcon,
  Loader2,
  MapPin,
  Package,
  Phone,
  Trash2,
  User,
  X,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';

interface Product {
  id: string;
  name: string;
  price: string;
  operator?: string;
  image_url?: string;
  need_photo?: boolean;
  support_select_no?: boolean;
  commission_amount?: string;
}

interface FormErrors {
  product_id?: string;
  customer_name?: string;
  customer_phone?: string;
  customer_id_card?: string;
  customer_address?: string;
  handling_method?: string;
}

const OPERATOR_COLORS: Record<string, string> = {
  '移动': '#e74153',
  '联通': '#e84153',
  '电信': '#0055a4',
  '广电': '#009944',
};

const HANDLING_METHODS = [
  { value: 'offline', label: '线下当面办理' },
  { value: 'wechat', label: '微信沟通办理' },
  { value: 'referral', label: '老客户转介绍' },
  { value: 'other', label: '其他' },
];

// 简单省市区数据
const PROVINCES: Record<string, string[]> = {
  '北京市': ['北京市'],
  '上海市': ['上海市'],
  '天津市': ['天津市'],
  '重庆市': ['重庆市'],
  '广东省': ['广州市', '深圳市', '珠海市', '佛山市', '东莞市', '中山市', '惠州市', '汕头市', '江门市', '湛江市', '肇庆市', '梅州市', '茂名市', '阳江市', '清远市', '韶关市', '揭阳市', '汕尾市', '潮州市', '河源市', '云浮市'],
  '江苏省': ['南京市', '苏州市', '无锡市', '常州市', '南通市', '徐州市', '扬州市', '镇江市', '泰州市', '盐城市', '淮安市', '宿迁市', '连云港市'],
  '浙江省': ['杭州市', '宁波市', '温州市', '嘉兴市', '湖州市', '绍兴市', '金华市', '衢州市', '舟山市', '台州市', '丽水市'],
  '山东省': ['济南市', '青岛市', '淄博市', '枣庄市', '东营市', '烟台市', '潍坊市', '济宁市', '泰安市', '威海市', '日照市', '临沂市', '德州市', '聊城市', '滨州市', '菏泽市'],
  '河南省': ['郑州市', '洛阳市', '开封市', '平顶山市', '安阳市', '鹤壁市', '新乡市', '焦作市', '濮阳市', '许昌市', '漯河市', '三门峡市', '南阳市', '商丘市', '信阳市', '周口市', '驻马店市'],
  '四川省': ['成都市', '绵阳市', '自贡市', '攀枝花市', '泸州市', '德阳市', '广元市', '遂宁市', '内江市', '乐山市', '南充市', '眉山市', '宜宾市', '广安市', '达州市', '雅安市', '巴中市', '资阳市', '阿坝州', '甘孜州', '凉山州'],
  '湖北省': ['武汉市', '黄石市', '十堰市', '宜昌市', '襄阳市', '鄂州市', '荆门市', '孝感市', '荆州市', '黄冈市', '咸宁市', '随州市', '恩施州'],
  '湖南省': ['长沙市', '株洲市', '湘潭市', '衡阳市', '邵阳市', '岳阳市', '常德市', '张家界市', '益阳市', '郴州市', '永州市', '怀化市', '娄底市', '湘西州'],
  '河北省': ['石家庄市', '唐山市', '秦皇岛市', '邯郸市', '邢台市', '保定市', '张家口市', '承德市', '沧州市', '廊坊市', '衡水市'],
  '福建省': ['福州市', '厦门市', '泉州市', '漳州市', '莆田市', '三明市', '南平市', '龙岩市', '宁德市'],
  '安徽省': ['合肥市', '芜湖市', '蚌埠市', '淮南市', '马鞍山市', '淮北市', '铜陵市', '安庆市', '黄山市', '滁州市', '阜阳市', '宿州市', '六安市', '亳州市', '池州市', '宣城市'],
  '江西省': ['南昌市', '景德镇市', '萍乡市', '九江市', '新余市', '鹰潭市', '赣州市', '吉安市', '宜春市', '抚州市', '上饶市'],
  '辽宁省': ['沈阳市', '大连市', '鞍山市', '抚顺市', '本溪市', '丹东市', '锦州市', '营口市', '阜新市', '辽阳市', '盘锦市', '铁岭市', '朝阳市', '葫芦岛市'],
  '黑龙江省': ['哈尔滨市', '齐齐哈尔市', '鸡西市', '鹤岗市', '双鸭山市', '大庆市', '伊春市', '佳木斯市', '七台河市', '牡丹江市', '黑河市', '绥化市', '大兴安岭地区'],
  '吉林省': ['长春市', '吉林市', '四平市', '辽源市', '通化市', '白山市', '松原市', '白城市', '延边州'],
  '山西省': ['太原市', '大同市', '阳泉市', '长治市', '晋城市', '朔州市', '晋中市', '运城市', '忻州市', '临汾市', '吕梁市'],
  '陕西省': ['西安市', '宝鸡市', '咸阳市', '铜川市', '渭南市', '延安市', '汉中市', '榆林市', '安康市', '商洛市'],
  '甘肃省': ['兰州市', '嘉峪关市', '金昌市', '白银市', '天水市', '武威市', '张掖市', '平凉市', '酒泉市', '庆阳市', '定西市', '陇南市', '临夏州', '甘南州'],
  '青海省': ['西宁市', '海东市', '海北州', '黄南州', '海南州', '果洛州', '玉树州', '海西州'],
  '云南省': ['昆明市', '曲靖市', '玉溪市', '保山市', '昭通市', '丽江市', '普洱市', '临沧市', '楚雄州', '红河州', '文山州', '西双版纳州', '大理州', '德宏州', '怒江州', '迪庆州'],
  '贵州省': ['贵阳市', '遵义市', '六盘水市', '安顺市', '毕节市', '铜仁市', '黔西南州', '黔东南州', '黔南州'],
  '海南省': ['海口市', '三亚市', '三沙市', '儋州市', '五指山市', '琼海市', '文昌市', '万宁市', '东方市', '定安县', '屯昌县', '澄迈县', '临高县', '白沙县', '昌江县', '乐东县', '陵水县', '保亭县', '琼中县'],
  '广西壮族自治区': ['南宁市', '柳州市', '桂林市', '梧州市', '北海市', '防城港市', '钦州市', '贵港市', '玉林市', '百色市', '贺州市', '河池市', '来宾市', '崇左市'],
  '内蒙古自治区': ['呼和浩特市', '包头市', '乌海市', '赤峰市', '通辽市', '鄂尔多斯市', '呼伦贝尔市', '巴彦淖尔市', '乌兰察布市', '兴安盟', '锡林郭勒盟', '阿拉善盟'],
  '西藏自治区': ['拉萨市', '日喀则市', '昌都市', '林芝市', '山南市', '那曲市', '阿里地区'],
  '宁夏回族自治区': ['银川市', '石嘴山市', '吴忠市', '固原市', '中卫市'],
  '新疆维吾尔自治区': ['乌鲁木齐市', '克拉玛依市', '吐鲁番市', '哈密市', '昌吉州', '博尔塔拉州', '巴音郭楞州', '阿克苏地区', '克孜勒苏州', '喀什地区', '和田地区', '伊犁州', '塔城地区', '阿勒泰地区'],
};

export default function ManualReportPage() {
  const router = useRouter();
  const { getAuthHeaders } = useAuth();

  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [orderNo, setOrderNo] = useState('');
  const [showProductPicker, setShowProductPicker] = useState(false);
  const [productSearch, setProductSearch] = useState('');

  // Form state
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [customerIdCard, setCustomerIdCard] = useState('');
  const [province, setProvince] = useState('');
  const [city, setCity] = useState('');
  const [detailAddress, setDetailAddress] = useState('');
  const [handlingMethod, setHandlingMethod] = useState('');
  const [handlingOther, setHandlingOther] = useState('');
  const [remark, setRemark] = useState('');
  const [evidenceImages, setEvidenceImages] = useState<string[]>([]);

  const [errors, setErrors] = useState<FormErrors>({});

  const fetchProducts = useCallback(async () => {
    try {
      const res = await fetch('/api/products?status=active');
      const data = await res.json();
      if (data.products) setProducts(data.products);
    } catch (err) {
      console.error('Failed to fetch products:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchProducts();
  }, [fetchProducts]);

  const filteredProducts = products.filter(p => {
    if (!productSearch) return true;
    return p.name.toLowerCase().includes(productSearch.toLowerCase());
  });

  const validateForm = (): boolean => {
    const newErrors: FormErrors = {};

    if (!selectedProduct) newErrors.product_id = '请选择套餐';
    if (!customerName || customerName.length < 2 || customerName.length > 20) {
      newErrors.customer_name = '客户姓名需为2-20个字符';
    }
    if (!customerPhone || !/^1[3-9]\d{9}$/.test(customerPhone)) {
      newErrors.customer_phone = '请输入正确的手机号';
    }
    if (selectedProduct?.need_photo && (!customerIdCard || customerIdCard.length !== 18)) {
      newErrors.customer_id_card = '请输入18位身份证号';
    }
    if (!province || !city || !detailAddress.trim()) {
      newErrors.customer_address = '请填写完整收货地址';
    }
    if (!handlingMethod) newErrors.handling_method = '请选择办理方式';

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files) return;
    const remaining = 3 - evidenceImages.length;
    const toAdd = Array.from(files).slice(0, remaining);
    toAdd.forEach(file => {
      const reader = new FileReader();
      reader.onload = () => {
        setEvidenceImages(prev => [...prev, reader.result as string]);
      };
      reader.readAsDataURL(file);
    });
  };

  const removeImage = (index: number) => {
    setEvidenceImages(prev => prev.filter((_, i) => i !== index));
  };

  const handleSubmit = async () => {
    if (!validateForm()) return;

    setSubmitting(true);
    try {
      const headers = getAuthHeaders();
      const res = await fetch('/api/orders/manual', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...headers },
        body: JSON.stringify({
          product_id: selectedProduct?.id,
          customer_name: customerName,
          customer_phone: customerPhone,
          customer_id_card: customerIdCard || null,
          customer_address: `${province}${city}${detailAddress}`,
          handling_method: handlingMethod,
          handling_other: handlingMethod === 'other' ? handlingOther : null,
          evidence_images: evidenceImages.length > 0 ? evidenceImages : null,
          remark: remark || null,
        }),
      });
      const data = await res.json();
      if (data.order) {
        setOrderNo(data.order.order_no);
        setSubmitted(true);
      } else {
        setErrors({ product_id: data.error || '提交失败' });
      }
    } catch (err) {
      console.error('Submit error:', err);
    } finally {
      setSubmitting(false);
    }
  };

  const resetForm = () => {
    setSelectedProduct(null);
    setCustomerName('');
    setCustomerPhone('');
    setCustomerIdCard('');
    setProvince('');
    setCity('');
    setDetailAddress('');
    setHandlingMethod('');
    setHandlingOther('');
    setRemark('');
    setEvidenceImages([]);
    setErrors({});
    setSubmitted(false);
    setOrderNo('');
  };

  if (submitted) {
    return (
      <div className="min-h-screen bg-[#f5f5f5] flex flex-col">
        <div className="bg-white sticky top-0 z-10 border-b border-gray-100">
          <div className="flex items-center h-12 px-4">
            <button onClick={() => router.push('/agent')} className="p-1">
              <ArrowLeft className="h-5 w-5 text-[#333]" />
            </button>
            <h1 className="flex-1 text-center text-base font-medium text-[#333]">手动报单</h1>
            <div className="w-6" />
          </div>
        </div>

        <div className="flex-1 flex flex-col items-center justify-center px-8 py-16">
          <CheckCircle2 className="h-16 w-16 text-[#52c41a] mb-6" />
          <h2 className="text-xl font-bold text-[#333] mb-2">报单提交成功</h2>
          <p className="text-sm text-[#666] mb-1">订单号：{orderNo}</p>
          <p className="text-sm text-[#999] text-center mb-8">
            等待管理员审核，审核通过后佣金将在订单完成时结算
          </p>
          <div className="flex gap-3 w-full">
            <Button
              variant="outline"
              className="flex-1 rounded-full h-11"
              onClick={resetForm}
            >
              继续报单
            </Button>
            <Button
              className="flex-1 rounded-full h-11 bg-[#0d6efd] hover:bg-[#0b5ed7]"
              onClick={() => router.push('/agent/orders')}
            >
              查看订单
            </Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#f5f5f5] pb-20">
      {/* Header */}
      <div className="bg-white sticky top-0 z-10 border-b border-gray-100">
        <div className="flex items-center h-12 px-4">
          <button onClick={() => router.back()} className="p-1">
            <ArrowLeft className="h-5 w-5 text-[#333]" />
          </button>
          <h1 className="flex-1 text-center text-base font-medium text-[#333]">手动报单</h1>
          <button
            onClick={() => router.push('/agent/report-records')}
            className="text-sm text-[#0d6efd]"
          >
            报单记录
          </button>
        </div>
      </div>

      <div className="px-4 py-3 space-y-3">
        {/* 选择套餐 */}
        <Card className="bg-white p-4 border-0 shadow-[0_0_20px_rgba(0,0,0,0.05)] rounded-lg">
          <Label className="text-sm font-medium text-[#333] mb-2 block">选择套餐 <span className="text-red-500">*</span></Label>
          <button
            onClick={() => setShowProductPicker(true)}
            className={`w-full border-2 border-dashed rounded-lg p-4 flex items-center justify-between transition-colors ${
              selectedProduct ? 'border-[#0d6efd] bg-blue-50/30' : 'border-gray-200'
            }`}
          >
            {selectedProduct ? (
              <>
                <div className="flex items-center gap-3">
                  {selectedProduct.image_url && (
                    <img src={selectedProduct.image_url} alt="" className="w-12 h-12 rounded object-cover" />
                  )}
                  <div className="text-left">
                    <p className="text-sm font-medium text-[#333]">{selectedProduct.name}</p>
                    <p className="text-xs text-[#ff3d63] font-bold">¥{selectedProduct.price}/月</p>
                  </div>
                </div>
                <ChevronDown className="h-4 w-4 text-gray-400" />
              </>
            ) : (
              <>
                <span className="text-sm text-[#999]">请选择套餐</span>
                <ChevronDown className="h-4 w-4 text-gray-400" />
              </>
            )}
          </button>
          {errors.product_id && <p className="text-xs text-red-500 mt-1">{errors.product_id}</p>}
        </Card>

        {/* 客户姓名 */}
        <Card className="bg-white p-4 border-0 shadow-[0_0_20px_rgba(0,0,0,0.05)] rounded-lg">
          <Label className="text-sm font-medium text-[#333] mb-2 block">客户姓名 <span className="text-red-500">*</span></Label>
          <div className="flex items-center gap-2">
            <User className="h-4 w-4 text-gray-400" />
            <Input
              placeholder="请输入客户真实姓名"
              value={customerName}
              onChange={e => setCustomerName(e.target.value)}
              className="border-0 p-0 h-auto focus-visible:ring-0"
            />
          </div>
          {errors.customer_name && <p className="text-xs text-red-500 mt-1">{errors.customer_name}</p>}
        </Card>

        {/* 联系电话 */}
        <Card className="bg-white p-4 border-0 shadow-[0_0_20px_rgba(0,0,0,0.05)] rounded-lg">
          <Label className="text-sm font-medium text-[#333] mb-2 block">联系电话 <span className="text-red-500">*</span></Label>
          <div className="flex items-center gap-2">
            <Phone className="h-4 w-4 text-gray-400" />
            <Input
              type="tel"
              placeholder="请输入客户手机号"
              value={customerPhone}
              onChange={e => setCustomerPhone(e.target.value)}
              className="border-0 p-0 h-auto focus-visible:ring-0"
              maxLength={11}
            />
          </div>
          {errors.customer_phone && <p className="text-xs text-red-500 mt-1">{errors.customer_phone}</p>}
        </Card>

        {/* 身份证号 */}
        {selectedProduct?.need_photo && (
          <Card className="bg-white p-4 border-0 shadow-[0_0_20px_rgba(0,0,0,0.05)] rounded-lg">
            <Label className="text-sm font-medium text-[#333] mb-2 block">身份证号 <span className="text-red-500">*</span></Label>
            <div className="flex items-center gap-2">
              <FilePlus className="h-4 w-4 text-gray-400" />
              <Input
                placeholder="请输入客户身份证号"
                value={customerIdCard}
                onChange={e => setCustomerIdCard(e.target.value)}
                className="border-0 p-0 h-auto focus-visible:ring-0"
                maxLength={18}
              />
            </div>
            {errors.customer_id_card && <p className="text-xs text-red-500 mt-1">{errors.customer_id_card}</p>}
          </Card>
        )}

        {/* 收货地址 */}
        <Card className="bg-white p-4 border-0 shadow-[0_0_20px_rgba(0,0,0,0.05)] rounded-lg">
          <Label className="text-sm font-medium text-[#333] mb-2 block">收货地址 <span className="text-red-500">*</span></Label>
          <div className="space-y-2">
            <div className="flex gap-2">
              <select
                value={province}
                onChange={e => { setProvince(e.target.value); setCity(''); }}
                className="flex-1 border border-gray-200 rounded-lg px-3 py-2 text-sm bg-white"
              >
                <option value="">选择省份</option>
                {Object.keys(PROVINCES).map(p => (
                  <option key={p} value={p}>{p}</option>
                ))}
              </select>
              <select
                value={city}
                onChange={e => setCity(e.target.value)}
                className="flex-1 border border-gray-200 rounded-lg px-3 py-2 text-sm bg-white"
                disabled={!province}
              >
                <option value="">选择城市</option>
                {province && PROVINCES[province]?.map(c => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>
            <div className="flex items-center gap-2">
              <MapPin className="h-4 w-4 text-gray-400" />
              <Input
                placeholder="请输入详细收货地址（街道、门牌号等）"
                value={detailAddress}
                onChange={e => setDetailAddress(e.target.value)}
                className="border-0 p-0 h-auto focus-visible:ring-0"
              />
            </div>
          </div>
          {errors.customer_address && <p className="text-xs text-red-500 mt-1">{errors.customer_address}</p>}
        </Card>

        {/* 办理方式 */}
        <Card className="bg-white p-4 border-0 shadow-[0_0_20px_rgba(0,0,0,0.05)] rounded-lg">
          <Label className="text-sm font-medium text-[#333] mb-3 block">办理方式 <span className="text-red-500">*</span></Label>
          <RadioGroup value={handlingMethod} onValueChange={setHandlingMethod}>
            {HANDLING_METHODS.map(m => (
              <div key={m.value} className="flex items-center space-x-2 py-1">
                <RadioGroupItem value={m.value} id={m.value} />
                <Label htmlFor={m.value} className="text-sm text-[#333] cursor-pointer">{m.label}</Label>
              </div>
            ))}
          </RadioGroup>
          {handlingMethod === 'other' && (
            <Input
              placeholder="请说明办理方式"
              value={handlingOther}
              onChange={e => setHandlingOther(e.target.value)}
              className="mt-2"
            />
          )}
          {errors.handling_method && <p className="text-xs text-red-500 mt-1">{errors.handling_method}</p>}
        </Card>

        {/* 备注说明 */}
        <Card className="bg-white p-4 border-0 shadow-[0_0_20px_rgba(0,0,0,0.05)] rounded-lg">
          <Label className="text-sm font-medium text-[#333] mb-2 block">备注说明（选填）</Label>
          <Textarea
            placeholder="补充说明办理情况，如客户特殊需求、合约期说明等"
            value={remark}
            onChange={e => setRemark(e.target.value)}
            maxLength={200}
            rows={3}
          />
          <p className="text-xs text-[#999] text-right mt-1">{remark.length}/200</p>
        </Card>

        {/* 上传凭证 */}
        <Card className="bg-white p-4 border-0 shadow-[0_0_20px_rgba(0,0,0,0.05)] rounded-lg">
          <Label className="text-sm font-medium text-[#333] mb-2 block">上传凭证（选填，最多3张）</Label>
          <div className="flex gap-2 flex-wrap">
            {evidenceImages.map((img, i) => (
              <div key={i} className="relative w-20 h-20">
                <img src={img} alt="" className="w-full h-full rounded-lg object-cover" />
                <button
                  onClick={() => removeImage(i)}
                  className="absolute -top-1 -right-1 w-5 h-5 bg-red-500 text-white rounded-full flex items-center justify-center"
                >
                  <X className="h-3 w-3" />
                </button>
              </div>
            ))}
            {evidenceImages.length < 3 && (
              <label className="w-20 h-20 border-2 border-dashed border-gray-200 rounded-lg flex flex-col items-center justify-center cursor-pointer hover:border-[#0d6efd] transition-colors">
                <Camera className="h-5 w-5 text-gray-400" />
                <span className="text-xs text-[#999] mt-1">上传凭证</span>
                <input
                  type="file"
                  accept="image/*"
                  multiple
                  onChange={handleImageUpload}
                  className="hidden"
                />
              </label>
            )}
          </div>
          <p className="text-xs text-[#999] mt-2">支持拍照和相册选择，可上传办理截图、客户确认记录等</p>
        </Card>
      </div>

      {/* 底部固定提交按钮 */}
      <div className="fixed bottom-0 left-0 right-0 bg-white border-t border-gray-100 p-4 pb-safe">
        <Button
          className="w-full h-11 rounded-full bg-[#0d6efd] hover:bg-[#0b5ed7] text-white text-base font-medium"
          onClick={handleSubmit}
          disabled={submitting}
        >
          {submitting ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null}
          提交报单
        </Button>
      </div>

      {/* 套餐选择Dialog */}
      <Dialog open={showProductPicker} onOpenChange={setShowProductPicker}>
        <DialogContent className="max-w-sm max-h-[80vh] overflow-hidden flex flex-col">
          <DialogHeader>
            <DialogTitle>选择套餐</DialogTitle>
          </DialogHeader>
          <div className="px-1 pb-2">
            <Input
              placeholder="搜索套餐名称"
              value={productSearch}
              onChange={e => setProductSearch(e.target.value)}
              className="rounded-full"
            />
          </div>
          <div className="flex-1 overflow-y-auto space-y-2 px-1">
            {filteredProducts.map(p => (
              <button
                key={p.id}
                onClick={() => { setSelectedProduct(p); setShowProductPicker(false); }}
                className="w-full flex items-center gap-3 p-3 rounded-lg border border-gray-100 hover:border-[#0d6efd] hover:bg-blue-50/30 transition-colors text-left"
              >
                {p.image_url && (
                  <img src={p.image_url} alt="" className="w-14 h-14 rounded object-cover flex-shrink-0" />
                )}
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-[#333] truncate">{p.name}</p>
                  <p className="text-xs text-[#ff3d63] font-bold mt-0.5">¥{p.price}/月</p>
                  {p.operator && (
                    <span
                      className="text-xs px-1.5 py-0.5 rounded mt-1 inline-block"
                      style={{ backgroundColor: `${OPERATOR_COLORS[p.operator]}15`, color: OPERATOR_COLORS[p.operator] }}
                    >
                      {p.operator}
                    </span>
                  )}
                </div>
                <ChevronRight className="h-4 w-4 text-gray-400 flex-shrink-0" />
              </button>
            ))}
            {filteredProducts.length === 0 && (
              <p className="text-center text-sm text-[#999] py-8">暂无套餐</p>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
