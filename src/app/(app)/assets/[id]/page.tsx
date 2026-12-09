'use client';

import { useState, useEffect, useRef } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  ArrowLeft,
  Pencil,
  Printer,
  Package,
  Laptop,
  Monitor,
  Printer as PrinterIcon,
  Wifi,
  Smartphone,
  Tablet,
  AlertTriangle,
  Calendar,
  Tag,
  Hash,
  Wrench,
  Users,
  Shield,
} from 'lucide-react';
import AssetForm from '@/components/assets/AssetForm';

interface Asset {
  id: string;
  assetTag: string;
  name: string;
  category: string;
  brand: string | null;
  model: string | null;
  serialNumber: string | null;
  specifications: string | null;
  purchaseDate: string | null;
  warrantyExpiry: string | null;
  status: string;
  notes: string | null;
  createdAt: string;
  updatedAt: string;
  assignments: {
    id: string;
    type: string;
    handoverDate: string;
    returnDate: string | null;
    status: string;
    handoverNotes: string | null;
    returnNotes: string | null;
    employee: {
      fullName: string;
      employeeCode: string;
      department: string;
      position: string;
    };
    handoverBy: { fullName: string };
  }[];
  maintenanceLogs: {
    id: string;
    issueDescription: string;
    repairCost: number | null;
    serviceProvider: string | null;
    startDate: string;
    completedDate: string | null;
    status: string;
    notes: string | null;
  }[];
}

const STATUS_CONFIG: Record<string, { label: string; className: string }> = {
  AVAILABLE: { label: 'Sẵn có', className: 'bg-green-100 text-green-700' },
  IN_USE: { label: 'Đang dùng', className: 'bg-blue-100 text-blue-700' },
  UNDER_MAINTENANCE: { label: 'Bảo trì', className: 'bg-yellow-100 text-yellow-700' },
  BROKEN: { label: 'Hỏng', className: 'bg-red-100 text-red-700' },
  LIQUIDATED: { label: 'Thanh lý', className: 'bg-gray-100 text-gray-600' },
};

const CATEGORY_CONFIG: Record<string, { label: string; icon: React.ComponentType<{ className?: string }> }> = {
  LAPTOP: { label: 'Laptop', icon: Laptop },
  DESKTOP: { label: 'Máy tính bàn', icon: Monitor },
  MONITOR: { label: 'Màn hình', icon: Monitor },
  PRINTER: { label: 'Máy in', icon: PrinterIcon },
  PHONE: { label: 'Điện thoại', icon: Smartphone },
  TABLET: { label: 'Máy tính bảng', icon: Tablet },
  NETWORK: { label: 'Thiết bị mạng', icon: Wifi },
  OTHER: { label: 'Khác', icon: Package },
};

const MAINTENANCE_STATUS: Record<string, { label: string; className: string }> = {
  IN_PROGRESS: { label: 'Đang xử lý', className: 'bg-yellow-100 text-yellow-700' },
  COMPLETED: { label: 'Hoàn thành', className: 'bg-green-100 text-green-700' },
  CANCELLED: { label: 'Hủy', className: 'bg-gray-100 text-gray-500' },
};

export default function AssetDetailPage() {
  const params = useParams();
  const id = params?.id as string;
  const router = useRouter();

  const [asset, setAsset] = useState<Asset | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [qrDataUrl, setQrDataUrl] = useState<string | null>(null);
  const printRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (id) fetchAsset();
  }, [id]);

  async function fetchAsset() {
    try {
      setLoading(true);
      const res = await fetch(`/api/assets/${id}`);
      if (!res.ok) {
        if (res.status === 404) throw new Error('Không tìm thấy tài sản');
        throw new Error('Lỗi tải dữ liệu');
      }
      const data = await res.json();
      setAsset(data);
      // Generate QR code
      generateQRCode(data.assetTag);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Lỗi không xác định');
    } finally {
      setLoading(false);
    }
  }

  async function generateQRCode(assetTag: string) {
    try {
      const QRCode = (await import('qrcode')).default;
      const url = `${window.location.origin}/assets?search=${encodeURIComponent(assetTag)}`;
      const dataUrl = await QRCode.toDataURL(url, {
        width: 200,
        margin: 2,
        color: { dark: '#1e293b', light: '#ffffff' },
      });
      setQrDataUrl(dataUrl);
    } catch (err) {
      console.error('QR generation error:', err);
    }
  }

  function handlePrintQR() {
    if (!asset || !qrDataUrl) return;
    const win = window.open('', '_blank');
    if (!win) return;
    win.document.write(`
      <!DOCTYPE html>
      <html>
      <head>
        <title>QR Code - ${asset.assetTag}</title>
        <style>
          body { font-family: Arial, sans-serif; display: flex; flex-direction: column; align-items: center; padding: 40px; }
          img { width: 200px; height: 200px; }
          h2 { margin: 16px 0 4px; font-size: 18px; }
          p { margin: 0; color: #666; font-size: 14px; }
          @media print { body { padding: 20px; } }
        </style>
      </head>
      <body>
        <img src="${qrDataUrl}" alt="QR Code" />
        <h2>${asset.assetTag}</h2>
        <p>${asset.name}</p>
        <p>${CATEGORY_CONFIG[asset.category]?.label || asset.category}</p>
        <script>window.onload = () => { window.print(); window.close(); }</script>
      </body>
      </html>
    `);
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="w-10 h-10 border-4 border-blue-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (error || !asset) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[400px]">
        <AlertTriangle className="w-12 h-12 text-red-400 mb-3" />
        <p className="text-red-600">{error || 'Không tìm thấy tài sản'}</p>
        <button
          onClick={() => router.back()}
          className="mt-4 flex items-center gap-2 text-blue-600 hover:underline"
        >
          <ArrowLeft className="w-4 h-4" />
          Quay lại
        </button>
      </div>
    );
  }

  const catConfig = CATEGORY_CONFIG[asset.category];
  const CategoryIcon = catConfig?.icon || Package;
  const statusConfig = STATUS_CONFIG[asset.status];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <button
            onClick={() => router.back()}
            className="p-2 rounded-lg border border-gray-200 hover:bg-gray-50 transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl font-bold text-gray-900">{asset.name}</h1>
              <span
                className={`inline-flex px-2.5 py-1 rounded-full text-xs font-medium ${statusConfig?.className || 'bg-gray-100 text-gray-600'}`}
              >
                {statusConfig?.label || asset.status}
              </span>
            </div>
            <p className="text-gray-500 text-sm mt-0.5 font-mono">{asset.assetTag}</p>
          </div>
        </div>
        <div className="flex gap-2">
          <button
            onClick={handlePrintQR}
            disabled={!qrDataUrl}
            className="flex items-center gap-2 px-3 py-2 border border-gray-200 rounded-lg text-sm hover:bg-gray-50 transition-colors disabled:opacity-50"
          >
            <Printer className="w-4 h-4" />
            In QR
          </button>
          <button
            onClick={() => setShowForm(true)}
            className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg text-sm hover:bg-blue-700 transition-colors"
          >
            <Pencil className="w-4 h-4" />
            Chỉnh sửa
          </button>
        </div>
      </div>

      {/* Info + QR Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Asset Info */}
        <div className="lg:col-span-2 bg-white rounded-xl border border-gray-100 shadow-sm p-6">
          <div className="flex items-center gap-3 mb-5">
            <div className="p-3 bg-blue-50 rounded-xl">
              <CategoryIcon className="w-6 h-6 text-blue-600" />
            </div>
            <div>
              <p className="text-sm text-gray-500">Danh mục</p>
              <p className="font-semibold text-gray-900">
                {catConfig?.label || asset.category}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <InfoRow icon={Tag} label="Mã tài sản" value={asset.assetTag} mono />
            <InfoRow icon={Package} label="Tên thiết bị" value={asset.name} />
            <InfoRow icon={Shield} label="Thương hiệu" value={asset.brand} />
            <InfoRow label="Model" value={asset.model} />
            <InfoRow icon={Hash} label="Số Serial" value={asset.serialNumber} mono />
            <InfoRow
              icon={Calendar}
              label="Ngày mua"
              value={
                asset.purchaseDate
                  ? new Date(asset.purchaseDate).toLocaleDateString('vi-VN')
                  : null
              }
            />
            <InfoRow
              icon={Calendar}
              label="Hết bảo hành"
              value={
                asset.warrantyExpiry
                  ? new Date(asset.warrantyExpiry).toLocaleDateString('vi-VN')
                  : null
              }
            />
            <InfoRow
              label="Cập nhật"
              value={new Date(asset.updatedAt).toLocaleDateString('vi-VN')}
            />
          </div>

          {asset.specifications && (
            <div className="mt-4">
              <p className="text-sm text-gray-500 mb-1">Thông số kỹ thuật</p>
              <p className="text-sm text-gray-700 bg-gray-50 rounded-lg p-3 whitespace-pre-wrap">
                {asset.specifications}
              </p>
            </div>
          )}
          {asset.notes && (
            <div className="mt-4">
              <p className="text-sm text-gray-500 mb-1">Ghi chú</p>
              <p className="text-sm text-gray-700 bg-gray-50 rounded-lg p-3 whitespace-pre-wrap">
                {asset.notes}
              </p>
            </div>
          )}
        </div>

        {/* QR Code */}
        <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-6 flex flex-col items-center justify-center">
          <p className="text-sm font-medium text-gray-700 mb-4">Mã QR</p>
          {qrDataUrl ? (
            <div className="text-center">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={qrDataUrl}
                alt={`QR Code for ${asset.assetTag}`}
                className="w-48 h-48 mx-auto border border-gray-200 rounded-lg"
              />
              <p className="text-sm font-mono font-bold text-gray-900 mt-3">
                {asset.assetTag}
              </p>
              <p className="text-xs text-gray-500 mt-1">{asset.name}</p>
            </div>
          ) : (
            <div className="w-48 h-48 bg-gray-100 rounded-lg flex items-center justify-center">
              <div className="w-8 h-8 border-4 border-blue-400 border-t-transparent rounded-full animate-spin" />
            </div>
          )}
        </div>
      </div>

      {/* Assignment History */}
      <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-6">
        <div className="flex items-center gap-2 mb-4">
          <Users className="w-5 h-5 text-gray-500" />
          <h2 className="text-lg font-semibold text-gray-900">Lịch sử bàn giao</h2>
          <span className="text-xs bg-gray-100 text-gray-600 px-2 py-0.5 rounded-full">
            {asset.assignments.length}
          </span>
        </div>
        {asset.assignments.length === 0 ? (
          <p className="text-gray-400 text-sm text-center py-6">
            Chưa có lịch sử bàn giao
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-gray-50">
                <tr>
                  <th className="text-left py-2.5 px-3 text-gray-500 font-medium">Nhân viên</th>
                  <th className="text-left py-2.5 px-3 text-gray-500 font-medium">Phòng ban</th>
                  <th className="text-left py-2.5 px-3 text-gray-500 font-medium">Loại</th>
                  <th className="text-left py-2.5 px-3 text-gray-500 font-medium">Ngày bàn giao</th>
                  <th className="text-left py-2.5 px-3 text-gray-500 font-medium">Ngày trả</th>
                  <th className="text-left py-2.5 px-3 text-gray-500 font-medium">Người bàn giao</th>
                  <th className="text-left py-2.5 px-3 text-gray-500 font-medium">Trạng thái</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {asset.assignments.map((a) => (
                  <tr key={a.id} className="hover:bg-gray-50">
                    <td className="py-3 px-3">
                      <p className="font-medium text-gray-800">{a.employee.fullName}</p>
                      <p className="text-xs text-gray-400">{a.employee.employeeCode}</p>
                    </td>
                    <td className="py-3 px-3 text-gray-600">{a.employee.department}</td>
                    <td className="py-3 px-3">
                      <span className={`inline-flex px-2 py-0.5 rounded-full text-xs font-medium ${a.type === 'ASSIGN' ? 'bg-blue-100 text-blue-700' : 'bg-gray-100 text-gray-600'}`}>
                        {a.type === 'ASSIGN' ? 'Bàn giao' : 'Thu hồi'}
                      </span>
                    </td>
                    <td className="py-3 px-3 text-gray-600 whitespace-nowrap">
                      {new Date(a.handoverDate).toLocaleDateString('vi-VN')}
                    </td>
                    <td className="py-3 px-3 text-gray-600 whitespace-nowrap">
                      {a.returnDate
                        ? new Date(a.returnDate).toLocaleDateString('vi-VN')
                        : <span className="text-gray-300">—</span>}
                    </td>
                    <td className="py-3 px-3 text-gray-600">{a.handoverBy.fullName}</td>
                    <td className="py-3 px-3">
                      <span className={`inline-flex px-2 py-0.5 rounded-full text-xs font-medium ${a.status === 'ACTIVE' ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-500'}`}>
                        {a.status === 'ACTIVE' ? 'Đang dùng' : 'Đã trả'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Maintenance History */}
      <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-6">
        <div className="flex items-center gap-2 mb-4">
          <Wrench className="w-5 h-5 text-gray-500" />
          <h2 className="text-lg font-semibold text-gray-900">Lịch sử bảo trì</h2>
          <span className="text-xs bg-gray-100 text-gray-600 px-2 py-0.5 rounded-full">
            {asset.maintenanceLogs.length}
          </span>
        </div>
        {asset.maintenanceLogs.length === 0 ? (
          <p className="text-gray-400 text-sm text-center py-6">
            Chưa có lịch sử bảo trì
          </p>
        ) : (
          <div className="space-y-3">
            {asset.maintenanceLogs.map((log) => {
              const mStatus = MAINTENANCE_STATUS[log.status];
              return (
                <div key={log.id} className="border border-gray-100 rounded-lg p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex-1">
                      <p className="font-medium text-gray-800">{log.issueDescription}</p>
                      <div className="flex flex-wrap gap-3 mt-2 text-xs text-gray-500">
                        <span>Bắt đầu: {new Date(log.startDate).toLocaleDateString('vi-VN')}</span>
                        {log.completedDate && (
                          <span>Hoàn thành: {new Date(log.completedDate).toLocaleDateString('vi-VN')}</span>
                        )}
                        {log.serviceProvider && <span>Đơn vị: {log.serviceProvider}</span>}
                        {log.repairCost !== null && (
                          <span>Chi phí: {log.repairCost.toLocaleString('vi-VN')}đ</span>
                        )}
                      </div>
                      {log.notes && (
                        <p className="text-xs text-gray-500 mt-1.5">{log.notes}</p>
                      )}
                    </div>
                    <span className={`inline-flex px-2.5 py-1 rounded-full text-xs font-medium shrink-0 ${mStatus?.className || 'bg-gray-100 text-gray-600'}`}>
                      {mStatus?.label || log.status}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {showForm && (
        <AssetForm
          asset={asset}
          onSuccess={() => {
            setShowForm(false);
            fetchAsset();
          }}
          onClose={() => setShowForm(false)}
        />
      )}
    </div>
  );
}

function InfoRow({
  icon: Icon,
  label,
  value,
  mono,
}: {
  icon?: React.ComponentType<{ className?: string }>;
  label: string;
  value: string | null | undefined;
  mono?: boolean;
}) {
  return (
    <div className="flex flex-col gap-0.5">
      <div className="flex items-center gap-1.5">
        {Icon && <Icon className="w-3.5 h-3.5 text-gray-400" />}
        <p className="text-xs text-gray-500">{label}</p>
      </div>
      <p className={`text-sm font-medium text-gray-800 ${mono ? 'font-mono' : ''}`}>
        {value || <span className="text-gray-300 font-normal">—</span>}
      </p>
    </div>
  );
}
