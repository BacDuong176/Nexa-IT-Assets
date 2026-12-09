'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { AlertTriangle, Bell, ChevronRight, Clock, Plus, RefreshCw, Search } from 'lucide-react';
import KpiCards from '@/components/layout/KpiCards';
import {
  PieChart,
  Pie,
  Cell,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from 'recharts';

interface DashboardStats {
  totalAssets: number;
  licenseSeats: number;
  softwareCount: number;
  availableAssets: number;
  inUseAssets: number;
  underMaintenanceAssets: number;
  brokenAssets: number;
  liquidatedAssets: number;
  licensesExpiringSoon: {
    id: string;
    softwareName: string;
    vendor: string | null;
    expirationDate: string;
    seatsTotal: number;
    seatsUsed: number;
  }[];
  recentAssignments: {
    id: string;
    type: string;
    handoverDate: string;
    employee: { fullName: string; department: string; position: string };
    asset: { id?: string; name: string; assetTag: string; category: string };
  }[];
  assetsByCategory: { category: string; count: number }[];
}

const CATEGORY_COLORS = [
  '#3b82f6',
  '#10b981',
  '#f59e0b',
  '#ef4444',
  '#8b5cf6',
  '#06b6d4',
  '#f97316',
  '#84cc16',
];

const CATEGORY_LABELS: Record<string, string> = {
  LAPTOP: 'Laptop',
  DESKTOP: 'Máy tính bàn',
  MONITOR: 'Màn hình',
  PRINTER: 'Máy in',
  PHONE: 'Điện thoại',
  TABLET: 'Máy tính bảng',
  NETWORK: 'Thiết bị mạng',
  OTHER: 'Khác',
};

const ASSIGNMENT_TYPE_LABELS: Record<string, string> = {
  ASSIGN: 'Bàn giao',
  RETURN: 'Thu hồi',
  CHECK_OUT: 'Bàn giao',
  CHECK_IN: 'Thu hồi',
};

export default function DashboardPage() {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchStats();
  }, []);

  async function fetchStats() {
    try {
      setLoading(true);
      setError(null);
      const res = await fetch('/api/dashboard/stats');
      if (!res.ok) throw new Error('Lỗi tải dữ liệu');
      const data = await res.json();
      setStats(data);
    } catch (err) {
      setError('Không thể tải dữ liệu dashboard');
      console.error(err);
    } finally {
      setLoading(false);
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="flex flex-col items-center gap-3">
          <div className="w-10 h-10 border-4 border-blue-500 border-t-transparent rounded-full animate-spin" />
          <p className="text-gray-500">Đang tải dữ liệu...</p>
        </div>
      </div>
    );
  }

  if (error || !stats) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="text-center">
          <AlertTriangle className="w-12 h-12 text-red-400 mx-auto mb-3" />
          <p className="text-red-600">{error || 'Lỗi không xác định'}</p>
          <button
            onClick={fetchStats}
            className="mt-4 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
          >
            Thử lại
          </button>
        </div>
      </div>
    );
  }

  const pieData = stats.assetsByCategory.map((item) => ({
    name: CATEGORY_LABELS[item.category] || item.category,
    value: item.count,
  }));

  const needsAttention = stats.underMaintenanceAssets + stats.brokenAssets;
  const statuses = [
    { label: 'Đang sử dụng', value: stats.inUseAssets, href: '/assets?status=IN_USE', fill: '#2866e8', dot: '3b196' },
    { label: 'Chờ sửa / bảo trì', value: needsAttention, href: '/assets?status=UNDER_MAINTENANCE', fill: '#bb7407', dot: 'a04a3' },
    { label: 'Trong kho', value: stats.availableAssets, href: '/assets?status=AVAILABLE', fill: '#e7ebf2', dot: 'bf743' },
  ];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 pb-2">
        <div>
          <h1 className="text-[23px] font-bold leading-snug">Tổng quan tài sản</h1>
          <p className="mt-1 text-xs text-[var(--nexa-muted)]">Thiết bị, bản quyền phần mềm và các mốc cần xử lý.</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <form action="/assets" role="search" className="flex min-h-10 items-center gap-2 rounded-[9px] border border-[var(--nexa-border)] bg-white px-3">
            <Search size={14} aria-hidden="true" className="text-[var(--nexa-muted)]" />
            <input name="search" aria-label="Tìm thiết bị" placeholder="Tìm thiết bị, mã tài sản..." className="w-40 bg-transparent py-2 text-xs outline-none focus-visible:ring-2 focus-visible:ring-blue-600 sm:w-48" />
          </form>
          <a href="#gia-han" aria-label="Cảnh báo gia hạn" className="relative rounded-[9px] border border-[var(--nexa-border)] bg-white p-3">
            <Bell size={15} aria-hidden="true" />
            {stats.licensesExpiringSoon.length > 0 && <img src="/figma/1c4a5.svg" alt="" width={7} height={7} className="absolute left-1.5 top-2" />}
          </a>
          <button type="button" onClick={fetchStats} title="Làm mới" aria-label="Làm mới" className="rounded-[9px] border border-[var(--nexa-border)] bg-white p-3">
            <RefreshCw size={15} aria-hidden="true" />
          </button>
          <Link href="/assets?new=1" className="nexa-primary-button"><Plus size={15} aria-hidden="true" /> Thêm tài sản</Link>
        </div>
      </div>
      <KpiCards metrics={[
        { label: 'Thiết bị đang quản lý', value: stats.totalAssets, detail: 'Tài sản trong hệ thống', href: '/assets' },
        { label: 'Giấy phép phần mềm', value: stats.licenseSeats, detail: stats.softwareCount + ' ứng dụng', href: '/software' },
        { label: 'Thiết bị cần xử lý', value: needsAttention, detail: stats.underMaintenanceAssets + ' bảo trì · ' + stats.brokenAssets + ' hỏng', href: '/maintenance' },
        { label: 'Gia hạn trong 30 ngày', value: stats.licensesExpiringSoon.length, detail: 'Giấy phép sắp hết hạn', href: '/software' },
      ]} />
      <div className="grid items-start gap-4 lg:grid-cols-[1.6fr_1fr]">
        <section className="nexa-panel p-4">
          <h2 className="text-sm font-semibold">Tình trạng thiết bị</h2>
          <p className="mt-1 text-[10px] text-[var(--nexa-muted)]">Phân bổ thiết bị theo trạng thái hiện tại</p>
          <div className="mt-4 flex flex-wrap items-center gap-4">
            <div>
              <p className="text-[26px] font-semibold leading-tight">{stats.totalAssets.toLocaleString('vi-VN')}</p>
              <p className="text-[10px] text-[var(--nexa-muted)]">Tổng thiết bị</p>
            </div>
            <div className="min-w-40 flex-1">
              <div className="flex h-[9px] gap-1 overflow-hidden rounded-full bg-[var(--nexa-canvas)]" aria-hidden="true">
                {statuses.map(({ label, value, fill }) => <span key={label} className="rounded-full" style={{ width: (stats.totalAssets ? value / stats.totalAssets * 100 : 0) + '%', backgroundColor: fill }} />)}
              </div>
              <div className="mt-2 flex flex-wrap gap-3">
                {statuses.map(({ label, dot }) => <span key={label} className="flex items-center gap-1 whitespace-nowrap text-[9px] text-[var(--nexa-muted)]">
                  <img src={'/figma/' + dot + '.svg'} width={6} height={6} alt="" />{label}
                </span>)}
              </div>
            </div>
          </div>
          <div className="mt-4 flex flex-wrap gap-x-6 gap-y-2">
            {statuses.map(({ label, value, href }) => <Link key={label} href={href} className="hover:text-blue-700">
              <span className="block text-base font-semibold">{value.toLocaleString('vi-VN')}</span>
              <span className="text-[10px] text-[var(--nexa-muted)]">{label}</span>
            </Link>)}
            {stats.liquidatedAssets > 0 && <Link href="/assets?status=LIQUIDATED" className="hover:text-blue-700">
              <span className="block text-base font-semibold">{stats.liquidatedAssets.toLocaleString('vi-VN')}</span>
              <span className="text-[10px] text-[var(--nexa-muted)]">Đã thanh lý</span>
            </Link>}
          </div>
        </section>
        {/* Licenses Expiring Soon */}
        <div id="gia-han" className="nexa-panel p-4">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-semibold">
              Gia hạn sắp tới
            </h2>
            <Link href="/software" className="text-xs font-medium text-blue-700 hover:underline">Xem tất cả</Link>
          </div>

          {stats.licensesExpiringSoon.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-48 text-gray-400">
              <Clock className="w-10 h-10 mb-2 opacity-30" />
              <p>Không có bản quyền sắp hết hạn</p>
            </div>
          ) : (
            <div className="divide-y divide-[var(--nexa-border)]">
              {stats.licensesExpiringSoon.map((license) => {
                const daysLeft = Math.ceil(
                  (new Date(license.expirationDate).getTime() - Date.now()) /
                    (1000 * 60 * 60 * 24)
                );
                return (
                  <div
                    key={license.id}
                    className="flex items-center justify-between gap-2 py-2"
                  >
                    <div className="flex min-w-0 items-center gap-2">
                      <span aria-hidden="true" className="grid h-8 w-8 shrink-0 place-items-center rounded-[9px] bg-violet-50 text-xs font-semibold text-violet-700">{license.softwareName.charAt(0)}</span>
                      <div className="min-w-0">
                      <p className="font-medium text-gray-900 text-xs">
                        {license.softwareName}
                      </p>
                      <p className="text-xs text-gray-500 mt-0.5">
                        {license.vendor && `${license.vendor} • `}
                        {license.seatsUsed}/{license.seatsTotal} chỗ dùng
                      </p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-semibold text-yellow-700">
                        {daysLeft} ngày
                      </p>
                      <p className="text-xs text-gray-500">
                        {new Date(license.expirationDate).toLocaleDateString(
                          'vi-VN'
                        )}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Recent Assignments */}
      <div className="nexa-panel p-4">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-sm font-semibold">
            Bàn giao gần đây
          </h2>
          <Link
            href="/assignments"
            className="flex items-center gap-1 text-sm text-blue-600 hover:text-blue-700"
          >
            Xem tất cả
            <ChevronRight className="w-4 h-4" />
          </Link>
        </div>

        {stats.recentAssignments.length === 0 ? (
          <div className="text-center py-8 text-gray-400">
            Chưa có lịch sử bàn giao
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="nexa-table w-full text-xs">
              <thead>
                <tr className="border-b border-gray-100">
                  <th className="text-left py-3 px-2 text-gray-500 font-medium">
                    Thiết bị
                  </th>
                  <th className="text-left py-3 px-2 text-gray-500 font-medium">
                    Nhân viên
                  </th>
                  <th className="text-left py-3 px-2 text-gray-500 font-medium">
                    Phòng ban
                  </th>
                  <th className="text-left py-3 px-2 text-gray-500 font-medium">
                    Loại
                  </th>
                  <th className="text-left py-3 px-2 text-gray-500 font-medium">
                    Ngày
                  </th>
                </tr>
              </thead>
              <tbody>
                {stats.recentAssignments.map((assignment) => (
                  <tr
                    key={assignment.id}
                    className="border-b border-gray-50 hover:bg-gray-50 transition-colors"
                  >
                    <td className="py-3 px-2">
                      <div>
                        <Link
                          href={`/assets/${assignment.asset.id || assignment.asset.assetTag}`}
                          className="font-medium text-blue-600 hover:underline"
                        >
                          {assignment.asset.name}
                        </Link>
                        <p className="text-xs text-gray-400">
                          {assignment.asset.assetTag}
                        </p>
                      </div>
                    </td>
                    <td className="py-3 px-2 text-gray-700">
                      {assignment.employee.fullName}
                    </td>
                    <td className="py-3 px-2 text-gray-500">
                      {assignment.employee.department}
                    </td>
                    <td className="py-3 px-2">
                      <span
                        className={`inline-flex px-2 py-0.5 rounded-full text-xs font-medium ${
                          assignment.type === 'ASSIGN' || assignment.type === 'CHECK_OUT'
                            ? 'bg-blue-100 text-blue-700'
                            : 'bg-gray-100 text-gray-600'
                        }`}
                      >
                        {ASSIGNMENT_TYPE_LABELS[assignment.type] || assignment.type}
                      </span>
                    </td>
                    <td className="py-3 px-2 text-gray-500 whitespace-nowrap">
                      {new Date(assignment.handoverDate).toLocaleDateString(
                        'vi-VN'
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
        {/* Pie Chart */}
        <div className="nexa-panel min-w-0 overflow-hidden p-4">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">
            Phân bổ tài sản theo danh mục
          </h2>
          {pieData.length === 0 ? (
            <div className="flex items-center justify-center h-48 text-gray-400">
              Chưa có dữ liệu
            </div>
          ) : (
            <ResponsiveContainer width="100%" height={280}>
              <PieChart>
                <Pie
                  data={pieData}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={100}
                  paddingAngle={3}
                  dataKey="value"
                >
                  {pieData.map((_, index) => (
                    <Cell
                      key={`cell-${index}`}
                      fill={CATEGORY_COLORS[index % CATEGORY_COLORS.length]}
                    />
                  ))}
                </Pie>
                <Tooltip
                  formatter={(value: number) => [`${value} thiết bị`, 'Số lượng']}
                />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          )}
        </div>
    </div>
  );
}
