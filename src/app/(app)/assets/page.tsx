'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import Link from 'next/link';
import KpiCards from '@/components/layout/KpiCards';
import useInventorySummary from '@/components/layout/useInventorySummary';
import { useSearchParams, useRouter } from 'next/navigation';
import {
  Search,
  Plus,
  QrCode,
  Download,
  Upload,
  Eye,
  Pencil,
  Trash2,
  ChevronLeft,
  ChevronRight,
  Monitor,
  Laptop,
  Printer,
  Wifi,
  Smartphone,
  Tablet,
  Package,
  AlertTriangle,
  RefreshCw,
  FileSpreadsheet,
} from 'lucide-react';
import AssetForm from '@/components/assets/AssetForm';
import QRScanner from '@/components/assets/QRScanner';

interface Asset {
  id: string;
  assetTag: string;
  name: string;
  category: string;
  brand: string | null;
  model: string | null;
  serialNumber: string | null;
  status: string;
  createdAt: string;
  assignments: {
    employee: { fullName: string; department: string };
  }[];
}

interface AssetsResponse {
  assets: Asset[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

const STATUS_CONFIG: Record<
  string,
  { label: string; className: string }
> = {
  AVAILABLE: {
    label: 'Sẵn có',
    className: 'bg-green-100 text-green-700',
  },
  IN_USE: {
    label: 'Đang dùng',
    className: 'bg-blue-100 text-blue-700',
  },
  UNDER_MAINTENANCE: {
    label: 'Bảo trì',
    className: 'bg-yellow-100 text-yellow-700',
  },
  BROKEN: {
    label: 'Hỏng',
    className: 'bg-red-100 text-red-700',
  },
  LIQUIDATED: {
    label: 'Thanh lý',
    className: 'bg-gray-100 text-gray-600',
  },
};

const CATEGORY_CONFIG: Record<
  string,
  { label: string; icon: React.ComponentType<{ className?: string }> }
> = {
  LAPTOP: { label: 'Laptop', icon: Laptop },
  DESKTOP: { label: 'Máy tính bàn', icon: Monitor },
  MONITOR: { label: 'Màn hình', icon: Monitor },
  PRINTER: { label: 'Máy in', icon: Printer },
  PHONE: { label: 'Điện thoại', icon: Smartphone },
  TABLET: { label: 'Máy tính bảng', icon: Tablet },
  NETWORK: { label: 'Thiết bị mạng', icon: Wifi },
  OTHER: { label: 'Khác', icon: Package },
};

export default function AssetsPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { summary, refreshSummary } = useInventorySummary();

  const [data, setData] = useState<AssetsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [search, setSearch] = useState(searchParams.get('search') || '');
  const [category, setCategory] = useState(searchParams.get('category') || '');
  const [status, setStatus] = useState(searchParams.get('status') || '');
  const [page, setPage] = useState(Math.max(1, Number(searchParams.get('page')) || 1));

  const [showForm, setShowForm] = useState(searchParams.get('new') === '1');
  const [editingAsset, setEditingAsset] = useState<Asset | null>(null);
  const [showQRScanner, setShowQRScanner] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [importLoading, setImportLoading] = useState(false);
  const [importResult, setImportResult] = useState<{
    success: number;
    created?: number;
    updated?: number;
    errors: { row: number; message: string }[];
    message: string;
  } | null>(null);

  const importRef = useRef<HTMLInputElement>(null);
  const searchTimeout = useRef<NodeJS.Timeout | null>(null);

  const fetchAssets = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const params = new URLSearchParams({
        page: String(page),
        limit: '20',
        ...(search && { search }),
        ...(category && { category }),
        ...(status && { status }),
      });
      const res = await fetch(`/api/assets?${params}`);
      if (!res.ok) throw new Error('Lỗi tải dữ liệu');
      const json = await res.json();
      setData(json);
    } catch {
      setError('Không thể tải danh sách tài sản');
    } finally {
      setLoading(false);
    }
  }, [page, search, category, status]);

  useEffect(() => {
    fetchAssets();
  }, [fetchAssets]);

  function handleSearchChange(value: string) {
    setSearch(value);
    setPage(1);
    if (searchTimeout.current) clearTimeout(searchTimeout.current);
  }

  function handleDelete(asset: Asset) {
    if (!confirm(`Xác nhận xóa tài sản "${asset.name}" (${asset.assetTag})?`)) {
      return;
    }
    setDeletingId(asset.id);
    fetch(`/api/assets/${asset.id}`, { method: 'DELETE' })
      .then((res) => res.json())
      .then((json) => {
        if (json.error) {
          alert(json.error);
        } else {
          fetchAssets();
          refreshSummary();
        }
      })
      .catch(() => alert('Lỗi khi xóa tài sản'))
      .finally(() => setDeletingId(null));
  }

  function handleDownloadTemplate() {
    window.open('/api/assets/import', '_blank');
  }

  function handleExport() {
    const params = new URLSearchParams();
    if (category) params.set('category', category);
    if (status) params.set('status', status);
    window.open(`/api/assets/export?${params}`, '_blank');
  }

  async function handleImport(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    setImportLoading(true);
    setImportResult(null);

    const formData = new FormData();
    formData.append('file', file);

    try {
      const res = await fetch('/api/assets/import', {
        method: 'POST',
        body: formData,
      });
      const json = await res.json();
      setImportResult(json);
      if (json.success > 0) {
        fetchAssets();
        refreshSummary();
      }
    } catch {
      setImportResult({
        success: 0,
        errors: [{ row: 0, message: 'Lỗi kết nối máy chủ' }],
        message: 'Lỗi import',
      });
    } finally {
      setImportLoading(false);
      if (importRef.current) importRef.current.value = '';
    }
  }

  function handleFormSuccess() {
    setShowForm(false);
    setEditingAsset(null);
    fetchAssets();
    refreshSummary();
  }

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-[23px] font-bold leading-snug">Thiết bị</h1>
          <p className="mt-1 text-xs text-[var(--nexa-muted)]">Quản lý vòng đời, cấp phát và bảo trì thiết bị IT.</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative w-full sm:w-64">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <input
              type="text"
              aria-label="Tìm thiết bị"
              placeholder="Tìm mã, serial, tên thiết bị..."
              value={search}
              onChange={(e) => handleSearchChange(e.target.value)}
              className="w-full pl-9 pr-4 py-2 border border-[var(--nexa-border)] rounded-[9px] bg-white text-xs focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
          <label className="flex items-center gap-2 px-3 py-2 border border-gray-200 rounded-lg text-sm hover:bg-gray-50 transition-colors shadow-sm cursor-pointer">
            {importLoading ? (
              <RefreshCw className="w-4 h-4 animate-spin text-blue-600" />
            ) : (
              <Upload className="w-4 h-4 text-indigo-600" />
            )}
            {importLoading ? 'Đang nhập...' : 'Nhập dữ liệu'}
            <input
              ref={importRef}
              type="file"
              accept=".xlsx,.xls"
              className="hidden"
              onChange={handleImport}
              disabled={importLoading}
            />
          </label>
          <button
            onClick={() => {
              setEditingAsset(null);
              setShowForm(true);
            }}
            className="nexa-primary-button"
          >
            <Plus className="w-4 h-4" />
            Thêm thiết bị
          </button>
        </div>
      </div>

      <KpiCards metrics={[
        { label: 'Tổng thiết bị', value: summary?.totalAssets, detail: 'Tài sản trong hệ thống' },
        { label: 'Đang sử dụng', value: summary?.inUseAssets, detail: 'Thiết bị đang cấp phát' },
        { label: 'Chờ sửa / bảo trì', value: summary && summary.underMaintenanceAssets + summary.brokenAssets, detail: 'Thiết bị cần xử lý' },
        { label: 'Trong kho', value: summary?.availableAssets, detail: 'Có thể cấp phát' },
      ]} />

      {/* Import Result */}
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
            <div>
              <p className="font-semibold text-base">{importResult.message}</p>
              {importResult.errors && importResult.errors.length > 0 && (
                <div className="mt-2 text-xs">
                  <p className="font-medium mb-1">Chi tiết các dòng bị lỗi:</p>
                  <ul className="list-disc list-inside space-y-1 max-h-36 overflow-y-auto pl-1">
                    {importResult.errors.slice(0, 10).map((e, i) => (
                      <li key={i}>
                        {e.row > 0 ? `Dòng ${e.row}: ` : ''}{e.message}
                      </li>
                    ))}
                    {importResult.errors.length > 10 && (
                      <li className="font-medium">...và {importResult.errors.length - 10} lỗi khác</li>
                    )}
                  </ul>
                </div>
              )}
            </div>
            <button
              onClick={() => setImportResult(null)}
              className="text-gray-400 hover:text-gray-600 text-lg leading-none"
            >
              ✕
            </button>
          </div>
        </div>
      )}

      {/* Filters */}
      <section className="nexa-panel overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 px-4 pt-4">
          <div><h2 className="text-sm font-semibold">Danh mục thiết bị</h2><p className="mt-1 text-[10px] text-[var(--nexa-muted)]">{data ? data.total + ' thiết bị' : 'Thiết bị đang quản lý'}</p></div>
          <div className="flex flex-wrap gap-2">
          <button
            onClick={() => setShowQRScanner(true)}
            className="flex items-center gap-2 px-3 py-2 border border-gray-200 rounded-lg text-sm hover:bg-gray-50 transition-colors shadow-sm"
          >
            <QrCode className="w-4 h-4" />
            Quét QR
          </button>
          <button
            onClick={handleDownloadTemplate}
            title="Tải file mẫu Excel chuẩn để điền danh sách tài sản phần cứng"
            className="flex items-center gap-1.5 px-3 py-2 border border-gray-200 rounded-lg text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 transition-colors shadow-sm"
          >
            <FileSpreadsheet className="w-4 h-4 text-emerald-600" />
            Tải file mẫu
          </button>
          <button
            onClick={handleExport}
            className="flex items-center gap-2 px-3 py-2 border border-gray-200 rounded-lg text-sm hover:bg-gray-50 transition-colors shadow-sm"
          >
            <Download className="w-4 h-4 text-blue-600" />
            Xuất Excel
          </button>
          </div>
        </div>
        <div className="flex flex-wrap gap-2 p-4">

          <select
            aria-label="Danh mục thiết bị"
            value={category}
            onChange={(e) => {
              setCategory(e.target.value);
              setPage(1);
            }}
            className="px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
          >
            <option value="">Tất cả danh mục</option>
            {Object.entries(CATEGORY_CONFIG).map(([key, cfg]) => (
              <option key={key} value={key}>
                {cfg.label}
              </option>
            ))}
          </select>

          <select
            aria-label="Trạng thái thiết bị"
            value={status}
            onChange={(e) => {
              setStatus(e.target.value);
              setPage(1);
            }}
            className="px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
          >
            <option value="">Tất cả trạng thái</option>
            {Object.entries(STATUS_CONFIG).map(([key, cfg]) => (
              <option key={key} value={key}>
                {cfg.label}
              </option>
            ))}
          </select>

          {(search || category || status) && (
            <button
              onClick={() => {
                setSearch('');
                setCategory('');
                setStatus('');
                setPage(1);
              }}
              className="px-3 py-2 text-sm text-gray-500 hover:text-gray-700 border border-gray-200 rounded-lg"
            >
              Xóa bộ lọc
            </button>
          )}
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-20">
            <div className="w-8 h-8 border-4 border-blue-500 border-t-transparent rounded-full animate-spin" />
          </div>
        ) : error ? (
          <div className="flex flex-col items-center justify-center py-16 text-gray-400">
            <AlertTriangle className="w-10 h-10 mb-2" />
            <p>{error}</p>
            <button
              onClick={fetchAssets}
              className="mt-3 text-blue-600 hover:underline text-sm"
            >
              Thử lại
            </button>
          </div>
        ) : !data || data.assets.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 text-gray-400">
            <Package className="w-12 h-12 mb-3 opacity-30" />
            <p className="text-lg">Không có tài sản nào</p>
            <p className="text-sm mt-1">
              {search || category || status
                ? 'Thử thay đổi bộ lọc tìm kiếm'
                : 'Bắt đầu bằng cách thêm tài sản mới'}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="nexa-table w-full text-xs">
              <thead className="bg-gray-50 border-b border-gray-100">
                <tr>
                  <th className="text-left py-3 px-4 text-gray-500 font-medium whitespace-nowrap">
                    Mã TS
                  </th>
                  <th className="text-left py-3 px-4 text-gray-500 font-medium">
                    Tên thiết bị
                  </th>
                  <th className="text-left py-3 px-4 text-gray-500 font-medium whitespace-nowrap">
                    Danh mục
                  </th>
                  <th className="text-left py-3 px-4 text-gray-500 font-medium whitespace-nowrap">
                    Thương hiệu / Model
                  </th>
                  <th className="text-left py-3 px-4 text-gray-500 font-medium whitespace-nowrap">
                    Trạng thái
                  </th>
                  <th className="text-left py-3 px-4 text-gray-500 font-medium whitespace-nowrap">
                    Người dùng
                  </th>
                  <th className="text-right py-3 px-4 text-gray-500 font-medium">
                    Thao tác
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {data.assets.map((asset) => {
                  const catConfig = CATEGORY_CONFIG[asset.category];
                  const CategoryIcon = catConfig?.icon || Package;
                  const statusConfig = STATUS_CONFIG[asset.status];
                  const currentUser = asset.assignments[0]?.employee;

                  return (
                    <tr
                      key={asset.id}
                      className="hover:bg-gray-50 transition-colors"
                    >
                      <td className="py-3 px-4">
                        <span className="font-mono font-medium text-gray-900">
                          {asset.assetTag}
                        </span>
                      </td>
                      <td className="py-3 px-4">
                        <Link
                          href={`/assets/${asset.id}`}
                          className="font-medium text-blue-600 hover:underline"
                        >
                          {asset.name}
                        </Link>
                        {asset.serialNumber && (
                          <p className="text-xs text-gray-400 mt-0.5">
                            SN: {asset.serialNumber}
                          </p>
                        )}
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-1.5 text-gray-600">
                          <CategoryIcon className="w-4 h-4 shrink-0" />
                          <span className="whitespace-nowrap">
                            {catConfig?.label || asset.category}
                          </span>
                        </div>
                      </td>
                      <td className="py-3 px-4 text-gray-600">
                        {asset.brand && asset.model
                          ? `${asset.brand} ${asset.model}`
                          : asset.brand || asset.model || (
                              <span className="text-gray-300">—</span>
                            )}
                      </td>
                      <td className="py-3 px-4">
                        <span
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium whitespace-nowrap ${
                            statusConfig?.className || 'bg-gray-100 text-gray-600'
                          }`}
                        >
                          {asset.status === 'IN_USE' && <img src="/figma/b96d5.svg" alt="" width={6} height={6} />}
                          {statusConfig?.label || asset.status}
                        </span>
                      </td>
                      <td className="py-3 px-4">
                        {currentUser ? (
                          <div>
                            <p className="text-gray-800 font-medium">
                              {currentUser.fullName}
                            </p>
                            <p className="text-xs text-gray-400">
                              {currentUser.department}
                            </p>
                          </div>
                        ) : (
                          <span className="text-gray-300">—</span>
                        )}
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex items-center justify-end gap-1">
                          <Link
                            href={`/assets/${asset.id}`}
                            className="p-1.5 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                            title="Xem chi tiết"
                          >
                            <Eye className="w-4 h-4" />
                          </Link>
                          <button
                            onClick={() => {
                              setEditingAsset(asset);
                              setShowForm(true);
                            }}
                            className="p-1.5 text-gray-400 hover:text-green-600 hover:bg-green-50 rounded-lg transition-colors"
                            title="Chỉnh sửa"
                          >
                            <Pencil className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => handleDelete(asset)}
                            disabled={deletingId === asset.id}
                            className="p-1.5 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors disabled:opacity-50"
                            title="Xóa"
                          >
                            {deletingId === asset.id ? (
                              <RefreshCw className="w-4 h-4 animate-spin" />
                            ) : (
                              <Trash2 className="w-4 h-4" />
                            )}
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination */}
        {data && data.totalPages > 1 && (
          <div className="flex items-center justify-between px-4 py-3 border-t border-gray-100">
            <p className="text-sm text-gray-500">
              Hiển thị {(data.page - 1) * data.limit + 1}–
              {Math.min(data.page * data.limit, data.total)} trong {data.total}{' '}
              tài sản
            </p>
            <div className="flex items-center gap-2">
              <button
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={page === 1}
                className="p-2 rounded-lg border border-gray-200 hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <span className="text-sm text-gray-600 px-2">
                Trang {data.page} / {data.totalPages}
              </span>
              <button
                onClick={() => setPage((p) => Math.min(data.totalPages, p + 1))}
                disabled={page >= data.totalPages}
                className="p-2 rounded-lg border border-gray-200 hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </section>

      {/* Modals */}
      {showForm && (
        <AssetForm
          asset={editingAsset}
          onSuccess={handleFormSuccess}
          onClose={() => {
            setShowForm(false);
            setEditingAsset(null);
          }}
        />
      )}

      {showQRScanner && (
        <QRScanner onClose={() => setShowQRScanner(false)} />
      )}
    </div>
  );
}
