'use client';

import { useState, useEffect, useCallback } from 'react';

interface Asset {
  id: string;
  assetTag: string;
  name: string;
  category: string;
  brand: string | null;
  model: string | null;
  status: string;
}

interface Employee {
  id: string;
  employeeCode: string;
  fullName: string;
  department: string;
  position: string;
}

interface CheckoutModalProps {
  onClose: () => void;
  onSaved: () => void;
}

const STEPS = ['Chọn thiết bị', 'Chọn nhân viên', 'Thông tin bàn giao', 'Xác nhận'];

export default function CheckoutModal({ onClose, onSaved }: CheckoutModalProps) {
  const [step, setStep] = useState(0);
  const [assetSearch, setAssetSearch] = useState('');
  const [employeeSearch, setEmployeeSearch] = useState('');
  const [assets, setAssets] = useState<Asset[]>([]);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [selectedAsset, setSelectedAsset] = useState<Asset | null>(null);
  const [selectedEmployee, setSelectedEmployee] = useState<Employee | null>(null);
  const [form, setForm] = useState({
    handoverDate: new Date().toISOString().slice(0, 10),
    handoverNotes: '',
    conditionNotes: '',
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const fetchAssets = useCallback(async () => {
    try {
      const res = await fetch(`/api/assets?status=AVAILABLE&search=${encodeURIComponent(assetSearch)}&limit=50`);
      if (res.ok) {
        const data = await res.json();
        setAssets(data.assets || []);
      }
    } catch {
      // ignore
    }
  }, [assetSearch]);

  const fetchEmployees = useCallback(async () => {
    try {
      const res = await fetch(`/api/employees?search=${encodeURIComponent(employeeSearch)}&status=ACTIVE&limit=50`);
      if (res.ok) {
        const data = await res.json();
        setEmployees(data.employees || []);
      }
    } catch {
      // ignore
    }
  }, [employeeSearch]);

  useEffect(() => {
    if (step === 0) fetchAssets();
  }, [step, fetchAssets]);

  useEffect(() => {
    if (step === 1) fetchEmployees();
  }, [step, fetchEmployees]);

  const handleSubmit = async () => {
    if (!selectedAsset || !selectedEmployee) return;
    setLoading(true);
    setError('');
    try {
      const res = await fetch('/api/assignments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          assetId: selectedAsset.id,
          employeeId: selectedEmployee.id,
          handoverDate: form.handoverDate,
          handoverNotes: form.handoverNotes,
          conditionNotes: form.conditionNotes,
        }),
      });
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || 'Lỗi tạo phiếu bàn giao');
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
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-2xl mx-4 max-h-[90vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b">
          <h2 className="text-lg font-semibold text-gray-800">Cấp phát thiết bị</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 text-2xl leading-none">&times;</button>
        </div>

        {/* Step indicator */}
        <div className="px-6 py-3 border-b bg-gray-50">
          <div className="flex items-center gap-2">
            {STEPS.map((s, i) => (
              <div key={i} className="flex items-center gap-2">
                <div
                  className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-semibold ${
                    i === step
                      ? 'bg-blue-600 text-white'
                      : i < step
                      ? 'bg-green-500 text-white'
                      : 'bg-gray-200 text-gray-500'
                  }`}
                >
                  {i < step ? '✓' : i + 1}
                </div>
                <span className={`text-xs ${i === step ? 'text-blue-600 font-medium' : 'text-gray-500'}`}>{s}</span>
                {i < STEPS.length - 1 && <div className="flex-1 h-px bg-gray-200 w-4" />}
              </div>
            ))}
          </div>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto px-6 py-4">
          {error && (
            <div className="mb-4 bg-red-50 border border-red-200 text-red-700 rounded-lg px-4 py-2 text-sm">{error}</div>
          )}

          {/* Step 0: Select Asset */}
          {step === 0 && (
            <div>
              <p className="text-sm text-gray-500 mb-3">Chọn thiết bị muốn cấp phát (chỉ hiển thị thiết bị sẵn sàng)</p>
              <input
                value={assetSearch}
                onChange={(e) => setAssetSearch(e.target.value)}
                placeholder="Tìm theo mã, tên thiết bị..."
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm mb-3 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
              <div className="space-y-2 max-h-72 overflow-y-auto">
                {assets.length === 0 ? (
                  <p className="text-sm text-gray-400 text-center py-8">Không có thiết bị nào sẵn sàng</p>
                ) : (
                  assets.map((a) => (
                    <button
                      key={a.id}
                      onClick={() => setSelectedAsset(a)}
                      className={`w-full text-left px-4 py-3 rounded-lg border transition-colors ${
                        selectedAsset?.id === a.id
                          ? 'border-blue-500 bg-blue-50'
                          : 'border-gray-200 hover:border-blue-300 hover:bg-gray-50'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="text-sm font-medium text-gray-800">{a.name}</p>
                          <p className="text-xs text-gray-500">
                            {a.assetTag} · {a.category} · {a.brand} {a.model}
                          </p>
                        </div>
                        {selectedAsset?.id === a.id && (
                          <span className="text-blue-600 text-lg">✓</span>
                        )}
                      </div>
                    </button>
                  ))
                )}
              </div>
            </div>
          )}

          {/* Step 1: Select Employee */}
          {step === 1 && (
            <div>
              <p className="text-sm text-gray-500 mb-3">Chọn nhân viên nhận thiết bị</p>
              <input
                value={employeeSearch}
                onChange={(e) => setEmployeeSearch(e.target.value)}
                placeholder="Tìm theo tên, mã nhân viên..."
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm mb-3 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
              <div className="space-y-2 max-h-72 overflow-y-auto">
                {employees.length === 0 ? (
                  <p className="text-sm text-gray-400 text-center py-8">Không tìm thấy nhân viên</p>
                ) : (
                  employees.map((emp) => (
                    <button
                      key={emp.id}
                      onClick={() => setSelectedEmployee(emp)}
                      className={`w-full text-left px-4 py-3 rounded-lg border transition-colors ${
                        selectedEmployee?.id === emp.id
                          ? 'border-blue-500 bg-blue-50'
                          : 'border-gray-200 hover:border-blue-300 hover:bg-gray-50'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="text-sm font-medium text-gray-800">{emp.fullName}</p>
                          <p className="text-xs text-gray-500">
                            {emp.employeeCode} · {emp.department} · {emp.position}
                          </p>
                        </div>
                        {selectedEmployee?.id === emp.id && (
                          <span className="text-blue-600 text-lg">✓</span>
                        )}
                      </div>
                    </button>
                  ))
                )}
              </div>
            </div>
          )}

          {/* Step 2: Handover Info */}
          {step === 2 && (
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Ngày bàn giao <span className="text-red-500">*</span>
                </label>
                <input
                  type="date"
                  value={form.handoverDate}
                  onChange={(e) => setForm((p) => ({ ...p, handoverDate: e.target.value }))}
                  required
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Tình trạng thiết bị khi bàn giao</label>
                <textarea
                  value={form.conditionNotes}
                  onChange={(e) => setForm((p) => ({ ...p, conditionNotes: e.target.value }))}
                  rows={3}
                  placeholder="Mô tả tình trạng thiết bị..."
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Ghi chú bàn giao</label>
                <textarea
                  value={form.handoverNotes}
                  onChange={(e) => setForm((p) => ({ ...p, handoverNotes: e.target.value }))}
                  rows={3}
                  placeholder="Ghi chú thêm về việc bàn giao..."
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
                />
              </div>
            </div>
          )}

          {/* Step 3: Confirmation */}
          {step === 3 && (
            <div className="space-y-4">
              <p className="text-sm font-medium text-gray-700">Xác nhận thông tin bàn giao:</p>
              <div className="bg-gray-50 rounded-lg p-4 space-y-3">
                <div>
                  <p className="text-xs text-gray-500 uppercase tracking-wide font-semibold mb-1">Thiết bị</p>
                  <p className="text-sm font-medium text-gray-800">{selectedAsset?.name}</p>
                  <p className="text-xs text-gray-500">
                    {selectedAsset?.assetTag} · {selectedAsset?.brand} {selectedAsset?.model}
                  </p>
                </div>
                <hr />
                <div>
                  <p className="text-xs text-gray-500 uppercase tracking-wide font-semibold mb-1">Nhân viên nhận</p>
                  <p className="text-sm font-medium text-gray-800">{selectedEmployee?.fullName}</p>
                  <p className="text-xs text-gray-500">
                    {selectedEmployee?.employeeCode} · {selectedEmployee?.department} · {selectedEmployee?.position}
                  </p>
                </div>
                <hr />
                <div>
                  <p className="text-xs text-gray-500 uppercase tracking-wide font-semibold mb-1">Ngày bàn giao</p>
                  <p className="text-sm text-gray-800">
                    {new Date(form.handoverDate).toLocaleDateString('vi-VN')}
                  </p>
                </div>
                {form.conditionNotes && (
                  <>
                    <hr />
                    <div>
                      <p className="text-xs text-gray-500 uppercase tracking-wide font-semibold mb-1">Tình trạng thiết bị</p>
                      <p className="text-sm text-gray-800">{form.conditionNotes}</p>
                    </div>
                  </>
                )}
                {form.handoverNotes && (
                  <>
                    <hr />
                    <div>
                      <p className="text-xs text-gray-500 uppercase tracking-wide font-semibold mb-1">Ghi chú</p>
                      <p className="text-sm text-gray-800">{form.handoverNotes}</p>
                    </div>
                  </>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between px-6 py-4 border-t bg-gray-50">
          <button
            type="button"
            onClick={() => (step === 0 ? onClose() : setStep((s) => s - 1))}
            className="px-4 py-2 text-sm text-gray-700 bg-white border border-gray-300 hover:bg-gray-50 rounded-lg transition-colors"
          >
            {step === 0 ? 'Hủy' : 'Quay lại'}
          </button>
          <button
            type="button"
            onClick={() => {
              if (step === 0 && !selectedAsset) {
                setError('Vui lòng chọn thiết bị');
                return;
              }
              if (step === 1 && !selectedEmployee) {
                setError('Vui lòng chọn nhân viên');
                return;
              }
              setError('');
              if (step < STEPS.length - 1) {
                setStep((s) => s + 1);
              } else {
                handleSubmit();
              }
            }}
            disabled={loading}
            className="px-4 py-2 text-sm text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors disabled:opacity-50"
          >
            {loading ? 'Đang lưu...' : step === STEPS.length - 1 ? 'Xác nhận bàn giao' : 'Tiếp theo →'}
          </button>
        </div>
      </div>
    </div>
  );
}
