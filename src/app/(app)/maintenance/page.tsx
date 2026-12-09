'use client';

import { useState, useEffect, useCallback } from 'react';

interface Asset {
  id: string;
  assetTag: string;
  name: string;
  category: string;
  brand: string | null;
  model: string | null;
}

interface MaintenanceLog {
  id: string;
  issueDescription: string;
  serviceProvider: string | null;
  startDate: string;
  completedDate: string | null;
  repairCost: number | null;
  status: string;
  notes: string | null;
  asset: Asset;
}

interface MaintenanceFormProps {
  log?: MaintenanceLog | null;
  onClose: () => void;
  onSaved: () => void;
}

function MaintenanceForm({ log, onClose, onSaved }: MaintenanceFormProps) {
  const [assets, setAssets] = useState<Asset[]>([]);
  const [form, setForm] = useState({
    assetId: '',
    issueDescription: '',
    serviceProvider: '',
    startDate: new Date().toISOString().slice(0, 10),
    completedDate: '',
    repairCost: '',
    status: 'IN_PROGRESS',
    notes: '',
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    fetch('/api/assets?limit=200')
      .then((r) => r.json())
      .then((d) => setAssets(d.assets || []))
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (log) {
      setForm({
        assetId: log.asset.id,
        issueDescription: log.issueDescription,
        serviceProvider: log.serviceProvider || '',
        startDate: log.startDate ? log.startDate.slice(0, 10) : new Date().toISOString().slice(0, 10),
        completedDate: log.completedDate ? log.completedDate.slice(0, 10) : '',
        repairCost: log.repairCost !== null && log.repairCost !== undefined ? String(log.repairCost) : '',
        status: log.status || 'IN_PROGRESS',
        notes: log.notes || '',
      });
    } else {
      setForm({
        assetId: '',
        issueDescription: '',
        serviceProvider: '',
        startDate: new Date().toISOString().slice(0, 10),
        completedDate: '',
        repairCost: '',
        status: 'IN_PROGRESS',
        notes: '',
      });
    }
  }, [log]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const url = log ? `/api/maintenance/${log.id}` : '/api/maintenance';
      const method = log ? 'PUT' : 'POST';
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...form,
          repairCost: form.repairCost ? parseFloat(form.repairCost) : null,
          completedDate: form.completedDate || null,
        }),
      });
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || 'Lỗi lưu log bảo trì');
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
            {log ? 'Chỉnh sửa log bảo trì' : 'Thêm log bảo trì'}
          </h2>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 text-2xl leading-none">&times;</button>
        </div>
        <form onSubmit={handleSubmit} className="px-6 py-4 space-y-4">
          {error && (
            <div className="bg-red-50 border border-red-200 text-red-700 rounded-lg px-4 py-2 text-sm">{error}</div>
          )}
          {!log && (
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Thiết bị <span className="text-red-500">*</span>
              </label>
              <select
                value={form.assetId}
                onChange={(e) => setForm((p) => ({ ...p, assetId: e.target.value }))}
                required
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="">-- Chọn thiết bị --</option>
                {assets.map((a) => (
                  <option key={a.id} value={a.id}>
                    [{a.assetTag}] {a.name} {a.brand ? `- ${a.brand}` : ''} {a.model || ''}
                  </option>
                ))}
              </select>
            </div>
          )}
          {log && (
            <div className="bg-gray-50 rounded-lg px-4 py-2 text-sm">
              Thiết bị: <strong>{log.asset.name}</strong> ({log.asset.assetTag})
            </div>
          )}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Mô tả sự cố <span className="text-red-500">*</span>
            </label>
            <textarea
              value={form.issueDescription}
              onChange={(e) => setForm((p) => ({ ...p, issueDescription: e.target.value }))}
              required
              rows={3}
              placeholder="Mô tả chi tiết sự cố..."
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Đơn vị sửa chữa</label>
            <input
              value={form.serviceProvider}
              onChange={(e) => setForm((p) => ({ ...p, serviceProvider: e.target.value }))}
              placeholder="Tên công ty sửa chữa..."
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Ngày bắt đầu <span className="text-red-500">*</span>
              </label>
              <input
                type="date"
                value={form.startDate}
                onChange={(e) => setForm((p) => ({ ...p, startDate: e.target.value }))}
                required
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Trạng thái
              </label>
              <select
                value={form.status}
                onChange={(e) => {
                  const newStatus = e.target.value;
                  setForm((p) => ({
                    ...p,
                    status: newStatus,
                    completedDate:
                      newStatus === 'RESOLVED' && !p.completedDate
                        ? new Date().toISOString().slice(0, 10)
                        : p.completedDate,
                  }));
                }}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="IN_PROGRESS">Đang xử lý</option>
                <option value="RESOLVED">Đã xong</option>
                <option value="CANCELLED">Đã hủy</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Ngày hoàn thành
              </label>
              <input
                type="date"
                value={form.completedDate}
                onChange={(e) => setForm((p) => ({ ...p, completedDate: e.target.value }))}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Chi phí sửa chữa (VNĐ)
              </label>
              <input
                type="number"
                min="0"
                step="1000"
                value={form.repairCost}
                onChange={(e) => setForm((p) => ({ ...p, repairCost: e.target.value }))}
                placeholder="0"
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Ghi chú</label>
            <textarea
              value={form.notes}
              onChange={(e) => setForm((p) => ({ ...p, notes: e.target.value }))}
              rows={2}
              placeholder="Ghi chú thêm..."
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
            />
          </div>
          <div className="flex justify-end gap-3 pt-2">
            <button type="button" onClick={onClose} className="px-4 py-2 text-sm text-gray-700 bg-gray-100 hover:bg-gray-200 rounded-lg">
              Hủy
            </button>
            <button type="submit" disabled={loading} className="px-4 py-2 text-sm text-white bg-blue-600 hover:bg-blue-700 rounded-lg disabled:opacity-50">
              {loading ? 'Đang lưu...' : log ? 'Cập nhật' : 'Tạo mới'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

interface ResolveModalProps {
  log: MaintenanceLog;
  onClose: () => void;
  onSaved: () => void;
}

function ResolveModal({ log, onClose, onSaved }: ResolveModalProps) {
  const [completedDate, setCompletedDate] = useState(new Date().toISOString().slice(0, 10));
  const [repairCost, setRepairCost] = useState('');
  const [notes, setNotes] = useState(log.notes || '');
  const [loading, setLoading] = useState(false);

  const handleResolve = async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/maintenance/${log.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          status: 'RESOLVED',
          completedDate,
          repairCost: repairCost ? parseFloat(repairCost) : null,
          notes,
        }),
      });
      if (res.ok) onSaved();
      else {
        const data = await res.json();
        alert(data.error || 'Lỗi cập nhật');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-md mx-4">
        <div className="flex items-center justify-between px-6 py-4 border-b">
          <h2 className="text-lg font-semibold text-gray-800">Đánh dấu hoàn thành</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 text-2xl leading-none">&times;</button>
        </div>
        <div className="px-6 py-4 space-y-4">
          <div className="bg-gray-50 rounded-lg p-3 text-sm">
            <p className="font-medium">{log.asset.name} ({log.asset.assetTag})</p>
            <p className="text-gray-500 text-xs mt-0.5">{log.issueDescription}</p>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Ngày hoàn thành</label>
            <input
              type="date"
              value={completedDate}
              onChange={(e) => setCompletedDate(e.target.value)}
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Chi phí sửa chữa (VNĐ)</label>
            <input
              type="number"
              min="0"
              value={repairCost}
              onChange={(e) => setRepairCost(e.target.value)}
              placeholder="0"
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Ghi chú</label>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={2}
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
            />
          </div>
          <div className="flex justify-end gap-3 pt-2">
            <button onClick={onClose} className="px-4 py-2 text-sm text-gray-700 bg-gray-100 hover:bg-gray-200 rounded-lg">
              Hủy
            </button>
            <button
              onClick={handleResolve}
              disabled={loading}
              className="px-4 py-2 text-sm text-white bg-green-600 hover:bg-green-700 rounded-lg disabled:opacity-50"
            >
              {loading ? 'Đang lưu...' : '✓ Hoàn thành'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

const STATUS_CONFIG: Record<string, { label: string; className: string }> = {
  IN_PROGRESS: { label: 'Đang xử lý', className: 'bg-yellow-100 text-yellow-700' },
  RESOLVED: { label: 'Đã xong', className: 'bg-green-100 text-green-700' },
  CANCELLED: { label: 'Đã hủy', className: 'bg-gray-100 text-gray-600' },
};

export default function MaintenancePage() {
  const [logs, setLogs] = useState<MaintenanceLog[]>([]);
  const [total, setTotal] = useState(0);
  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [editLog, setEditLog] = useState<MaintenanceLog | null>(null);
  const [resolveLog, setResolveLog] = useState<MaintenanceLog | null>(null);

  const limit = 20;

  const fetchLogs = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ page: String(page), limit: String(limit) });
      if (statusFilter) params.set('status', statusFilter);
      const res = await fetch(`/api/maintenance?${params}`);
      if (res.ok) {
        const data = await res.json();
        setLogs(data.logs);
        setTotal(data.total);
      }
    } finally {
      setLoading(false);
    }
  }, [statusFilter, page]);

  useEffect(() => {
    fetchLogs();
  }, [fetchLogs]);

  const handleDelete = async (id: string) => {
    if (!confirm('Bạn có chắc muốn xóa log bảo trì này?')) return;
    const res = await fetch(`/api/maintenance/${id}`, { method: 'DELETE' });
    if (res.ok) fetchLogs();
    else {
      const data = await res.json();
      alert(data.error || 'Lỗi xóa');
    }
  };

  const formatCost = (cost: number | null) => {
    if (cost === null) return '—';
    return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(cost);
  };

  const totalPages = Math.ceil(total / limit);

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">Quản lý Bảo trì</h1>
          <p className="text-sm text-gray-500 mt-0.5">Lịch sử sửa chữa và bảo trì thiết bị</p>
        </div>
        <button
          onClick={() => { setEditLog(null); setShowForm(true); }}
          className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white text-sm font-medium rounded-lg hover:bg-blue-700 transition-colors shadow-sm"
        >
          + Thêm log bảo trì
        </button>
      </div>

      {/* Filters */}
      <div className="flex items-center gap-3">
        <select
          value={statusFilter}
          onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }}
          className="border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
        >
          <option value="">Tất cả trạng thái</option>
          <option value="IN_PROGRESS">Đang xử lý</option>
          <option value="RESOLVED">Đã xong</option>
          <option value="CANCELLED">Đã hủy</option>
        </select>
        <span className="text-sm text-gray-500">Tổng: {total} log</span>
      </div>

      {/* Table */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 border-b border-gray-100">
              <tr>
                <th className="text-left px-4 py-3 font-semibold text-gray-600">Mã TB</th>
                <th className="text-left px-4 py-3 font-semibold text-gray-600">Tên thiết bị</th>
                <th className="text-left px-4 py-3 font-semibold text-gray-600">Mô tả sự cố</th>
                <th className="text-left px-4 py-3 font-semibold text-gray-600">Đơn vị SChữa</th>
                <th className="text-left px-4 py-3 font-semibold text-gray-600">Ngày BĐầu</th>
                <th className="text-left px-4 py-3 font-semibold text-gray-600">Ngày HThành</th>
                <th className="text-right px-4 py-3 font-semibold text-gray-600">Chi phí</th>
                <th className="text-center px-4 py-3 font-semibold text-gray-600">Trạng thái</th>
                <th className="text-center px-4 py-3 font-semibold text-gray-600">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {loading ? (
                <tr>
                  <td colSpan={9} className="text-center py-12 text-gray-400">Đang tải...</td>
                </tr>
              ) : logs.length === 0 ? (
                <tr>
                  <td colSpan={9} className="text-center py-12 text-gray-400">Không có dữ liệu</td>
                </tr>
              ) : (
                logs.map((log) => {
                  const statusInfo = STATUS_CONFIG[log.status] || STATUS_CONFIG.IN_PROGRESS;
                  return (
                    <tr key={log.id} className="hover:bg-gray-50 transition-colors">
                      <td className="px-4 py-3 font-mono text-xs font-medium text-gray-700">{log.asset.assetTag}</td>
                      <td className="px-4 py-3">
                        <p className="font-medium text-gray-800">{log.asset.name}</p>
                        <p className="text-xs text-gray-400">{log.asset.brand} {log.asset.model}</p>
                      </td>
                      <td className="px-4 py-3 text-gray-700 max-w-xs">
                        <p className="truncate">{log.issueDescription}</p>
                      </td>
                      <td className="px-4 py-3 text-gray-600">{log.serviceProvider || '—'}</td>
                      <td className="px-4 py-3 text-gray-700">
                        {new Date(log.startDate).toLocaleDateString('vi-VN')}
                      </td>
                      <td className="px-4 py-3 text-gray-700">
                        {log.completedDate ? new Date(log.completedDate).toLocaleDateString('vi-VN') : '—'}
                      </td>
                      <td className="px-4 py-3 text-right text-gray-700">{formatCost(log.repairCost)}</td>
                      <td className="px-4 py-3 text-center">
                        <span className={`inline-flex px-2.5 py-0.5 rounded-full text-xs font-semibold ${statusInfo.className}`}>
                          {statusInfo.label}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center justify-center gap-1">
                          {log.status === 'IN_PROGRESS' && (
                            <button
                              onClick={() => setResolveLog(log)}
                              className="px-2.5 py-1 text-xs text-green-700 bg-green-50 hover:bg-green-100 rounded-md transition-colors"
                            >
                              Hoàn thành
                            </button>
                          )}
                          <button
                            onClick={() => { setEditLog(log); setShowForm(true); }}
                            className="px-2.5 py-1 text-xs text-blue-700 bg-blue-50 hover:bg-blue-100 rounded-md transition-colors"
                          >
                            Sửa
                          </button>
                          <button
                            onClick={() => handleDelete(log.id)}
                            className="px-2.5 py-1 text-xs text-red-700 bg-red-50 hover:bg-red-100 rounded-md transition-colors"
                          >
                            Xóa
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="flex items-center justify-between px-4 py-3 border-t border-gray-100">
            <span className="text-sm text-gray-500">Trang {page} / {totalPages} · {total} log</span>
            <div className="flex gap-1">
              <button
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={page === 1}
                className="px-3 py-1 text-sm text-gray-700 border border-gray-300 rounded-md hover:bg-gray-50 disabled:opacity-40"
              >
                ← Trước
              </button>
              <button
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                disabled={page === totalPages}
                className="px-3 py-1 text-sm text-gray-700 border border-gray-300 rounded-md hover:bg-gray-50 disabled:opacity-40"
              >
                Sau →
              </button>
            </div>
          </div>
        )}
      </div>

      {showForm && (
        <MaintenanceForm
          log={editLog}
          onClose={() => setShowForm(false)}
          onSaved={() => { setShowForm(false); fetchLogs(); }}
        />
      )}
      {resolveLog && (
        <ResolveModal
          log={resolveLog}
          onClose={() => setResolveLog(null)}
          onSaved={() => { setResolveLog(null); fetchLogs(); }}
        />
      )}
    </div>
  );
}
