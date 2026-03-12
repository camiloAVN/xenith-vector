'use client';

import { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  Home,
  Settings,
  Shield,
  Menu,
  X,
  LogOut,
  Users,
  Package,
  Radio,
  FileText,
  Receipt,
  Mail,
  Calendar,
  CheckSquare,
  BarChart3,
  type LucideIcon,
} from 'lucide-react';
import { useAuth } from '@/providers/auth-provider';
import { getActiveModules } from '@/lib/module-loader';

const ICON_MAP: Record<string, LucideIcon> = {
  Users,
  Package,
  Radio,
  FileText,
  Receipt,
  Mail,
  Calendar,
  CheckSquare,
  BarChart3,
};

function NavItem({
  href,
  icon: Icon,
  label,
  currentPath,
  onClick,
}: {
  href: string;
  icon: LucideIcon;
  label: string;
  currentPath: string;
  onClick?: () => void;
}) {
  const active = currentPath === href || currentPath.startsWith(href + '/');
  return (
    <Link
      href={href}
      onClick={onClick}
      className={`flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors ${
        active
          ? 'bg-blue-50 text-blue-700'
          : 'text-gray-600 hover:bg-gray-100 hover:text-gray-900'
      }`}
    >
      <Icon size={18} />
      {label}
    </Link>
  );
}

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const { user, logout } = useAuth();
  const pathname = usePathname();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const activeModules = getActiveModules(user?.modules ?? []);
  const closeSidebar = () => setSidebarOpen(false);

  const sidebarContent = (
    <aside className="flex h-full w-64 flex-shrink-0 flex-col border-r border-gray-200 bg-white">
      <div className="flex h-16 items-center border-b border-gray-200 px-4">
        <div>
          <p className="text-base font-bold text-gray-900">Xenith Vector</p>
          <p className="text-xs text-gray-500">
            {user?.isSuperAdmin ? 'Super Admin' : 'Portal'}
          </p>
        </div>
      </div>

      <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
        <NavItem href="/dashboard" icon={Home} label="Dashboard" currentPath={pathname} onClick={closeSidebar} />

        {activeModules.map((mod) => {
          const Icon = ICON_MAP[mod.icon] ?? Home;
          return (
            <NavItem
              key={mod.slug}
              href={mod.route}
              icon={Icon}
              label={mod.name}
              currentPath={pathname}
              onClick={closeSidebar}
            />
          );
        })}

        <div className="my-2 border-t border-gray-100" />
        <NavItem href="/settings" icon={Settings} label="Configuración" currentPath={pathname} onClick={closeSidebar} />
        {user?.isSuperAdmin && (
          <NavItem href="/admin" icon={Shield} label="Admin Panel" currentPath={pathname} onClick={closeSidebar} />
        )}
      </nav>

      <div className="flex items-center justify-between border-t border-gray-200 px-4 py-3">
        <div className="min-w-0">
          <p className="truncate text-sm font-medium text-gray-900">{user?.role ?? 'Usuario'}</p>
          <p className="truncate text-xs text-gray-500">{user?.sub?.slice(0, 8)}…</p>
        </div>
        <button
          onClick={logout}
          className="ml-2 rounded-md p-1.5 text-gray-400 hover:bg-gray-100 hover:text-gray-700"
          title="Cerrar sesión"
        >
          <LogOut size={16} />
        </button>
      </div>
    </aside>
  );

  return (
    <div className="flex h-screen overflow-hidden bg-gray-50">
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-20 bg-black/40 lg:hidden"
          onClick={closeSidebar}
        />
      )}

      <div
        className={`fixed inset-y-0 left-0 z-30 transform transition-transform duration-200 ease-in-out lg:hidden ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {sidebarContent}
      </div>

      <div className="hidden lg:flex">{sidebarContent}</div>

      <div className="flex flex-1 flex-col overflow-hidden">
        <header className="flex h-16 items-center justify-between border-b border-gray-200 bg-white px-4 lg:px-6">
          <button
            onClick={() => setSidebarOpen((v) => !v)}
            className="rounded-md p-1.5 text-gray-500 hover:bg-gray-100 lg:hidden"
          >
            {sidebarOpen ? <X size={20} /> : <Menu size={20} />}
          </button>

          <nav className="hidden text-sm text-gray-500 lg:flex lg:items-center">
            <Link href="/dashboard" className="hover:text-gray-800">Dashboard</Link>
            {pathname !== '/dashboard' && (
              <>
                <span className="mx-2 text-gray-300">/</span>
                <span className="capitalize text-gray-800">
                  {pathname.split('/').filter(Boolean).pop()}
                </span>
              </>
            )}
          </nav>

          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-full bg-blue-100 text-sm font-semibold text-blue-700">
              {(user?.role ?? 'U').charAt(0).toUpperCase()}
            </div>
            <span className="hidden text-sm font-medium text-gray-700 sm:block">
              {user?.role}
            </span>
          </div>
        </header>

        <main className="flex-1 overflow-auto p-6 lg:p-8">{children}</main>
      </div>
    </div>
  );
}
