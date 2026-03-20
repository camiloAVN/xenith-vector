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
  Building2,
  TrendingUp,
  ChevronDown,
  MapPin,
  ArrowRightLeft,
  Zap,
  UserCog,
  FolderKanban,
  type LucideIcon,
} from 'lucide-react';
import { useAuth } from '@/providers/auth-provider';
import { useTheme } from '@/providers/theme-provider';
import { getActiveModules, canViewModule } from '@/lib/module-loader';
import { NotificationsBell } from '@/components/notifications-bell';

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
  FolderKanban,
};

function TasksNavGroup({ currentPath, onNavigate }: { currentPath: string; onNavigate?: () => void }) {
  const tasksActive = currentPath.startsWith('/tasks');
  const [open, setOpen] = useState(tasksActive);

  return (
    <div>
      <button
        onClick={() => setOpen((v) => !v)}
        className={`flex w-full items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium transition-colors ${
          tasksActive ? 'bg-indigo-500/20 text-indigo-300' : 'text-slate-400 hover:bg-white/5 hover:text-slate-200'
        }`}
      >
        <CheckSquare size={18} />
        <span className="flex-1 text-left">Tareas</span>
        <ChevronDown size={14} className={`transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>
      {open && (
        <div className="mt-1 space-y-0.5">
          <NavItem href="/tasks" icon={CheckSquare} label="Tableros" currentPath={currentPath} onClick={onNavigate} indent />
          <NavItem href="/tasks/my" icon={CheckSquare} label="Mis Tareas" currentPath={currentPath} onClick={onNavigate} indent />
        </div>
      )}
    </div>
  );
}

function NavItem({
  href,
  icon: Icon,
  label,
  currentPath,
  onClick,
  indent,
}: {
  href: string;
  icon: LucideIcon;
  label: string;
  currentPath: string;
  onClick?: () => void;
  indent?: boolean;
}) {
  const active = currentPath === href || currentPath.startsWith(href + '/');
  return (
    <Link
      href={href}
      onClick={onClick}
      className={`flex items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium transition-colors ${
        indent ? 'ml-3 pl-4' : ''
      } ${
        active
          ? 'bg-indigo-500/20 text-indigo-300'
          : 'text-slate-400 hover:bg-white/5 hover:text-slate-200'
      }`}
    >
      <Icon size={indent ? 15 : 18} />
      {label}
    </Link>
  );
}

function InventoryNavGroup({ currentPath, onNavigate }: { currentPath: string; onNavigate?: () => void }) {
  const inventoryActive = currentPath.startsWith('/inventory');
  const [open, setOpen] = useState(inventoryActive);

  return (
    <div>
      <button
        onClick={() => setOpen((v) => !v)}
        className={`flex w-full items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium transition-colors ${
          inventoryActive ? 'bg-indigo-500/20 text-indigo-300' : 'text-slate-400 hover:bg-white/5 hover:text-slate-200'
        }`}
      >
        <Package size={18} />
        <span className="flex-1 text-left">Inventario</span>
        <ChevronDown size={14} className={`transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>
      {open && (
        <div className="mt-1 space-y-0.5">
          <NavItem href="/inventory" icon={Package} label="Productos" currentPath={currentPath} onClick={onNavigate} indent />
          <NavItem href="/inventory/movements" icon={ArrowRightLeft} label="Movimientos" currentPath={currentPath} onClick={onNavigate} indent />
          <NavItem href="/inventory/locations" icon={MapPin} label="Ubicaciones" currentPath={currentPath} onClick={onNavigate} indent />
          <NavItem href="/inventory/quick" icon={Zap} label="Checkout Rápido" currentPath={currentPath} onClick={onNavigate} indent />
        </div>
      )}
    </div>
  );
}

function CrmNavGroup({ currentPath, onNavigate }: { currentPath: string; onNavigate?: () => void }) {
  const crmActive =
    currentPath.startsWith('/contacts') ||
    currentPath.startsWith('/leads');
  const [open, setOpen] = useState(crmActive);

  return (
    <div>
      <button
        onClick={() => setOpen((v) => !v)}
        className={`flex w-full items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium transition-colors ${
          crmActive ? 'bg-indigo-500/20 text-indigo-300' : 'text-slate-400 hover:bg-white/5 hover:text-slate-200'
        }`}
      >
        <Users size={18} />
        <span className="flex-1 text-left">CRM</span>
        <ChevronDown size={14} className={`transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>
      {open && (
        <div className="mt-1 space-y-0.5">
          <NavItem href="/contacts" icon={Users} label="Contactos" currentPath={currentPath} onClick={onNavigate} indent />
          <NavItem href="/contacts/companies" icon={Building2} label="Empresas" currentPath={currentPath} onClick={onNavigate} indent />
          <NavItem href="/leads" icon={TrendingUp} label="Leads" currentPath={currentPath} onClick={onNavigate} indent />
        </div>
      )}
    </div>
  );
}

function ReportsNavGroup({
  currentPath,
  onNavigate,
  hasSubItems,
}: {
  currentPath: string;
  onNavigate?: () => void;
  hasSubItems: { crm: boolean; inventory: boolean; quotes: boolean };
}) {
  const reportsActive = currentPath.startsWith('/reports');
  const [open, setOpen] = useState(reportsActive);
  return (
    <div>
      <button
        onClick={() => setOpen((v) => !v)}
        className={`flex w-full items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium transition-colors ${
          reportsActive ? 'bg-indigo-500/20 text-indigo-300' : 'text-slate-400 hover:bg-white/5 hover:text-slate-200'
        }`}
      >
        <BarChart3 size={18} />
        <span className="flex-1 text-left">Reportes</span>
        <ChevronDown size={14} className={`transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>
      {open && (
        <div className="mt-1 space-y-0.5">
          <NavItem href="/reports" icon={BarChart3} label="Dashboard" currentPath={currentPath} onClick={onNavigate} indent />
          {hasSubItems.crm && (
            <NavItem href="/reports/crm" icon={Users} label="CRM" currentPath={currentPath} onClick={onNavigate} indent />
          )}
          {hasSubItems.inventory && (
            <NavItem href="/reports/inventory" icon={Package} label="Inventario" currentPath={currentPath} onClick={onNavigate} indent />
          )}
          {hasSubItems.quotes && (
            <NavItem href="/reports/financial" icon={FileText} label="Financiero" currentPath={currentPath} onClick={onNavigate} indent />
          )}
        </div>
      )}
    </div>
  );
}

function ProyectosNavGroup({ currentPath, onNavigate }: { currentPath: string; onNavigate?: () => void }) {
  const active = currentPath.startsWith('/proyectos');
  const [open, setOpen] = useState(active);
  return (
    <div>
      <button
        onClick={() => setOpen((v) => !v)}
        className={`flex w-full items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium transition-colors ${
          active ? 'bg-indigo-500/20 text-indigo-300' : 'text-slate-400 hover:bg-white/5 hover:text-slate-200'
        }`}
      >
        <FolderKanban size={18} />
        <span className="flex-1 text-left">Proyectos</span>
        <ChevronDown size={14} className={`transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>
      {open && (
        <div className="mt-1 space-y-0.5">
          <NavItem href="/proyectos" icon={FolderKanban} label="Todos los proyectos" currentPath={currentPath} onClick={onNavigate} indent />
          <NavItem href="/proyectos/mis" icon={FolderKanban} label="Mis proyectos" currentPath={currentPath} onClick={onNavigate} indent />
        </div>
      )}
    </div>
  );
}

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const { user, logout } = useAuth();
  const { themeConfig } = useTheme();
  const pathname = usePathname();
  const isLightTheme = themeConfig.type === 'light';
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const modulePerms = user?.modulePermissions ?? {};
  const hasCrm = canViewModule(user?.modules ?? [], modulePerms, 'crm');
  const hasInventory = canViewModule(user?.modules ?? [], modulePerms, 'inventory');
  const hasTasks = canViewModule(user?.modules ?? [], modulePerms, 'tasks');
  const hasReports = canViewModule(user?.modules ?? [], modulePerms, 'reports');
  const hasQuotes = canViewModule(user?.modules ?? [], modulePerms, 'quotes');
  const hasProyectos = canViewModule(user?.modules ?? [], modulePerms, 'proyectos');
  const activeModules = getActiveModules(user?.modules ?? []).filter(
    (mod) => canViewModule(user?.modules ?? [], modulePerms, mod.slug),
  );
  const closeSidebar = () => setSidebarOpen(false);

  const sidebarContent = (
    <aside className="flex h-full w-64 flex-shrink-0 flex-col border-r border-white/10 bg-slate-900">
      <div className="flex h-16 items-center border-b border-white/10 px-4">
        <div className="flex flex-col gap-0.5">
          <img
            src="/logo_xenith_vector.png"
            alt="Xenith Vector"
            className={`h-12 w-auto object-contain brightness-0 ${isLightTheme ? '' : 'invert'}`}
          />
        </div>
      </div>

      <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
        <NavItem href="/dashboard" icon={Home} label="Dashboard" currentPath={pathname} onClick={closeSidebar} />

        {hasCrm && <CrmNavGroup currentPath={pathname} onNavigate={closeSidebar} />}
        {hasInventory && <InventoryNavGroup currentPath={pathname} onNavigate={closeSidebar} />}

        {activeModules
          .filter(
            (mod) =>
              mod.slug !== 'crm' &&
              mod.slug !== 'inventory' &&
              mod.slug !== 'tasks' &&
              mod.slug !== 'reports' &&
              mod.slug !== 'proyectos',
          )
          .map((mod) => {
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

        {hasTasks && <TasksNavGroup currentPath={pathname} onNavigate={closeSidebar} />}
        {hasProyectos && <ProyectosNavGroup currentPath={pathname} onNavigate={closeSidebar} />}

        {hasReports && (
          <ReportsNavGroup
            currentPath={pathname}
            onNavigate={closeSidebar}
            hasSubItems={{ crm: hasCrm, inventory: hasInventory, quotes: hasQuotes }}
          />
        )}

        <div className="my-2 border-t border-white/10" />
        <NavItem href="/settings" icon={Settings} label="Configuración" currentPath={pathname} onClick={closeSidebar} />
        {(user?.isOwner || user?.isSuperAdmin || user?.role === 'super_admin' || user?.modulePermissions?.['users']?.view) && (
          <NavItem href="/users" icon={UserCog} label="Usuarios" currentPath={pathname} onClick={closeSidebar} />
        )}
        {(user?.isSuperAdmin || user?.role === 'super_admin') && (
          <NavItem href="/admin" icon={Shield} label="Admin Panel" currentPath={pathname} onClick={closeSidebar} />
        )}
      </nav>

      <div className="border-t border-white/10 px-3 py-3">
        <div className="flex items-center gap-2">
          <Link
            href="/profile"
            onClick={closeSidebar}
            className="flex min-w-0 flex-1 items-center gap-2.5 rounded-xl px-2 py-2 transition-colors hover:bg-white/5"
          >
            <div className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full bg-indigo-500/20 text-sm font-semibold text-indigo-300">
              {(user?.email ?? user?.role ?? 'U').charAt(0).toUpperCase()}
            </div>
            <div className="min-w-0">
              <p className="truncate text-sm font-medium text-slate-200">
                {user?.email ?? user?.role ?? 'Usuario'}
              </p>
              <p className="truncate text-xs capitalize text-slate-500">{user?.role ?? ''}</p>
            </div>
          </Link>
          <button
            onClick={logout}
            className="flex-shrink-0 rounded-xl p-1.5 text-slate-400 hover:bg-white/5 hover:text-slate-200"
            title="Cerrar sesión"
          >
            <LogOut size={16} />
          </button>
        </div>
      </div>
    </aside>
  );

  return (
    <div className="flex h-screen overflow-hidden bg-slate-950">
      {sidebarOpen && (
        <div className="fixed inset-0 z-20 bg-black/60 backdrop-blur-sm lg:hidden" onClick={closeSidebar} />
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
        <header className="flex h-16 items-center justify-between border-b border-white/10 bg-slate-900 px-4 lg:px-6">
          <button
            onClick={() => setSidebarOpen((v) => !v)}
            className="rounded-xl p-1.5 text-slate-400 hover:bg-white/5 lg:hidden"
          >
            {sidebarOpen ? <X size={20} /> : <Menu size={20} />}
          </button>

          <nav className="hidden text-sm text-slate-500 lg:flex lg:items-center">
            <Link href="/dashboard" className="hover:text-slate-200">Dashboard</Link>
            {pathname !== '/dashboard' && (
              <>
                <span className="mx-2 text-slate-700">/</span>
                <span className="capitalize text-slate-300">
                  {pathname.split('/').filter(Boolean).pop()}
                </span>
              </>
            )}
          </nav>

          <div className="flex items-center gap-2">
            <NotificationsBell />
            <div className="flex h-8 w-8 items-center justify-center rounded-full bg-indigo-500/20 text-sm font-semibold text-indigo-300">
              {(user?.email ?? user?.role ?? 'U').charAt(0).toUpperCase()}
            </div>
            <span className="hidden text-sm font-medium text-slate-300 sm:block">
              {user?.email?.split('@')[0] ?? user?.role}
            </span>
          </div>
        </header>

        <main className="flex-1 overflow-auto p-6 lg:p-8">{children}</main>
      </div>
    </div>
  );
}
