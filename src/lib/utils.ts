export function cn(...classes: (string | undefined | null | false)[]): string {
  return classes.filter(Boolean).join(' ');
}

export function formatDate(date: Date | string | null | undefined): string {
  if (!date) return '—';
  const d = typeof date === 'string' ? new Date(date) : date;
  if (isNaN(d.getTime())) return '—';
  const day = String(d.getDate()).padStart(2, '0');
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const year = d.getFullYear();
  return `${day}/${month}/${year}`;
}

export function formatCurrency(amount: number | null | undefined): string {
  if (amount == null) return '—';
  return new Intl.NumberFormat('vi-VN', {
    style: 'currency',
    currency: 'VND',
    maximumFractionDigits: 0,
  }).format(amount);
}

const CATEGORY_LABELS: Record<string, string> = {
  LAPTOP: 'Máy tính xách tay',
  DESKTOP: 'Máy tính để bàn',
  MONITOR: 'Màn hình',
  PRINTER: 'Máy in',
  PHONE: 'Điện thoại',
  TABLET: 'Máy tính bảng',
  NETWORK: 'Thiết bị mạng',
  SERVER: 'Máy chủ',
  PERIPHERAL: 'Thiết bị ngoại vi',
  OTHER: 'Khác',
};

export function getCategoryLabel(category: string): string {
  return CATEGORY_LABELS[category] ?? category;
}

const STATUS_LABELS: Record<string, string> = {
  // Asset statuses
  AVAILABLE: 'Sẵn sàng',
  IN_USE: 'Đang sử dụng',
  UNDER_MAINTENANCE: 'Đang bảo trì',
  BROKEN: 'Hỏng hóc',
  LIQUIDATED: 'Đã thanh lý',
  DISPOSED: 'Đã thanh lý',
  LOST: 'Thất lạc',
  // License statuses
  ACTIVE: 'Đang hoạt động',
  EXPIRED: 'Hết hạn',
  REVOKED: 'Đã thu hồi',
  // Assignment statuses
  ASSIGNED: 'Đã cấp phát',
  RETURNED: 'Đã thu hồi',
  // Maintenance statuses
  PENDING: 'Chờ xử lý',
  IN_PROGRESS: 'Đang thực hiện',
  RESOLVED: 'Đã sửa chữa',
  COMPLETED: 'Hoàn thành',
  CANCELLED: 'Đã hủy',
};

export function getStatusLabel(status: string): string {
  return STATUS_LABELS[status] ?? status;
}

const STATUS_COLORS: Record<string, string> = {
  AVAILABLE: 'bg-green-100 text-green-800',
  IN_USE: 'bg-blue-100 text-blue-800',
  UNDER_MAINTENANCE: 'bg-yellow-100 text-yellow-800',
  BROKEN: 'bg-red-100 text-red-800',
  LIQUIDATED: 'bg-gray-100 text-gray-600',
  DISPOSED: 'bg-gray-100 text-gray-600',
  LOST: 'bg-red-100 text-red-800',
  ACTIVE: 'bg-green-100 text-green-800',
  EXPIRED: 'bg-red-100 text-red-800',
  REVOKED: 'bg-gray-100 text-gray-600',
  ASSIGNED: 'bg-blue-100 text-blue-800',
  RETURNED: 'bg-gray-100 text-gray-600',
  PENDING: 'bg-yellow-100 text-yellow-800',
  IN_PROGRESS: 'bg-blue-100 text-blue-800',
  RESOLVED: 'bg-green-100 text-green-800',
  COMPLETED: 'bg-green-100 text-green-800',
  CANCELLED: 'bg-gray-100 text-gray-600',
};

export function getStatusColor(status: string): string {
  return STATUS_COLORS[status] ?? 'bg-gray-100 text-gray-600';
}

const ROLE_LABELS: Record<string, string> = {
  ADMIN: 'Quản trị viên',
  TECHNICIAN: 'Kỹ thuật viên',
  MANAGER: 'Quản lý',
  STAFF: 'Nhân viên',
  VIEWER: 'Xem',
};

export function getRoleLabel(role: string): string {
  return ROLE_LABELS[role] ?? role;
}
