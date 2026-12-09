'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import EmployeeForm from '@/components/employees/EmployeeForm';
import { Download, Upload, FileSpreadsheet, Plus, RefreshCw, X, AlertCircle, CheckCircle2 } from 'lucide-react';

interface Employee {
  id: string;
  employeeCode: string;
  fullName: string;
  email: string;
  department: string;
  position: string;
  status: string;
  assetCount: number;
  createdAt: string;
}

const STATUS_LABELS: Record<string, { label: string; className: string }> = {
  ACTIVE: { label: 'Đang làm việc', className: 'bg-green-100 text-green-700' },
  INACTIVE: { label: 'Đã nghỉ việc', className: 'bg-gray-100 text-gray-600' },
  ON_LEAVE: { label: 'Đang nghỉ phép', className: 'bg-yellow-100 text-yellow-700' },
};

const DEPARTMENTS = [
  'Ban Giám đốc', 'Phòng IT', 'Phòng Kế toán', 'Phòng Nhân sự',
  'Phòng Kinh doanh', 'Phòng Marketing', 'Phòng Hành chính',
  'Phòng Kỹ thuật', 'Phòng Sản xuất', 'Khác',
];

export default function EmployeesPage() {
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [total, setTotal] = useState(0);
  const [search, setSearch] = useState('');
  const [department, setDepartment] = useState('');
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [editEmployee, setEditEmployee] = useState<Employee | null>(null);

  const limit = 20;

  const fetchEmployees = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        search,
        page: String(page),
        limit: String(limit),
      });
      if (department) params.set('department', department);
      if (status) params.set('status', status);
      const res = await fetch(`/api/employees?${params}`);
      if (res.ok) {
        const data = await res.json();
        setEmployees(data.employees);
        setTotal(data.total);
      }
    } finally {
      setLoading(false);
    }
  }, [search, department, status, page]);

  useEffect(() => {
    fetchEmployees();
  }, [fetchEmployees]);

  const handleDelete = async (emp: Employee) => {
    if (emp.assetCount > 0) {
      alert(`Nhân viên đang có ${emp.assetCount} thiết bị được cấp phát. Vui lòng thu hồi thiết bị trước.`);
      return;
    }
    if (!confirm(`Bạn có chắc muốn xóa nhân viên "${emp.fullName}"?`)) return;
    const res = await fetch(`/api/employees/${emp.id}`, { method: 'DELETE' });
    if (res.ok) fetchEmployees();
    else {
      const data = await res.json();
      alert(data.error || 'Lỗi xóa nhân viên');
    }
  };

  const [importLoading, setImportLoading] = useState(false);
  const [importResult, setImportResult] = useState<{
    success: number;
    created?: number;
    updated?: number;
    errors: { row: number; message: string }[];
    message: string;
  } | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleExport = () => {
    const params = new URLSearchParams();
    if (search) params.set('search', search);
    if (department) params.set('department', department);
    if (status) params.set('status', status);
    window.open(`/api/employees/export?${params.toString()}`, '_blank');
  };

  const handleDownloadTemplate = () => {
    window.open('/api/employees/import', '_blank');
  };

  const handleImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setImportLoading(true);
    setImportResult(null);

    const formData = new FormData();
    formData.append('file', file);

    try {
      const res = await fetch('/api/employees/import', {
        method: 'POST',
        body: formData,
      });
      const json = await res.json();
      if (!res.ok) {
        setImportResult({
          success: 0,
          created: 0,
          updated: 0,
          errors: json.errors || [{ row: 0, message: json.error || 'Lỗi xử lý file' }],
          message: json.error || 'Lỗi khi import file Excel',
        });
      } else {
        setImportResult(json);
        fetchEmployees();
      }
    } catch {
      setImportResult({
        success: 0,
        created: 0,
        updated: 0,
        errors: [{ row: 0, message: 'Lỗi kết nối máy chủ' }],
        message: 'Không thể kết nối đến máy chủ để tải file lên',
      });
    } finally {
      setImportLoading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const totalPages = Math.ceil(total / limit);

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">Quản lý Nhân viên</h1>
          <p className="text-sm text-gray-500 mt-0.5">Danh sách nhân viên ({total} người) và thiết bị được cấp phát</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={handleDownloadTemplate}
            title="Tải file mẫu Excel chuẩn để điền danh sách nhân viên"
            className="flex items-center gap-1.5 px-3 py-2 border border-gray-300 rounded-lg text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 transition-colors shadow-sm"
          >
            <FileSpreadsheet className="w-4 h-4 text-emerald-600" />
            Tải file mẫu
          </button>
          <button
            onClick={handleExport}
            title="Xuất danh sách nhân viên ra file Excel"
            className="flex items-center gap-1.5 px-3 py-2 border border-gray-300 rounded-lg text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 transition-colors shadow-sm"
          >
            <Download className="w-4 h-4 text-blue-600" />
            Export Excel
          </button>
          <label
            title="Nhập danh sách nhân viên từ file Excel (.xlsx, .xls)"
            className="flex items-center gap-1.5 px-3 py-2 border border-gray-300 rounded-lg text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 transition-colors shadow-sm cursor-pointer"
          >
            {importLoading ? (
              <RefreshCw className="w-4 h-4 animate-spin text-blue-600" />
            ) : (
              <Upload className="w-4 h-4 text-indigo-600" />
            )}
            {importLoading ? 'Đang import...' : 'Import Excel'}
            <input
              ref={fileInputRef}
              type="file"
              accept=".xlsx,.xls"
              className="hidden"
              onChange={handleImport}
              disabled={importLoading}
            />
          </label>
          <button
            onClick={() => { setEditEmployee(null); setShowForm(true); }}
            className="flex items-center gap-1.5 px-4 py-2 bg-blue-600 text-white text-sm font-medium rounded-lg hover:bg-blue-700 transition-colors shadow-sm"
          >
            <Plus className="w-4 h-4" />
            Thêm nhân viên
          </button>
        </div>
      </div>

      <div className="flex justify-end -mt-3">
        <span className="text-xs text-gray-500 bg-gray-50 px-2.5 py-1 rounded-md border border-gray-200">
          💡 Tự động lọc các cột cần thiết từ file Excel nhiều cột &amp; <b>ghi đè thông tin</b> khi trùng Mã NV hoặc Email.
        </span>
      </div>

      {/* Import Notification Banner */}
      {importResult && (
        <div
          className={`rounded-xl border p-4 text-sm transition-all shadow-sm ${
            importResult.errors && importResult.errors.length > 0 && importResult.success === 0
              ? 'bg-red-50 border-red-200 text-red-800'
              : importResult.errors && importResult.errors.length > 0
              ? 'bg-amber-50 border-amber-200 text-amber-800'
              : 'bg-emerald-50 border-emerald-200 text-emerald-800'
          }`}
        >
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-2.5">
              {importResult.errors && importResult.errors.length > 0 && importResult.success === 0 ? (
                <AlertCircle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
              ) : importResult.errors && importResult.errors.length > 0 ? (
                <AlertCircle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
              ) : (
                <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
              )}
              <div>
                <p className="font-semibold text-base">{importResult.message}</p>
                {importResult.errors && importResult.errors.length > 0 && (
                  <div className="mt-2 text-xs">
                    <p className="font-medium mb-1">Chi tiết các dòng bị lỗi:</p>
                    <ul className="list-disc list-inside space-y-1 max-h-36 overflow-y-auto pl-1">
                      {importResult.errors.map((err, idx) => (
                        <li key={idx}>
                          {err.row > 0 ? `Dòng ${err.row}: ` : ''}{err.message}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            </div>
            <button
              onClick={() => setImportResult(null)}
              className="text-gray-400 hover:text-gray-600 p-1 rounded-lg hover:bg-black/5"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-48 max-w-sm">
          <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-sm">🔍</span>
          <input
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1); }}
            placeholder="Tìm theo tên, mã, email..."
            className="w-full pl-9 pr-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>
        <select
          value={department}
          onChange={(e) => { setDepartment(e.target.value); setPage(1); }}
          className="border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
        >
          <option value="">Tất cả phòng ban</option>
          {Array.from(new Set([...DEPARTMENTS, ...employees.map((e) => e.department).filter(Boolean)])).map((d) => (
            <option key={d} value={d}>{d}</option>
          ))}
        </select>
        <select
          value={status}
          onChange={(e) => { setStatus(e.target.value); setPage(1); }}
          className="border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
        >
          <option value="">Tất cả trạng thái</option>
          <option value="ACTIVE">Đang làm việc</option>
          <option value="INACTIVE">Đã nghỉ việc</option>
          <option value="ON_LEAVE">Đang nghỉ phép</option>
        </select>
        <span className="text-sm text-gray-500">Tổng: {total}</span>
      </div>

      {/* Table */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 border-b border-gray-100">
              <tr>
                <th className="text-left px-4 py-3 font-semibold text-gray-600">Mã NV</th>
                <th className="text-left px-4 py-3 font-semibold text-gray-600">Họ và tên</th>
                <th className="text-left px-4 py-3 font-semibold text-gray-600">Email</th>
                <th className="text-left px-4 py-3 font-semibold text-gray-600">Phòng ban</th>
                <th className="text-left px-4 py-3 font-semibold text-gray-600">Chức vụ</th>
                <th className="text-center px-4 py-3 font-semibold text-gray-600">Thiết bị</th>
                <th className="text-center px-4 py-3 font-semibold text-gray-600">Trạng thái</th>
                <th className="text-center px-4 py-3 font-semibold text-gray-600">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {loading ? (
                <tr>
                  <td colSpan={8} className="text-center py-12 text-gray-400">Đang tải...</td>
                </tr>
              ) : employees.length === 0 ? (
                <tr>
                  <td colSpan={8} className="text-center py-12 text-gray-400">Không có dữ liệu</td>
                </tr>
              ) : (
                employees.map((emp) => {
                  const statusInfo = STATUS_LABELS[emp.status] || STATUS_LABELS.ACTIVE;
                  return (
                    <tr key={emp.id} className="hover:bg-gray-50 transition-colors">
                      <td className="px-4 py-3 font-mono text-xs text-gray-700 font-medium">{emp.employeeCode}</td>
                      <td className="px-4 py-3 font-medium text-gray-800">{emp.fullName}</td>
                      <td className="px-4 py-3 text-gray-600">{emp.email}</td>
                      <td className="px-4 py-3 text-gray-600">{emp.department}</td>
                      <td className="px-4 py-3 text-gray-600">{emp.position}</td>
                      <td className="px-4 py-3 text-center">
                        {emp.assetCount > 0 ? (
                          <span className="inline-flex items-center justify-center w-7 h-7 bg-blue-100 text-blue-700 rounded-full text-xs font-semibold">
                            {emp.assetCount}
                          </span>
                        ) : (
                          <span className="text-gray-400">—</span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-center">
                        <span className={`inline-flex px-2.5 py-0.5 rounded-full text-xs font-semibold ${statusInfo.className}`}>
                          {statusInfo.label}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center justify-center gap-1">
                          <button
                            onClick={() => { setEditEmployee(emp); setShowForm(true); }}
                            className="px-2.5 py-1 text-xs text-blue-700 bg-blue-50 hover:bg-blue-100 rounded-md transition-colors"
                          >
                            Sửa
                          </button>
                          <button
                            onClick={() => handleDelete(emp)}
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
            <span className="text-sm text-gray-500">
              Trang {page} / {totalPages} · {total} nhân viên
            </span>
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
        <EmployeeForm
          employee={editEmployee}
          onClose={() => setShowForm(false)}
          onSaved={() => { setShowForm(false); fetchEmployees(); }}
        />
      )}
    </div>
  );
}
