'use client';

import { useState, useEffect, useCallback } from 'react';
import CheckoutModal from '@/components/assignments/CheckoutModal';
import HandoverDocument from '@/components/assignments/HandoverDocument';

interface Asset {
  id: string;
  assetTag: string;
  name: string;
  category: string;
  brand: string | null;
  model: string | null;
  serialNumber: string | null;
  specifications: string | null;
}

interface Employee {
  id: string;
  employeeCode: string;
  fullName: string;
  department: string;
  position: string;
  email: string;
}

interface Assignment {
  id: string;
  type: string;
  handoverDate: string;
  returnDate: string | null;
  handoverNotes: string | null;
  returnNotes: string | null;
  status: string;
  asset: Asset;
  employee: Employee;
  handoverBy: { id: string; fullName: string; username: string };
}

interface ReturnModalProps {
  assignment: Assignment;
  onClose: () => void;
  onSaved: () => void;
}

function ReturnModal({ assignment, onClose, onSaved }: ReturnModalProps) {
  const [returnDate, setReturnDate] = useState(new Date().toISOString().slice(0, 10));
  const [returnNotes, setReturnNotes] = useState('');
  const [loading, setLoading] = useState(false);

  const handleReturn = async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/assignments/${assignment.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ returnDate, returnNotes, status: 'RETURNED' }),
      });
      if (res.ok) onSaved();
      else {
        const data = await res.json();
        alert(data.error || 'Lỗi thu hồi thiết bị');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-md mx-4">
        <div className="flex items-center justify-between px-6 py-4 border-b">
          <h2 className="text-lg font-semibold text-gray-800">Thu hồi thiết bị</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 text-2xl leading-none">&times;</button>
        </div>
        <div className="px-6 py-4 space-y-4">
          <div className="bg-gray-50 rounded-lg p-3 text-sm">
            <p className="font-medium text-gray-800">{assignment.asset.name}</p>
            <p className="text-gray-500">{assignment.asset.assetTag} · {assignment.employee.fullName}</p>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Ngày thu hồi</label>
            <input
              type="date"
              value={returnDate}
              onChange={(e) => setReturnDate(e.target.value)}
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Ghi chú thu hồi</label>
            <textarea
              value={returnNotes}
              onChange={(e) => setReturnNotes(e.target.value)}
              rows={3}
              placeholder="Tình trạng thiết bị khi thu hồi..."
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
            />
          </div>
          <div className="flex justify-end gap-3 pt-2">
            <button onClick={onClose} className="px-4 py-2 text-sm text-gray-700 bg-gray-100 hover:bg-gray-200 rounded-lg">
              Hủy
            </button>
            <button
              onClick={handleReturn}
              disabled={loading}
              className="px-4 py-2 text-sm text-white bg-orange-600 hover:bg-orange-700 rounded-lg disabled:opacity-50"
            >
              {loading ? 'Đang xử lý...' : 'Xác nhận thu hồi'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function AssignmentsPage() {
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [total, setTotal] = useState(0);
  const [statusFilter, setStatusFilter] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(false);
  const [showCheckout, setShowCheckout] = useState(false);
  const [returnAssignment, setReturnAssignment] = useState<Assignment | null>(null);
  const [printAssignment, setPrintAssignment] = useState<Assignment | null>(null);

  const limit = 20;

  const fetchAssignments = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ page: String(page), limit: String(limit) });
      if (statusFilter) params.set('status', statusFilter);
      if (dateFrom) params.set('dateFrom', dateFrom);
      if (dateTo) params.set('dateTo', dateTo);
      const res = await fetch(`/api/assignments?${params}`);
      if (res.ok) {
        const data = await res.json();
        setAssignments(data.assignments);
        setTotal(data.total);
      }
    } finally {
      setLoading(false);
    }
  }, [statusFilter, dateFrom, dateTo, page]);

  useEffect(() => {
    fetchAssignments();
  }, [fetchAssignments]);

  const handleDelete = async (assignment: Assignment) => {
    if (
      !confirm(
        `Xác nhận xóa phiếu bàn giao thiết bị "${assignment.asset.name}" (${assignment.asset.assetTag}) cho nhân viên "${assignment.employee.fullName}"?`
      )
    ) {
      return;
    }

    try {
      const res = await fetch(`/api/assignments/${assignment.id}`, {
        method: 'DELETE',
      });
      if (res.ok) {
        fetchAssignments();
      } else {
        const data = await res.json();
        alert(data.error || 'Lỗi khi xóa phiếu bàn giao');
      }
    } catch {
      alert('Đã xảy ra lỗi khi kết nối máy chủ');
    }
  };

  const totalPages = Math.ceil(total / limit);

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">Cấp phát thiết bị</h1>
          <p className="text-sm text-gray-500 mt-0.5">Lịch sử và quản lý bàn giao thiết bị</p>
        </div>
        <button
          onClick={() => setShowCheckout(true)}
          className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white text-sm font-medium rounded-lg hover:bg-blue-700 transition-colors shadow-sm"
        >
          + Cấp phát thiết bị
        </button>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-3">
        <select
          value={statusFilter}
          onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }}
          className="border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
        >
          <option value="">Tất cả trạng thái</option>
          <option value="ACTIVE">Đang sử dụng</option>
          <option value="RETURNED">Đã thu hồi</option>
        </select>
        <div className="flex items-center gap-2">
          <input
            type="date"
            value={dateFrom}
            onChange={(e) => { setDateFrom(e.target.value); setPage(1); }}
            className="border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
          <span className="text-gray-400 text-sm">đến</span>
          <input
            type="date"
            value={dateTo}
            onChange={(e) => { setDateTo(e.target.value); setPage(1); }}
            className="border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>
        <span className="text-sm text-gray-500">Tổng: {total} phiếu</span>
      </div>

      {/* Table */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 border-b border-gray-100">
              <tr>
                <th className="text-left px-4 py-3 font-semibold text-gray-600">Mã thiết bị</th>
                <th className="text-left px-4 py-3 font-semibold text-gray-600">Tên thiết bị</th>
                <th className="text-left px-4 py-3 font-semibold text-gray-600">Nhân viên</th>
                <th className="text-left px-4 py-3 font-semibold text-gray-600">Phòng ban</th>
                <th className="text-left px-4 py-3 font-semibold text-gray-600">Ngày bàn giao</th>
                <th className="text-left px-4 py-3 font-semibold text-gray-600">Ngày thu hồi</th>
                <th className="text-center px-4 py-3 font-semibold text-gray-600">Trạng thái</th>
                <th className="text-center px-4 py-3 font-semibold text-gray-600">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {loading ? (
                <tr>
                  <td colSpan={8} className="text-center py-12 text-gray-400">Đang tải...</td>
                </tr>
              ) : assignments.length === 0 ? (
                <tr>
                  <td colSpan={8} className="text-center py-12 text-gray-400">Không có dữ liệu</td>
                </tr>
              ) : (
                assignments.map((a) => (
                  <tr key={a.id} className="hover:bg-gray-50 transition-colors">
                    <td className="px-4 py-3 font-mono text-xs font-medium text-gray-700">{a.asset.assetTag}</td>
                    <td className="px-4 py-3">
                      <p className="font-medium text-gray-800">{a.asset.name}</p>
                      <p className="text-xs text-gray-400">{a.asset.brand} {a.asset.model}</p>
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-medium text-gray-800">{a.employee.fullName}</p>
                      <p className="text-xs text-gray-400">{a.employee.employeeCode}</p>
                    </td>
                    <td className="px-4 py-3 text-gray-600">{a.employee.department}</td>
                    <td className="px-4 py-3 text-gray-700">
                      {new Date(a.handoverDate).toLocaleDateString('vi-VN')}
                    </td>
                    <td className="px-4 py-3 text-gray-700">
                      {a.returnDate ? new Date(a.returnDate).toLocaleDateString('vi-VN') : '—'}
                    </td>
                    <td className="px-4 py-3 text-center">
                      <span
                        className={`inline-flex px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                          a.status === 'ACTIVE'
                            ? 'bg-green-100 text-green-700'
                            : 'bg-gray-100 text-gray-600'
                        }`}
                      >
                        {a.status === 'ACTIVE' ? 'Đang sử dụng' : 'Đã thu hồi'}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-center gap-1">
                        <button
                          onClick={() => setPrintAssignment(a)}
                          className="px-2.5 py-1 text-xs text-gray-700 bg-gray-100 hover:bg-gray-200 rounded-md transition-colors"
                          title="In biên bản"
                        >
                          🖨 In
                        </button>
                        {a.status === 'ACTIVE' ? (
                          <button
                            onClick={() => setReturnAssignment(a)}
                            className="px-2.5 py-1 text-xs text-orange-700 bg-orange-50 hover:bg-orange-100 rounded-md transition-colors"
                          >
                            Thu hồi
                          </button>
                        ) : (
                          <button
                            onClick={() => handleDelete(a)}
                            className="px-2.5 py-1 text-xs text-red-600 bg-red-50 hover:bg-red-100 rounded-md transition-colors"
                            title="Xóa phiếu đã thu hồi"
                          >
                            🗑 Xóa
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="flex items-center justify-between px-4 py-3 border-t border-gray-100">
            <span className="text-sm text-gray-500">Trang {page} / {totalPages} · {total} phiếu</span>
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

      {/* Modals */}
      {showCheckout && (
        <CheckoutModal
          onClose={() => setShowCheckout(false)}
          onSaved={() => { setShowCheckout(false); fetchAssignments(); }}
        />
      )}
      {returnAssignment && (
        <ReturnModal
          assignment={returnAssignment}
          onClose={() => setReturnAssignment(null)}
          onSaved={() => { setReturnAssignment(null); fetchAssignments(); }}
        />
      )}
      {printAssignment && (
        <HandoverDocument
          assignment={printAssignment}
          onClose={() => setPrintAssignment(null)}
        />
      )}
    </div>
  );
}
