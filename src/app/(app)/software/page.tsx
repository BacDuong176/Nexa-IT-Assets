'use client';

import { useState, useEffect, useCallback } from 'react';
import { useAppRole } from '@/components/layout/AppShell';
import { useSearchParams } from 'next/navigation';
import { Plus, Search } from 'lucide-react';
import LicenseForm from '@/components/licenses/LicenseForm';
import KpiCards from '@/components/layout/KpiCards';
import useInventorySummary from '@/components/layout/useInventorySummary';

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

function getExpiryStatus(expirationDate: string | null, status: string) {
  if (status === 'EXPIRED') return 'expired';
  if (!expirationDate) return 'ok';
  const exp = new Date(expirationDate);
  exp.setHours(23, 59, 59, 999);
  const diff = exp.getTime() - Date.now();
  if (diff < 0) return 'expired';
  const days = Math.floor(diff / (1000 * 60 * 60 * 24));
  if (days <= 30) return 'warning';
  return 'ok';
}

export default function LicensesPage() {
  const isAdmin = useAppRole() === "ADMIN";
  const searchParams = useSearchParams();
  const { summary, refreshSummary } = useInventorySummary();
  const [renewals, setRenewals] = useState(searchParams.get('renewals') === '1');
  const [licenses, setLicenses] = useState<License[]>([]);
  const [total, setTotal] = useState(0);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [editLicense, setEditLicense] = useState<License | null>(null);
  const [revealedKeys, setRevealedKeys] = useState<Record<string, string>>({});
  const [keyError, setKeyError] = useState("");

  const limit = 20;

  const fetchLicenses = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(
        `/api/licenses?search=${encodeURIComponent(search)}&page=${page}&limit=${limit}&renewals=${renewals ? '1' : '0'}`
      );
      if (res.ok) {
        const data = await res.json();
        setLicenses(data.licenses);
        setTotal(data.total);
      }
    } finally {
      setLoading(false);
    }
  }, [search, page, renewals]);

  useEffect(() => {
    fetchLicenses();
  }, [fetchLicenses]);

  const handleDelete = async (id: string) => {
    if (!confirm('Bạn có chắc muốn xóa license này?')) return;
    const res = await fetch(`/api/licenses/${id}`, { method: 'DELETE' });
    if (res.ok) {
      fetchLicenses();
      refreshSummary();
    }
    else {
      const data = await res.json();
      alert(data.error || 'Lỗi xóa license');
    }
  };

  async function toggleReveal(id: string) {
    setKeyError("");
    if (revealedKeys[id]) {
      setRevealedKeys(previous => { const next = { ...previous }; delete next[id]; return next; });
      return;
    }
    try {
      const result = await fetch("/api/licenses/" + encodeURIComponent(id) + "/key", { cache: "no-store" });
      if (!result.ok) throw new Error("Không thể xem khóa giấy phép.");
      const { licenseKey } = await result.json();
      setRevealedKeys(previous => ({ ...previous, [id]: licenseKey }));
    } catch { setKeyError("Không thể xem khóa giấy phép."); }
  }

  const totalPages = Math.ceil(total / limit);
  const dueSoon = summary?.licensesExpiringSoon.length;
  const utilization = summary && (summary.licenseSeats ? Math.round(100 * summary.usedLicenseSeats / summary.licenseSeats) : 0);

  function filterRenewals(value: boolean) {
    setRenewals(value);
    setPage(1);
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-[23px] font-bold leading-snug">Phần mềm &amp; giấy phép</h1>
          <p className="mt-1 text-xs text-[var(--nexa-muted)]">Theo dõi mức sử dụng, tuân thủ và các mốc gia hạn.</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <label className="relative w-full sm:w-60">
            <Search size={14} aria-hidden="true" className="absolute left-3 top-3 text-[var(--nexa-muted)]" />
            <input value={search} onChange={(event) => { setSearch(event.target.value); setPage(1); }}
              aria-label="Tìm ứng dụng hoặc nhà cung cấp" placeholder="Tìm ứng dụng hoặc nhà cung cấp..."
              className="min-h-10 w-full rounded-[9px] border border-[var(--nexa-border)] bg-white pl-9 pr-2 text-xs focus-visible:ring-2 focus-visible:ring-blue-600" />
          </label>
          <button onClick={() => { setEditLicense(null); setShowForm(true); }} className="nexa-primary-button">
            <Plus size={15} aria-hidden="true" /> Thêm giấy phép
          </button>
        </div>
      </div>
      <KpiCards metrics={[
        { label: 'Ứng dụng đang quản lý', value: summary?.softwareCount, detail: 'Danh mục phần mềm' },
        { label: 'Tổng giấy phép', value: summary?.licenseSeats, detail: 'Số chỗ theo giấy phép' },
        { label: 'Đang được gán', value: utilization === undefined ? undefined : utilization + '%', detail: 'Tỷ lệ chỗ đã cấp' },
        { label: 'Sắp gia hạn', value: dueSoon, detail: 'Trong 30 ngày tới' },
      ]} />
      {!!dueSoon && <div className="nexa-panel flex flex-wrap items-center gap-2 px-3 py-2 text-xs">
        <span aria-hidden="true" className="grid h-8 w-8 place-items-center rounded-lg bg-amber-50 font-bold text-amber-700">!</span>
        <p className="flex-1 font-semibold">Cần gia hạn {dueSoon} giấy phép trong 30 ngày tới</p>
        <button type="button" onClick={() => filterRenewals(true)} className="font-medium text-blue-700 hover:underline">Xem danh sách</button>
      </div>}
      {keyError && <p role="alert" className="text-red-700">{keyError}</p>}
      <div className="nexa-panel overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-2 p-4">
          <div>
            <h2 className="text-sm font-semibold">Danh sách giấy phép</h2>
            <p className="mt-1 text-[10px] text-[var(--nexa-muted)]">{total} bản ghi</p>
          </div>
          <div className="flex gap-1 rounded-[9px] bg-[var(--nexa-canvas)] p-1 text-xs">
            <button type="button" onClick={() => filterRenewals(false)} aria-pressed={!renewals}
              className="rounded-md px-3 py-1.5 aria-pressed:bg-[var(--nexa-tint)] aria-pressed:text-blue-700">Tất cả</button>
            <button type="button" onClick={() => filterRenewals(true)} aria-pressed={renewals}
              className="rounded-md px-3 py-1.5 aria-pressed:bg-[var(--nexa-tint)] aria-pressed:text-blue-700">Sắp gia hạn</button>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="nexa-table w-full text-xs">
            <thead className="bg-gray-50 border-b border-gray-100">
              <tr>
                <th className="text-left px-4 py-3 font-semibold text-gray-600">Phần mềm</th>
                <th className="text-left px-4 py-3 font-semibold text-gray-600">Nhà cung cấp</th>
                <th className="text-left px-4 py-3 font-semibold text-gray-600">License Key</th>
                <th className="text-center px-4 py-3 font-semibold text-gray-600">Số lượng</th>
                <th className="text-left px-4 py-3 font-semibold text-gray-600 w-36">Sử dụng</th>
                <th className="text-left px-4 py-3 font-semibold text-gray-600">Ngày hết hạn</th>
                <th className="text-center px-4 py-3 font-semibold text-gray-600">Trạng thái</th>
                <th className="text-center px-4 py-3 font-semibold text-gray-600">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {loading ? (
                <tr>
                  <td colSpan={8} className="text-center py-12 text-gray-400">Đang tải...</td>
                </tr>
              ) : licenses.length === 0 ? (
                <tr>
                  <td colSpan={8} className="text-center py-12 text-gray-400">Không có dữ liệu</td>
                </tr>
              ) : (
                licenses.map((license) => {
                  const expiryStatus = getExpiryStatus(license.expirationDate, license.status);
                  const usedPct = license.seatsTotal > 0
                    ? Math.min((license.seatsUsed / license.seatsTotal) * 100, 100)
                    : 0;
                  const isRevealed = Boolean(revealedKeys[license.id]);
                  return (
                    <tr key={license.id} className="hover:bg-gray-50 transition-colors">
                      <td className="px-4 py-3 font-medium text-gray-800">
                        <div className="flex items-center gap-2">
                          <span aria-hidden="true" className="grid h-8 w-8 shrink-0 place-items-center rounded-[9px] bg-violet-50 font-semibold text-violet-700">{license.softwareName.charAt(0)}</span>
                          {license.softwareName}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-gray-600">{license.vendor || '—'}</td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <code className="text-xs bg-gray-100 px-2 py-0.5 rounded font-mono">
                            {isRevealed ? revealedKeys[license.id] : "••••-••••"}
                          </code>
                          {isAdmin && <button type="button"
                            onClick={() => toggleReveal(license.id)}
                            className="text-gray-400 hover:text-gray-600 text-xs"
                            title={isRevealed ? 'Ẩn key' : 'Hiện key'}
                          >
                            {isRevealed ? 'Ẩn' : 'Xem'}
                          </button>}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-center">
                        <span className="font-medium">{license.seatsUsed}</span>
                        <span className="text-gray-400">/{license.seatsTotal}</span>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <div className="flex-1 h-2 bg-gray-100 rounded-full overflow-hidden">
                            <div
                              className={`h-full rounded-full transition-all ${
                                usedPct >= 90
                                  ? 'bg-red-500'
                                  : usedPct >= 70
                                  ? 'bg-yellow-500'
                                  : 'bg-green-500'
                              }`}
                              style={{ width: `${usedPct}%` }}
                            />
                          </div>
                          <span className="text-xs text-gray-500 w-8">{Math.round(usedPct)}%</span>
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        {license.expirationDate ? (
                          <span
                            className={`text-sm ${
                              expiryStatus === 'expired'
                                ? 'text-red-600 font-medium'
                                : expiryStatus === 'warning'
                                ? 'text-yellow-600 font-medium'
                                : 'text-gray-700'
                            }`}
                          >
                            {expiryStatus === 'warning' && '⚠ '}
                            {new Date(license.expirationDate).toLocaleDateString('vi-VN')}
                          </span>
                        ) : (
                          <span className="text-gray-600">Vô thời hạn</span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-center">
                        <span
                          className={`inline-flex items-center gap-1.5 whitespace-nowrap px-2.5 py-0.5 rounded-full text-[10px] font-semibold ${
                            expiryStatus === 'warning' ? 'bg-amber-50 text-amber-700'
                              : expiryStatus === 'ok' && license.status === 'ACTIVE' ? 'bg-emerald-50 text-emerald-700'
                              : 'bg-red-50 text-red-700'
                          }`}
                        >
                          {expiryStatus === 'ok' && license.status === 'ACTIVE' && <img src="/figma/b96d5.svg" width={6} height={6} alt="" />}
                          {expiryStatus === 'warning' ? 'Sắp gia hạn' : expiryStatus === 'expired' ? 'Hết hạn' : license.status === 'ACTIVE' ? 'Hoạt động' : 'Ngừng hoạt động'}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center justify-center gap-1">
                          <button
                            onClick={() => { setEditLicense(license); setShowForm(true); }}
                            className="px-2.5 py-1 text-xs text-blue-700 bg-blue-50 hover:bg-blue-100 rounded-md transition-colors"
                          >
                            Sửa
                          </button>
                          <button
                            onClick={() => handleDelete(license.id)}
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
              Trang {page} / {totalPages} · {total} bản ghi
            </span>
            <div className="flex gap-1">
              <button
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={page === 1}
                className="px-3 py-1 text-sm text-gray-700 border border-gray-300 rounded-md hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed"
              >
                ← Trước
              </button>
              <button
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                disabled={page === totalPages}
                className="px-3 py-1 text-sm text-gray-700 border border-gray-300 rounded-md hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed"
              >
                Sau →
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Modal */}
      {showForm && (
        <LicenseForm
          license={editLicense}
          mayReplaceKey={isAdmin}
          onClose={() => setShowForm(false)}
          onSaved={() => { setShowForm(false); fetchLicenses(); refreshSummary(); }}
        />
      )}
    </div>
  );
}
