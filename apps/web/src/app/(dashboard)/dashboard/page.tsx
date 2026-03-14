'use client';

import Link from 'next/link';
import {
  Users,
  Package,
  Radio,
  FileText,
  Receipt,
  Mail,
  Calendar,
  CheckSquare,
  BarChart3,
  TrendingUp,
  type LucideIcon,
} from 'lucide-react';
import { useAuth } from '@/providers/auth-provider';
import { getActiveModules, hasModule } from '@/lib/module-loader';
import { useLeadStats } from '@/modules/crm/hooks/use-leads';
import { useContacts } from '@/modules/crm/hooks/use-contacts';
import { useCompanies } from '@/modules/crm/hooks/use-companies';
import { useProductStats } from '@/modules/inventory/hooks/use-products';
import { useQuoteStats } from '@/modules/quotes/hooks/use-quotes';
import { useInvoiceStats } from '@/modules/quotes/hooks/use-invoices';
import { useUpcomingEvents } from '@/modules/calendar/hooks/use-events';
import { useTaskStats } from '@/modules/tasks/hooks/use-tasks';
import { StatCard } from '@/components/ui/stat-card';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';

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

function CrmStatsSection() {
  const { data: stats } = useLeadStats();
  const { data: contacts } = useContacts({ page: 1 });
  const { data: companies } = useCompanies({ page: 1 });

  return (
    <div className="space-y-4">
      <h2 className="text-sm font-semibold text-slate-300">CRM — Resumen</h2>
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        <StatCard
          title="Contactos"
          value={contacts?.meta.total ?? '—'}
          icon={<Users size={18} />}
        />
        <StatCard
          title="Empresas"
          value={companies?.meta.total ?? '—'}
          icon={<Package size={18} />}
        />
        <StatCard
          title="Leads activos"
          value={stats?.total ?? '—'}
          icon={<TrendingUp size={18} />}
        />
        <StatCard
          title="Pipeline"
          value={stats ? `$${(stats.pipelineValue / 1_000_000).toFixed(1)}M` : '—'}
          description={stats ? `${stats.conversionRate.toFixed(1)}% conversión` : undefined}
          icon={<BarChart3 size={18} />}
        />
      </div>
    </div>
  );
}

function InventoryStatsSection() {
  const { data: stats } = useProductStats();
  return (
    <div className="space-y-4">
      <h2 className="text-sm font-semibold text-slate-300">Inventario — Resumen</h2>
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        <StatCard title="Items Disponibles" value={stats?.availableItems ?? '—'} icon={<Package size={18} />} />
        <StatCard title="En Renta" value={stats?.rentedItems ?? '—'} icon={<BarChart3 size={18} />} />
        <StatCard title="Mantenimiento" value={stats?.maintenanceItems ?? '—'} icon={<Radio size={18} />} />
        <StatCard
          title="Bajo Stock"
          value={stats?.lowStockProducts?.length ?? '—'}
          description={stats?.lowStockProducts?.length ? 'productos bajo mínimo' : undefined}
          icon={<CheckSquare size={18} />}
        />
      </div>
    </div>
  );
}

function QuotesStatsSection() {
  const { data: stats } = useQuoteStats();
  return (
    <div className="space-y-4">
      <h2 className="text-sm font-semibold text-slate-300">Cotizaciones — Resumen</h2>
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
        <StatCard
          title="Pendientes"
          value={stats ? stats.draftCount + stats.sentCount : '—'}
          icon={<FileText size={18} />}
        />
        <StatCard
          title="Aceptadas"
          value={stats?.acceptedCount ?? '—'}
          icon={<TrendingUp size={18} />}
        />
        <StatCard
          title="Valor Aceptado"
          value={stats ? `$${(stats.totalAcceptedValue / 1_000_000).toFixed(1)}M` : '—'}
          description={stats ? `${stats.conversionRate.toFixed(1)}% conversión` : undefined}
          icon={<BarChart3 size={18} />}
        />
      </div>
    </div>
  );
}

function CalendarSection() {
  const { data: events = [] } = useUpcomingEvents(3);
  return (
    <div className="space-y-4">
      <h2 className="text-sm font-semibold text-slate-300">Próximos Eventos</h2>
      {events.length === 0 ? (
        <p className="text-sm text-slate-500">Sin eventos próximos.</p>
      ) : (
        <div className="grid gap-3 sm:grid-cols-3">
          {events.map((ev) => (
            <Link key={ev.id} href={`/calendar/${ev.id}`} className="rounded-xl border border-white/10 bg-white/5 p-4 hover:bg-white/8">
              <div className="flex items-start gap-2">
                <div className="mt-1 h-2 w-2 flex-shrink-0 rounded-full" style={{ backgroundColor: ev.color ?? '#64748B' }} />
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-white">{ev.title}</p>
                  <p className="text-xs text-slate-400">{format(new Date(ev.startDate), 'd MMM, HH:mm', { locale: es })}</p>
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}

function TasksSection() {
  const { data: stats } = useTaskStats();
  return (
    <div className="space-y-4">
      <h2 className="text-sm font-semibold text-slate-300">Tareas — Resumen</h2>
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
        <StatCard title="Tareas Pendientes" value={stats ? stats.total - stats.completed : '—'} icon={<CheckSquare size={18} />} />
        <StatCard
          title="Tareas Vencidas"
          value={stats?.overdue ?? '—'}
          description={stats?.overdue ? 'requieren atención' : undefined}
          icon={<CheckSquare size={18} />}
        />
        <StatCard title="Completadas" value={stats?.completed ?? '—'} icon={<CheckSquare size={18} />} />
      </div>
    </div>
  );
}

function InvoicesStatsSection() {
  const { data: stats } = useInvoiceStats();
  return (
    <div className="space-y-4">
      <h2 className="text-sm font-semibold text-slate-300">Facturación — Resumen</h2>
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-2">
        <StatCard
          title="Por Cobrar"
          value={stats ? `$${(stats.pending / 1_000_000).toFixed(1)}M` : '—'}
          icon={<Receipt size={18} />}
        />
        <StatCard
          title="Facturas Vencidas"
          value={stats?.overdueCount ?? '—'}
          description={stats?.overdueCount ? 'requieren atención' : undefined}
          icon={<CheckSquare size={18} />}
        />
      </div>
    </div>
  );
}

export default function DashboardPage() {
  const { user } = useAuth();
  const activeModules = getActiveModules(user?.modules ?? []);
  const hasCrm = hasModule(user?.modules ?? [], 'crm');
  const hasCalendar = hasModule(user?.modules ?? [], 'calendar');
  const hasTasks = hasModule(user?.modules ?? [], 'tasks');

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-white">
          Bienvenido{user?.email ? `, ${user.email.split('@')[0]}` : ''}
        </h1>
        <p className="mt-1 text-sm text-slate-400">Resumen de tu organización</p>
      </div>

      {hasCrm && <CrmStatsSection />}
      {hasModule(user?.modules ?? [], 'inventory') && <InventoryStatsSection />}
      {hasModule(user?.modules ?? [], 'quotes') && <QuotesStatsSection />}
      {hasModule(user?.modules ?? [], 'invoices') && <InvoicesStatsSection />}
      {hasCalendar && <CalendarSection />}
      {hasTasks && <TasksSection />}

      <div>
        <h2 className="mb-4 text-sm font-semibold text-slate-300">Módulos activos</h2>
        {activeModules.length === 0 ? (
          <div className="rounded-xl border border-dashed border-white/10 p-12 text-center">
            <p className="text-slate-400">No tienes módulos activos.</p>
            <p className="mt-1 text-sm text-slate-500">
              Contacta al administrador para activar módulos en tu organización.
            </p>
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {activeModules.map((mod) => {
              const Icon = ICON_MAP[mod.icon] ?? Users;
              return (
                <div
                  key={mod.slug}
                  className="flex flex-col rounded-xl border border-white/10 bg-white/5 p-5 transition-colors hover:bg-white/8"
                >
                  <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-500/15 text-indigo-400">
                    <Icon size={20} />
                  </div>
                  <h2 className="text-sm font-semibold text-white">{mod.name}</h2>
                  <p className="mt-1 flex-1 text-xs text-slate-400">{mod.description}</p>
                  <Link
                    href={mod.route}
                    className="mt-4 inline-flex items-center justify-center rounded-xl bg-indigo-600 px-3 py-1.5 text-xs font-medium text-white transition-colors hover:bg-indigo-700"
                  >
                    Ir al módulo
                  </Link>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
