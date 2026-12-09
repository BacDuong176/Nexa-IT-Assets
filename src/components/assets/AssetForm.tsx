'use client';

import { useState, useEffect } from 'react';
import { X, Save, Loader2 } from 'lucide-react';

interface Asset {
  id?: string;
  assetTag?: string;
  name?: string;
  category?: string;
  brand?: string | null;
  model?: string | null;
  serialNumber?: string | null;
  specifications?: string | null;
  purchaseDate?: string | null;
  warrantyExpiry?: string | null;
  status?: string;
  notes?: string | null;
}

interface AssetFormProps {
  asset?: Asset | null;
  onSuccess: () => void;
  onClose: () => void;
}

const CATEGORIES = [
  { value: 'LAPTOP', label: 'Laptop' },
  { value: 'DESKTOP', label: 'Máy tính bàn' },
  { value: 'MONITOR', label: 'Màn hình' },
  { value: 'PRINTER', label: 'Máy in' },
  { value: 'PHONE', label: 'Điện thoại' },
  { value: 'TABLET', label: 'Máy tính bảng' },
  { value: 'NETWORK', label: 'Thiết bị mạng' },
  { value: 'OTHER', label: 'Khác' },
];

const STATUSES = [
  { value: 'AVAILABLE', label: 'Sẵn có' },
  { value: 'IN_USE', label: 'Đang sử dụng' },
  { value: 'UNDER_MAINTENANCE', label: 'Đang bảo trì' },
  { value: 'BROKEN', label: 'Hỏng' },
  { value: 'LIQUIDATED', label: 'Đã thanh lý' },
];

type FormData = {
  assetTag: string;
  name: string;
  category: string;
  brand: string;
  model: string;
  serialNumber: string;
  specifications: string;
  purchaseDate: string;
  warrantyExpiry: string;
  status: string;
  notes: string;
};

type FormErrors = Partial<Record<keyof FormData, string>>;

function formatDate(dateStr: string | null | undefined): string {
  if (!dateStr) return '';
  try {
    return new Date(dateStr).toISOString().slice(0, 10);
  } catch {
    return '';
  }
}

export default function AssetForm({ asset, onSuccess, onClose }: AssetFormProps) {
  const isEdit = !!asset?.id;

  const [formData, setFormData] = useState<FormData>({
    assetTag: asset?.assetTag || '',
    name: asset?.name || '',
    category: asset?.category || '',
    brand: asset?.brand || '',
    model: asset?.model || '',
    serialNumber: asset?.serialNumber || '',
    specifications: asset?.specifications || '',
    purchaseDate: formatDate(asset?.purchaseDate),
    warrantyExpiry: formatDate(asset?.warrantyExpiry),
    status: asset?.status || 'AVAILABLE',
    notes: asset?.notes || '',
  });

  const [errors, setErrors] = useState<FormErrors>({});
  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);

  // Close on Escape
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [onClose]);

  function handleChange(
    e: React.ChangeEvent<
      HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement
    >
  ) {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (errors[name as keyof FormData]) {
      setErrors((prev) => ({ ...prev, [name]: undefined }));
    }
  }

  function validate(): boolean {
    const newErrors: FormErrors = {};

    if (!formData.assetTag.trim()) {
      newErrors.assetTag = 'Mã tài sản là bắt buộc';
    } else if (!/^[A-Za-z0-9\-_]+$/.test(formData.assetTag.trim())) {
      newErrors.assetTag = 'Mã tài sản chỉ được chứa chữ, số, dấu - và _';
    }

    if (!formData.name.trim()) {
      newErrors.name = 'Tên thiết bị là bắt buộc';
    }

    if (!formData.category.trim()) {
      newErrors.category = 'Vui lòng nhập hoặc chọn danh mục';
    }

    if (formData.purchaseDate && formData.warrantyExpiry) {
      if (new Date(formData.warrantyExpiry) < new Date(formData.purchaseDate)) {
        newErrors.warrantyExpiry = 'Ngày hết bảo hành phải sau ngày mua';
      }
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!validate()) return;

    setSubmitting(true);
    setServerError(null);

    const payload = {
      assetTag: formData.assetTag.trim(),
      name: formData.name.trim(),
      category: formData.category,
      brand: formData.brand.trim() || null,
      model: formData.model.trim() || null,
      serialNumber: formData.serialNumber.trim() || null,
      specifications: formData.specifications.trim() || null,
      purchaseDate: formData.purchaseDate || null,
      warrantyExpiry: formData.warrantyExpiry || null,
      status: formData.status,
      notes: formData.notes.trim() || null,
    };

    try {
      const url = isEdit ? `/api/assets/${asset!.id}` : '/api/assets';
      const method = isEdit ? 'PUT' : 'POST';

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const json = await res.json();

      if (!res.ok) {
        setServerError(json.error || 'Lỗi khi lưu tài sản');
        return;
      }

      onSuccess();
    } catch {
      setServerError('Lỗi kết nối máy chủ');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ backgroundColor: 'rgba(0,0,0,0.5)' }}
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
          <h2 className="text-lg font-semibold text-gray-900">
            {isEdit ? 'Chỉnh sửa tài sản' : 'Thêm tài sản mới'}
          </h2>
          <button
            onClick={onClose}
            className="p-2 rounded-lg hover:bg-gray-100 transition-colors text-gray-400 hover:text-gray-600"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <form onSubmit={handleSubmit} className="flex flex-col flex-1 overflow-hidden">
          <div className="flex-1 overflow-y-auto px-6 py-5 space-y-4">
            {serverError && (
              <div className="bg-red-50 border border-red-200 rounded-lg p-3 text-sm text-red-600">
                {serverError}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* Asset Tag */}
              <FormField
                label="Mã tài sản"
                required
                error={errors.assetTag}
              >
                <input
                  type="text"
                  name="assetTag"
                  value={formData.assetTag}
                  onChange={handleChange}
                  placeholder="VD: PC-2024-001"
                  disabled={isEdit}
                  className={`form-input ${isEdit ? 'bg-gray-50 text-gray-500 cursor-not-allowed' : ''}`}
                />
              </FormField>

              {/* Category */}
              <FormField
                label="Danh mục"
                required
                error={errors.category}
              >
                <input
                  type="text"
                  name="category"
                  list="asset-category-list"
                  value={formData.category}
                  onChange={handleChange}
                  placeholder="Chọn hoặc nhập danh mục (VD: Laptop, Máy in, Máy chủ...)"
                  className="form-input"
                />
                <datalist id="asset-category-list">
                  {CATEGORIES.map((c) => (
                    <option key={c.value} value={c.label}>
                      {c.label}
                    </option>
                  ))}
                  <option value="Máy chủ (Server)" />
                  <option value="Thiết bị hội nghị / Camera" />
                  <option value="Bộ lưu điện (UPS)" />
                  <option value="Ổ cứng / Thiết bị lưu trữ" />
                  <option value="Phụ kiện / Chuột / Bàn phím" />
                </datalist>
              </FormField>

              {/* Name */}
              <FormField
                label="Tên thiết bị"
                required
                error={errors.name}
                className="sm:col-span-2"
              >
                <input
                  type="text"
                  name="name"
                  value={formData.name}
                  onChange={handleChange}
                  placeholder="VD: Dell Latitude 5530"
                  className="form-input"
                />
              </FormField>

              {/* Brand */}
              <FormField label="Thương hiệu" error={errors.brand}>
                <input
                  type="text"
                  name="brand"
                  value={formData.brand}
                  onChange={handleChange}
                  placeholder="VD: Dell, HP, Lenovo..."
                  className="form-input"
                />
              </FormField>

              {/* Model */}
              <FormField label="Model" error={errors.model}>
                <input
                  type="text"
                  name="model"
                  value={formData.model}
                  onChange={handleChange}
                  placeholder="VD: Latitude 5530"
                  className="form-input"
                />
              </FormField>

              {/* Serial Number */}
              <FormField label="Số Serial" error={errors.serialNumber}>
                <input
                  type="text"
                  name="serialNumber"
                  value={formData.serialNumber}
                  onChange={handleChange}
                  placeholder="VD: SN123456789"
                  className="form-input font-mono"
                />
              </FormField>

              {/* Status */}
              <FormField label="Trạng thái" error={errors.status}>
                <select
                  name="status"
                  value={formData.status}
                  onChange={handleChange}
                  className="form-input"
                >
                  {STATUSES.map((s) => (
                    <option key={s.value} value={s.value}>
                      {s.label}
                    </option>
                  ))}
                </select>
              </FormField>

              {/* Purchase Date */}
              <FormField label="Ngày mua" error={errors.purchaseDate}>
                <input
                  type="date"
                  name="purchaseDate"
                  value={formData.purchaseDate}
                  onChange={handleChange}
                  className="form-input"
                />
              </FormField>

              {/* Warranty Expiry */}
              <FormField label="Hết bảo hành" error={errors.warrantyExpiry}>
                <input
                  type="date"
                  name="warrantyExpiry"
                  value={formData.warrantyExpiry}
                  onChange={handleChange}
                  className="form-input"
                />
              </FormField>

              {/* Specifications */}
              <FormField
                label="Thông số kỹ thuật"
                error={errors.specifications}
                className="sm:col-span-2"
              >
                <textarea
                  name="specifications"
                  value={formData.specifications}
                  onChange={handleChange}
                  rows={3}
                  placeholder="VD: CPU Intel i7-12th, RAM 16GB, SSD 512GB..."
                  className="form-input resize-none"
                />
              </FormField>

              {/* Notes */}
              <FormField
                label="Ghi chú"
                error={errors.notes}
                className="sm:col-span-2"
              >
                <textarea
                  name="notes"
                  value={formData.notes}
                  onChange={handleChange}
                  rows={2}
                  placeholder="Ghi chú thêm về tài sản..."
                  className="form-input resize-none"
                />
              </FormField>
            </div>
          </div>

          {/* Footer */}
          <div className="flex items-center justify-end gap-3 px-6 py-4 border-t border-gray-100 bg-gray-50 rounded-b-2xl">
            <button
              type="button"
              onClick={onClose}
              disabled={submitting}
              className="px-4 py-2 text-sm text-gray-600 border border-gray-200 rounded-lg hover:bg-gray-100 transition-colors disabled:opacity-50"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="flex items-center gap-2 px-5 py-2 bg-blue-600 text-white text-sm rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-60"
            >
              {submitting ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Save className="w-4 h-4" />
              )}
              {isEdit ? 'Cập nhật' : 'Tạo mới'}
            </button>
          </div>
        </form>
      </div>

      <style jsx>{`
        .form-input {
          width: 100%;
          padding: 0.5rem 0.75rem;
          border: 1px solid #e5e7eb;
          border-radius: 0.5rem;
          font-size: 0.875rem;
          outline: none;
          transition: box-shadow 0.15s;
          background: white;
        }
        .form-input:focus {
          box-shadow: 0 0 0 2px #3b82f640;
          border-color: #3b82f6;
        }
      `}</style>
    </div>
  );
}

function FormField({
  label,
  required,
  error,
  children,
  className = '',
}: {
  label: string;
  required?: boolean;
  error?: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={className}>
      <label className="block text-sm font-medium text-gray-700 mb-1.5">
        {label}
        {required && <span className="text-red-500 ml-1">*</span>}
      </label>
      {children}
      {error && <p className="text-xs text-red-500 mt-1">{error}</p>}
    </div>
  );
}
