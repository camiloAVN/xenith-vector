'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { LayoutDashboard, Building2, Settings, ArrowLeft, LogOut, UserCog, type LucideIcon } from 'lucide-react';
import { useAuth } from '@/providers/auth-provider';

function AdminNavItem({
  href,
  icon: Icon,
  label,
  currentPath,
}: {
  href: string;
  icon: LucideIcon;
  label: string;
  currentPath: string;
}) {
  const active = currentPath === href || (href !== '/admin' && currentPath.startsWith(href));
  return (
    <Link
      href={href}
      className={`flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors ${
        active
          ? 'bg-violet-700 text-white'
          : 'text-violet-200 hover:bg-violet-800 hover:text-white'
      }`}
    >
      <Icon size={18} />
      {label}
    </Link>
  );
}

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const { user, logout } = useAuth();
  const pathname = usePathname();

  return (
    <div className="flex h-screen overflow-hidden bg-gray-50">
      <aside className="flex w-64 flex-shrink-0 flex-col bg-violet-900">
        <div className="flex h-16 items-center border-b border-violet-800 px-4">
          <div>
            <p className="text-base font-bold text-white">Super Admin</p>
            <p className="text-xs text-violet-300">Xenith Vector</p>
          </div>
        </div>

        <nav className="flex-1 space-y-1 px-3 py-4">
          <AdminNavItem href="/admin" icon={LayoutDashboard} label="Dashboard" currentPath={pathname} />
          <AdminNavItem href="/admin/tenants" icon={Building2} label="Tenants" currentPath={pathname} />
          <AdminNavItem href="/admin/settings" icon={Settings} label="Configuración" currentPath={pathname} />
          <AdminNavItem href="/users" icon={UserCog} label="Usuarios" currentPath={pathname} />

          <div className="my-2 border-t border-violet-800" />
          <Link
            href="/dashboard"
            className="flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium text-violet-200 hover:bg-violet-800 hover:text-white"
          >
            <ArrowLeft size={18} />
            Volver al Portal
          </Link>
        </nav>

        <div className="flex items-center justify-between border-t border-violet-800 px-4 py-3">
          <div className="min-w-0">
            <p className="truncate text-sm font-medium text-white">{user?.role ?? 'Admin'}</p>
            <p className="truncate text-xs text-violet-300">{user?.sub?.slice(0, 8)}…</p>
          </div>
          <button
            onClick={logout}
            className="ml-2 rounded-md p-1.5 text-violet-300 hover:bg-violet-800 hover:text-white"
            title="Cerrar sesión"
          >
            <LogOut size={16} />
          </button>
        </div>
      </aside>

      <div className="flex flex-1 flex-col overflow-hidden">
        <header className="flex h-16 items-center justify-between border-b border-gray-200 bg-white px-6">
          <span className="text-sm font-semibold text-gray-700">Super Admin Panel</span>
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-full bg-violet-100 text-sm font-semibold text-violet-700">
              {(user?.role ?? 'A').charAt(0).toUpperCase()}
            </div>
            <span className="hidden text-sm font-medium text-gray-700 sm:block">{user?.role}</span>
          </div>
        </header>

        <main className="flex-1 overflow-auto p-6 lg:p-8">{children}</main>
      </div>
    </div>
  );
}
