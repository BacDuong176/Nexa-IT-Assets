'use client';

import { useState, useEffect, useCallback } from 'react';

interface License {
  id: string;
  softwareName: string;
  vendor: string | null;
  seatsTotal: number;
  seatsUsed: number;
  purchaseDate: string | null;
  expirationDate: string | null;
  status: string;
  notes: string | null;
}

interface LicenseFormProps {
  license?: License | null;
  mayReplaceKey: boolean;
  onClose: () => void;
  onSaved: () => void;
}

export default function LicenseForm({ license, mayReplaceKey, onClose, onSaved }: LicenseFormProps) {
  const [form, setForm] = useState({
    softwareName: '',
    licenseKey: '',
    vendor: '',
    seatsTotal: '1',
    purchaseDate: '',
    expirationDate: '',
    notes: '',
  });
  const [perpetual, setPerpetual] = useState(license?.expirationDate === null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (license) {
      setForm({
        softwareName: license.softwareName,
        licenseKey: '',
        vendor: license.vendor || '',
        seatsTotal: String(license.seatsTotal),
        purchaseDate: license.purchaseDate ? license.purchaseDate.slice(0, 10) : '',
        expirationDate: license.expirationDate ? license.expirationDate.slice(0, 10) : '',
        notes: license.notes || '',
      });
      setPerpetual(license.expirationDate === null);
    }
  }, [license]);

  const handleChange = useCallback((e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const url = license ? `/api/licenses/${license.id}` : '/api/licenses';
      const method = license ? 'PUT' : 'POST';
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...form, expirationDate: perpetual ? null : form.expirationDate }),
      });
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || 'Lỗi lưu license');
      }
      onSaved();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Lỗi không xác định');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-lg mx-4 max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between px-6 py-4 border-b">
          <h2 className="text-lg font-semibold text-gray-800">
            {license ? 'Chỉnh sửa License' : 'Thêm License mới'}
          </h2>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 text-2xl leading-none">&times;</button>
        </div>
        <form onSubmit={handleSubmit} className="px-6 py-4 space-y-4">
          {error && (
            <div className="bg-red-50 border border-red-200 text-red-700 rounded-lg px-4 py-2 text-sm">{error}</div>
          )}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Tên phần mềm <span className="text-red-500">*</span>
            </label>
            <input
              name="softwareName"
              value={form.softwareName}
              onChange={handleChange}
              required
              placeholder="Ví dụ: Microsoft Office 365"
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
          {(!license || mayReplaceKey) && <div>
            <label className="block text-sm font-medium text-gray-700 mb-1" htmlFor="licenseKey">
              Khóa giấy phép
            </label>
            <input
              name="licenseKey"
              id="licenseKey"
              type="password"
              autoComplete="off"
              value={form.licenseKey}
              onChange={handleChange}
              required={!license}
              placeholder={license ? "Để trống để giữ khóa hiện tại" : "Nhập khóa giấy phép"}
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Nhà cung cấp</label>
            <input
              name="vendor"
              value={form.vendor}
              onChange={handleChange}
              placeholder="Ví dụ: Microsoft, Adobe..."
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Số lượng seats</label>
            <input
              name="seatsTotal"
              type="number"
              min="1"
              value={form.seatsTotal}
              onChange={handleChange}
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Ngày mua</label>
              <input
                name="purchaseDate"
                type="date"
                value={form.purchaseDate}
                onChange={handleChange}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <fieldset className="min-w-0">
              <legend className="mb-1 text-sm font-medium text-gray-700">Ngày hết hạn</legend>
              {!perpetual && (
                <input
                  aria-label="Ngày hết hạn"
                  name="expirationDate"
                  type="date"
                  value={form.expirationDate}
                  onChange={handleChange}
                  required
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              )}
              <label className="mt-2 inline-flex items-center gap-2 text-sm text-gray-700">
                <input
                  type="checkbox"
                  checked={perpetual}
                  onChange={(event) => setPerpetual(event.target.checked)}
                  className="size-4 rounded accent-blue-600 focus-visible:ring-2 focus-visible:ring-blue-500"
                />
                Vô thời hạn
              </label>
            </fieldset>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Ghi chú</label>
            <textarea
              name="notes"
              value={form.notes}
              onChange={handleChange}
              rows={3}
              placeholder="Ghi chú thêm..."
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
            />
          </div>
          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm text-gray-700 bg-gray-100 hover:bg-gray-200 rounded-lg transition-colors"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={loading}
              className="px-4 py-2 text-sm text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors disabled:opacity-50"
            >
              {loading ? 'Đang lưu...' : license ? 'Cập nhật' : 'Tạo mới'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
