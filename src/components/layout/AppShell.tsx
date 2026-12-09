'use client';

import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { Menu, X } from 'lucide-react';
import { usePathname } from 'next/navigation';
import type { SessionUser } from '@/lib/auth';
import Sidebar from './Sidebar';
import TopBar from './TopBar';

const AppRole = createContext("");
export function useAppRole() { return useContext(AppRole); }

export default function AppShell({ user, children }: { user: SessionUser; children: ReactNode }) {
  const [collapsed, setCollapsed] = useState(false);
  const drawer = useRef<HTMLDialogElement>(null);
  const pathname = usePathname();

  useEffect(() => {
    drawer.current?.close();
  }, [pathname]);

  useEffect(() => {
    const desktop = window.matchMedia('(min-width: 1024px)');
    function closeOnDesktop(event: MediaQueryListEvent) {
      if (event.matches) drawer.current?.close();
    }
    desktop.addEventListener('change', closeOnDesktop);
    return () => desktop.removeEventListener('change', closeOnDesktop);
  }, []);

  return (
    <div className="flex min-h-dvh bg-[var(--nexa-canvas)] text-[var(--nexa-ink)]">
      <a href="#main-content" className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-50 focus:rounded focus:bg-white focus:p-3">
        Đến nội dung chính
      </a>
      <div className="sticky top-0 hidden h-dvh shrink-0 lg:block no-print">
        <Sidebar user={user} collapsed={collapsed} onToggle={() => setCollapsed(!collapsed)} />
      </div>
      <dialog ref={drawer} id="navigation-drawer" aria-label="Menu điều hướng"
        className="fixed inset-y-0 left-0 right-auto m-0 h-dvh max-h-none max-w-[calc(100%-3rem)] bg-white backdrop:bg-gray-950/60 no-print"
        onClick={(event) => { if (event.target === event.currentTarget) event.currentTarget.close(); }}>
        <div className="relative h-full">
          <Sidebar user={user} onNavigate={() => drawer.current?.close()} />
          <button type="button" aria-label="Đóng menu" onClick={() => drawer.current?.close()}
            className="absolute right-2 top-4 rounded p-2 text-gray-600 hover:bg-gray-100 focus-visible:ring-2 focus-visible:ring-blue-600">
            <X aria-hidden="true" size={20} />
          </button>
        </div>
      </dialog>
      <div className="min-w-0 flex-1">
        <div className="no-print">
          <div className="app-content flex min-h-10 items-center gap-3 pt-2 sm:pt-4">
            <button type="button" aria-label="Mở menu" aria-haspopup="dialog" aria-controls="navigation-drawer"
              onClick={() => drawer.current?.showModal()}
              className="rounded p-2 hover:bg-gray-100 focus-visible:ring-2 focus-visible:ring-blue-600 lg:hidden">
              <Menu aria-hidden="true" size={22} />
            </button>
            <TopBar pathname={pathname} />
          </div>
        </div>
        <main id="main-content" tabIndex={-1} className="app-content pb-6 pt-1">
          <AppRole.Provider value={user.role}>{children}</AppRole.Provider>
        </main>
      </div>
    </div>
  );
}
