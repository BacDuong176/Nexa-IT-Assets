import {
  type LucideIcon, ArrowLeftRight, Key, LayoutDashboard, Monitor, Settings, Users, Wrench,
} from 'lucide-react';

type NavItem = { href: string; label: string; icon: LucideIcon; adminOnly?: boolean };

export const navigation: { label: string; items: NavItem[] }[] = [
  { label: 'Tổng quan', items: [
    { href: '/dashboard', label: 'Tổng quan', icon: LayoutDashboard },
  ] },
  { label: 'Quản lý tài sản', items: [
    { href: '/assets', label: 'Thiết bị IT', icon: Monitor },
    { href: '/software', label: 'Phần mềm & giấy phép', icon: Key },
    { href: '/assignments', label: 'Cấp phát & thu hồi', icon: ArrowLeftRight },
    { href: '/maintenance', label: 'Bảo trì & sửa chữa', icon: Wrench },
  ] },
  { label: 'Tổ chức', items: [
    { href: '/employees', label: 'Nhân viên', icon: Users },
  ] },
  { label: 'Hệ thống', items: [
    { href: '/settings', label: 'Cài đặt', icon: Settings, adminOnly: true },
  ] },
];

export function matchesRoute(pathname: string, href: string) {
  return pathname === href || pathname.startsWith(href + '/');
}
