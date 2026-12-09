'use client';

import { BrandMark, useBranding } from "./BrandingContext";
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { Building2, LogOut, PanelLeftClose, PanelLeftOpen } from 'lucide-react';
import type { SessionUser } from '@/lib/auth';
import { cn, getRoleLabel } from '@/lib/utils';
import { matchesRoute, navigation } from './navigation';

interface SidebarProps {
  user: SessionUser;
  collapsed?: boolean;
  onToggle?: () => void;
  onNavigate?: () => void;
}

export default function Sidebar({ user, collapsed = false, onToggle, onNavigate }: SidebarProps) {
  const branding = useBranding();
  const pathname = usePathname();
  const router = useRouter();
  const ToggleIcon = collapsed ? PanelLeftOpen : PanelLeftClose;
  const toggleLabel = collapsed ? 'Mở rộng sidebar' : 'Thu gọn sidebar';

  async function handleLogout() {
    try {
      await fetch('/api/auth/logout', { method: 'POST' });
    } finally {
      onNavigate?.();
      router.replace('/login');
      router.refresh();
    }
  }

  return (
    <aside className={cn('flex h-full flex-col border-r border-[var(--nexa-border)] bg-white text-[var(--nexa-ink)]', collapsed ? 'w-16' : 'w-60 max-w-full')}>
      <div className={cn('flex min-h-[84px] items-center gap-2 px-[18px]', collapsed && 'justify-center px-2')}>
        {!collapsed && <>
          <BrandMark {...branding} />
          <div className="min-w-0 flex-1 leading-tight"><p className="truncate text-sm font-bold" title={branding.name}>{branding.name}</p><p className="text-[8px] font-semibold text-[var(--nexa-muted)]">IT ASSET MANAGEMENT</p></div>
        </>}
        {onToggle && <button type="button" title={toggleLabel} aria-label={toggleLabel} onClick={onToggle}
          className="rounded p-2 text-[var(--nexa-muted)] hover:bg-blue-50 focus-visible:ring-2 focus-visible:ring-blue-600">
          <ToggleIcon size={20} aria-hidden="true" />
        </button>}
      </div>

      {!collapsed && <div className="mx-[18px] mb-3 flex items-center gap-2 rounded-[9px] border border-[var(--nexa-border)] p-2 text-xs font-semibold">
        <Building2 className="h-8 w-8 rounded-md bg-[var(--nexa-tint)] p-2 text-[var(--nexa-primary)]" aria-hidden="true" />
        Không gian làm việc
      </div>}
      <nav aria-label="Điều hướng chính" className={cn('min-h-0 flex-1 space-y-3 overflow-y-auto scrollbar-thin', collapsed ? 'px-2' : 'px-[18px]')}>
        {navigation.map(({ label, items }) => (
          <div key={label} role="group" aria-label={label} className="space-y-1">
            <p className={cn('px-1 text-[9px] font-semibold uppercase text-[var(--nexa-muted)]', collapsed && 'sr-only')}>{label}</p>
            {items.filter((item) => !item.adminOnly || user.role === 'ADMIN').map(({ href, label, icon: Icon }) => {
              const active = matchesRoute(pathname, href);
              return (
                <Link key={href} href={href} title={collapsed ? label : undefined} onClick={onNavigate}
                  aria-current={active ? (pathname === href ? 'page' : 'location') : undefined}
                  className={cn('relative flex min-h-[38px] items-center gap-2 rounded-[9px] px-3 text-[13px] font-medium focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-blue-600',
                    collapsed && 'justify-center px-0', active ? 'bg-[var(--nexa-tint)] text-[var(--nexa-primary)]' : 'hover:bg-[var(--nexa-canvas)]')}>
                  {active && <span aria-hidden="true" className="absolute left-1 h-5 w-[3px] rounded-full bg-[var(--nexa-primary)]" />}
                  <Icon aria-hidden="true" className="h-4 w-4 shrink-0 text-[var(--nexa-primary)]" />
                  <span className={cn(collapsed && 'sr-only')}>{label}</span>
                </Link>
              );
            })}
          </div>
        ))}
      </nav>

      <div className={cn('space-y-2 border-t border-[var(--nexa-border)] px-2 py-3', !collapsed && 'mx-[18px] px-0')}>
        {!collapsed && <div className="flex min-w-0 items-center gap-2">
          <span aria-hidden="true" className="relative grid h-8 w-8 shrink-0 place-items-center text-xs font-semibold text-[var(--nexa-primary)]">
            <img src="/figma/76e9e.svg" alt="" width={32} height={32} className="absolute inset-0" />
            <span className="relative">{(user.fullName || user.username).charAt(0)}</span>
          </span>
          <div className="min-w-0"><p className="truncate text-xs font-semibold">{user.fullName || user.username}</p>
            <p className="text-[10px] text-[var(--nexa-muted)]">{getRoleLabel(user.role)}</p></div>
        </div>}
        <button type="button" onClick={handleLogout} title={collapsed ? 'Đăng xuất' : undefined}
          className={cn('flex min-h-9 w-full items-center gap-2 rounded-md px-2 text-xs text-[var(--nexa-muted)] hover:bg-gray-100 focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-blue-600', collapsed && 'justify-center')}>
          <LogOut className="h-5 w-5 shrink-0" aria-hidden="true" />
          <span className={cn(collapsed && 'sr-only')}>Đăng xuất</span>
        </button>
      </div>
    </aside>
  );
}
