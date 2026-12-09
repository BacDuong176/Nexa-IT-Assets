import Link from 'next/link';
import { matchesRoute, navigation } from './navigation';

const childLabels: Record<string, string> = {
  '/settings/branding': 'Nhận diện thương hiệu',
  '/settings/audit': 'Nhật ký hoạt động',
  '/settings/users': 'Tài khoản',
  '/settings/database': 'Quản lý cơ sở dữ liệu',
};

export default function TopBar({ pathname }: { pathname: string }) {
  const item = navigation.flatMap((group) => group.items).find(({ href }) => matchesRoute(pathname, href));
  const childLabel = childLabels[pathname] ?? (item?.href === '/assets' ? 'Chi tiết thiết bị' : undefined);
  const isChild = item && pathname !== item.href && childLabel;

  return (
    <header className="min-w-0">
      <nav aria-label="Đường dẫn trang" className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[10px]">
        <span className="text-[var(--nexa-muted)]">Không gian làm việc</span>
        <span aria-hidden="true">/</span>
        {isChild ? <>
          <Link href={item.href} className="font-medium text-blue-700 hover:underline">{item.label}</Link>
          <span aria-hidden="true">/</span>
          <span aria-current="page">{childLabel}</span>
        </> : <span aria-current="page">{item?.label ?? (pathname === '/403' ? 'Không có quyền truy cập' : 'Không tìm thấy trang')}</span>}
      </nav>
    </header>
  );
}
