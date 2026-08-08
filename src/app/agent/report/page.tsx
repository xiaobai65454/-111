'use client';

import { useEffect, useState } from 'react';
import { useAuth } from '@/lib/auth-context';
import {
  Package,
  User,
  Phone,
  CreditCard,
  FileText,
  CheckCircle2,
  Plus,
  Trash2,
  ClipboardList,
  ArrowLeft,
} from 'lucide-react';

interface Product {
  id: string;
  name: string;
  price: string;
  operator?: string;
}

interface OrderFormItem {
  product_id: string;
  new_phone_number: string;
  customer_name: string;
  customer_phone: string;
  remark: string;
}

const emptyForm = (): OrderFormItem => ({
  product_id: '',
  new_phone_number: '',
  customer_name: '',
  customer_phone: '',
  remark: '',
});

export default function AgentReportPage() {
  const { session, getAuthHeaders } = useAuth();
  const [products, setProducts] = useState<Product[]>([]);
  const [forms, setForms] = useState<OrderFormItem[]>([emptyForm()]);
  const [errors, setErrors] = useState<Record<string, Record<string, string>>>({});
  const [submitting, setSubmitting] = useState(false);
  const [successCount, setSuccessCount] = useState(0);
  const [showSuccess, setShowSuccess] = useState(false);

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
  }, [session]);

  const updateForm = (index: number, field: keyof OrderFormItem, value: string) => {
    const newForms = [...forms];
    newForms[index] = { ...newForms[index], [field]: value };
    setForms(newForms);
    // Clear error for this field
    if (errors[index]?.[field]) {
      const newErrors = { ...errors };
      delete newErrors[index];
      setErrors(newErrors);
    }
  };

  const addForm = () => {
    setForms([...forms, emptyForm()]);
  };

  const removeForm = (index: number) => {
    if (forms.length <= 1) return;
    const newForms = forms.filter((_, i) => i !== index);
    setForms(newForms);
    const newErrors = { ...errors };
    delete newErrors[index];
    setErrors(newErrors);
  };

  const validateForm = (index: number): Record<string, string> => {
    const form = forms[index];
    const fieldErrors: Record<string, string> = {};
    if (!form.product_id) fieldErrors.product_id = '请选择号卡商品';
    if (!form.new_phone_number.trim()) fieldErrors.new_phone_number = '请输入新办号码';
    if (!form.customer_name.trim()) fieldErrors.customer_name = '请输入用户姓名';
    if (!form.customer_phone.trim()) {
      fieldErrors.customer_phone = '请输入联系方式';
    } else if (!/^1[3-9]\d{9}$/.test(form.customer_phone.trim())) {
      fieldErrors.customer_phone = '手机号格式不正确';
    }
    return fieldErrors;
  };

  const handleSubmit = async () => {
    // Validate all forms
    const allErrors: Record<string, Record<string, string>> = {};
    let hasError = false;
    forms.forEach((_, index) => {
      const fieldErrors = validateForm(index);
      if (Object.keys(fieldErrors).length > 0) {
        allErrors[index] = fieldErrors;
        hasError = true;
      }
    });

    if (hasError) {
      setErrors(allErrors);
      return;
    }

    setSubmitting(true);
    let success = 0;

    try {
      for (const form of forms) {
        const product = products.find(p => p.id === form.product_id);
        if (!product) continue;

        const res = await fetch('/api/orders', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            ...getAuthHeaders(),
          },
          body: JSON.stringify({
            product_id: form.product_id,
            quantity: 1,
            unit_price: product.price,
            new_phone_number: form.new_phone_number.trim(),
            customer_name: form.customer_name.trim(),
            customer_phone: form.customer_phone.trim(),
            remark: form.remark,
          }),
        });

        if (res.ok) success++;
      }

      if (success > 0) {
        setSuccessCount(success);
        setShowSuccess(true);
        setForms([emptyForm()]);
        setErrors({});
      }
    } catch (err) {
      console.error('Failed to submit orders:', err);
    } finally {
      setSubmitting(false);
    }
  };

  const getProductInfo = (productId: string) => {
    return products.find(p => p.id === productId);
  };

  if (showSuccess) {
    return (
      <div className="min-h-screen bg-[#f5f5f5] flex items-center justify-center p-4">
        <div className="bg-white rounded-2xl p-8 w-full max-w-sm text-center" style={{ boxShadow: '0 0 20px rgba(0,0,0,0.05)' }}>
          <div className="w-16 h-16 bg-green-50 rounded-full flex items-center justify-center mx-auto mb-4">
            <CheckCircle2 className="w-8 h-8 text-green-500" />
          </div>
          <h2 className="text-xl font-bold text-gray-900 mb-2">提交成功</h2>
          <p className="text-gray-500 text-sm mb-6">
            已成功提交 <span className="text-[#1677FF] font-bold">{successCount}</span> 条报单
          </p>
          <button
            onClick={() => setShowSuccess(false)}
            className="w-full h-11 bg-[#1677FF] text-white rounded-xl font-medium"
          >
            继续报单
          </button>
          <a
            href="/agent/orders"
            className="block w-full h-11 mt-3 border border-gray-200 text-gray-600 rounded-xl font-medium leading-[44px]"
          >
            查看订单
          </a>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#f5f5f5] pb-6">
      {/* 顶部 */}
      <div className="bg-white px-4 py-4 border-b border-gray-100">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <a href="/agent" className="p-1.5 -ml-1.5 hover:bg-gray-100 rounded-full transition-colors">
              <ArrowLeft className="w-5 h-5 text-gray-600" />
            </a>
            <div>
              <h1 className="text-lg font-bold text-gray-900">号卡报单</h1>
              <p className="text-xs text-gray-500 mt-0.5">填写客户信息，提交报单</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-xs text-gray-400">已添加</span>
            <span className="text-lg font-bold text-[#1677FF]">{forms.length}</span>
            <span className="text-xs text-gray-400">条</span>
          </div>
        </div>
      </div>

      {/* 表单列表 */}
      <div className="px-4 py-4 space-y-4">
        {forms.map((form, index) => {
          const product = getProductInfo(form.product_id);
          const formErrors = errors[index] || {};

          return (
            <div
              key={index}
              className="bg-white rounded-xl overflow-hidden"
              style={{ boxShadow: '0 0 20px rgba(0,0,0,0.05)' }}
            >
              {/* 表单头部 */}
              <div className="flex items-center justify-between px-4 py-3 bg-gray-50 border-b border-gray-100">
                <div className="flex items-center gap-2">
                  <span className="w-6 h-6 rounded-full bg-[#1677FF] text-white text-xs flex items-center justify-center font-medium">
                    {index + 1}
                  </span>
                  <span className="text-sm font-medium text-gray-700">报单 #{index + 1}</span>
                </div>
                {forms.length > 1 && (
                  <button
                    onClick={() => removeForm(index)}
                    className="text-gray-400 hover:text-red-500 transition-colors"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>

              {/* 表单内容 */}
              <div className="px-4 py-4 space-y-4">
                {/* 选择商品 */}
                <div className="space-y-1.5">
                  <label className="text-sm font-medium text-gray-700 flex items-center gap-1.5">
                    <Package className="w-4 h-4 text-[#1677FF]" />
                    号卡商品 <span className="text-red-500">*</span>
                  </label>
                  <select
                    className="w-full h-11 px-3 rounded-xl border border-gray-200 bg-white text-sm focus:border-[#1677FF] outline-none"
                    value={form.product_id}
                    onChange={(e) => updateForm(index, 'product_id', e.target.value)}
                  >
                    <option value="">请选择号卡套餐</option>
                    {products.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name}（¥{parseFloat(p.price).toFixed(2)}/月）
                      </option>
                    ))}
                  </select>
                  {formErrors.product_id && (
                    <p className="text-xs text-red-500">{formErrors.product_id}</p>
                  )}
                  {product && (
                    <div className="flex items-center gap-2 px-3 py-2 bg-blue-50 rounded-lg text-xs">
                      <Package className="w-3.5 h-3.5 text-blue-500" />
                      <span className="text-blue-700">{product.name}</span>
                      <span className="text-red-500 font-medium ml-auto">¥{parseFloat(product.price).toFixed(2)}/月</span>
                    </div>
                  )}
                </div>

                {/* 新办号码 */}
                <div className="space-y-1.5">
                  <label className="text-sm font-medium text-gray-700 flex items-center gap-1.5">
                    <CreditCard className="w-4 h-4 text-[#1677FF]" />
                    新办号码 <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    className="w-full h-11 px-3 rounded-xl border border-gray-200 text-sm font-mono focus:border-[#1677FF] outline-none"
                    value={form.new_phone_number}
                    onChange={(e) => updateForm(index, 'new_phone_number', e.target.value)}
                    placeholder="请输入新办理的手机号码"
                  />
                  {formErrors.new_phone_number && (
                    <p className="text-xs text-red-500">{formErrors.new_phone_number}</p>
                  )}
                </div>

                {/* 用户姓名 */}
                <div className="space-y-1.5">
                  <label className="text-sm font-medium text-gray-700 flex items-center gap-1.5">
                    <User className="w-4 h-4 text-[#1677FF]" />
                    用户姓名 <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    className="w-full h-11 px-3 rounded-xl border border-gray-200 text-sm focus:border-[#1677FF] outline-none"
                    value={form.customer_name}
                    onChange={(e) => updateForm(index, 'customer_name', e.target.value)}
                    placeholder="请输入用户真实姓名"
                  />
                  {formErrors.customer_name && (
                    <p className="text-xs text-red-500">{formErrors.customer_name}</p>
                  )}
                </div>

                {/* 联系方式 */}
                <div className="space-y-1.5">
                  <label className="text-sm font-medium text-gray-700 flex items-center gap-1.5">
                    <Phone className="w-4 h-4 text-[#1677FF]" />
                    联系方式 <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="tel"
                    maxLength={11}
                    className="w-full h-11 px-3 rounded-xl border border-gray-200 text-sm font-mono focus:border-[#1677FF] outline-none"
                    value={form.customer_phone}
                    onChange={(e) => updateForm(index, 'customer_phone', e.target.value)}
                    placeholder="请输入用户手机号码"
                  />
                  {formErrors.customer_phone && (
                    <p className="text-xs text-red-500">{formErrors.customer_phone}</p>
                  )}
                </div>

                {/* 备注 */}
                <div className="space-y-1.5">
                  <label className="text-sm font-medium text-gray-700 flex items-center gap-1.5">
                    <FileText className="w-4 h-4 text-gray-400" />
                    备注
                  </label>
                  <textarea
                    className="w-full h-16 px-3 py-2 rounded-xl border border-gray-200 text-sm focus:border-[#1677FF] outline-none resize-none"
                    value={form.remark}
                    onChange={(e) => updateForm(index, 'remark', e.target.value)}
                    placeholder="选填，如有特殊要求请备注"
                  />
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* 底部操作栏 */}
      <div className="fixed bottom-0 left-0 right-0 bg-white border-t border-gray-100 px-4 py-3 z-40">
        <div className="flex gap-3">
          <button
            onClick={addForm}
            className="flex items-center justify-center gap-1.5 h-11 px-4 border border-[#1677FF] text-[#1677FF] rounded-xl text-sm font-medium"
          >
            <Plus className="w-4 h-4" />
            添加一条
          </button>
          <button
            onClick={handleSubmit}
            disabled={submitting}
            className="flex-1 h-11 bg-[#1677FF] text-white rounded-xl font-medium disabled:opacity-50"
          >
            {submitting ? '提交中...' : `提交报单（${forms.length}条）`}
          </button>
        </div>
      </div>
    </div>
  );
}
