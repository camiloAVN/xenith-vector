'use client';
import { useState } from 'react';
import { Users, Package, FileText, Calendar, CheckSquare } from 'lucide-react';
import { ModuleGate } from '@/components/module-gate';
import { useAuth } from '@/providers/auth-provider';
import { hasModule } from '@/lib/module-loader';
import { DateRangePicker } from '@/modules/reports/components/date-range-picker';
import { StatCardLarge } from '@/modules/reports/components/stat-card-large';
import { PieChartCard } from '@/modules/reports/components/pie-chart-card';
import { BarChartCard } from '@/modules/reports/components/bar-chart-card';
import { useFullDashboard } from '@/modules/reports/hooks/use-reports';
import { format, subDays } from 'date-fns';

export default function ReportsPage() {
  const { user } = useAuth();
  const [range, setRange] = useState({
    from: format(subDays(new Date(), 30), 'yyyy-MM-dd'),
    to: format(new Date(), 'yyyy-MM-dd'),
  });
  const { data, isLoading } = useFullDashboard(range);

  const hasCrm = hasModule(user?.modules ?? [], 'crm');
  const hasInventory = hasModule(user?.modules ?? [], 'inventory');
  const hasQuotes = hasModule(user?.modules ?? [], 'quotes');
  const hasCalendar = hasModule(user?.modules ?? [], 'calendar');
  const hasTasks = hasModule(user?.modules ?? [], 'tasks');

  function formatCOP(v: number) {
    return `$${Math.round(v).toLocaleString('es-CO')}`;
  }

  return (
    <ModuleGate moduleSlug="reports">
      <div className="space-y-8">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <h1 className="text-2xl font-bold text-white">Reportes & Analytics</h1>
          <DateRangePicker value={range} onChange={setRange} />
        </div>

        {isLoading && <div className="text-slate-400">Cargando reportes...</div>}

        {/* CRM Section */}
        {hasCrm && data?.crm && (
          <section className="space-y-4">
            <h2 className="flex items-center gap-2 text-sm font-semibold text-slate-300">
              <Users size={16} /> CRM
            </h2>
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
              <StatCardLarge title="Contactos" value={data.crm.totalContacts} icon={<Users size={18} />} />
              <StatCardLarge title="Nuevos (periodo)" value={data.crm.newContactsInPeriod} />
              <StatCardLarge title="Leads Totales" value={data.crm.totalLeads} />
              <StatCardLarge
                title="Pipeline"
                value={formatCOP(data.crm.pipelineValue)}
                description={`${data.crm.conversionRate}% conv.`}
              />
            </div>
            <div className="grid gap-4 lg:grid-cols-2">
              <PieChartCard title="Contactos por Fuente" data={data.crm.contactsBySource ?? []} />
              <BarChartCard
                title="Leads por Stage"
                data={data.crm.leadsByStage ?? []}
                xKey="stage"
                yKey="count"
              />
            </div>
            {data.crm.activitySummary?.length > 0 && (
              <BarChartCard
                title="Actividades por Tipo"
                data={data.crm.activitySummary}
                xKey="type"
                yKey="count"
                color="#10B981"
              />
            )}
            {data.crm.topSellers?.length > 0 && (
              <div className="rounded-xl border border-white/10 bg-white/5 p-4">
                <h3 className="mb-3 text-sm font-semibold text-white">Top Vendedores</h3>
                <div className="space-y-2">
                  {data.crm.topSellers.map((s: { name: string; count: number }, i: number) => (
                    <div key={i} className="flex items-center justify-between text-sm">
                      <span className="text-slate-300">
                        {i + 1}. {s.name}
                      </span>
                      <span className="font-medium text-white">{s.count} deals</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </section>
        )}

        {/* Inventory Section */}
        {hasInventory && data?.inventory && (
          <section className="space-y-4">
            <h2 className="flex items-center gap-2 text-sm font-semibold text-slate-300">
              <Package size={16} /> Inventario
            </h2>
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
              <StatCardLarge title="Total Items" value={data.inventory.totalItems} icon={<Package size={18} />} />
              <StatCardLarge title="Utilización" value={`${data.inventory.utilizationRate}%`} />
              <StatCardLarge title="Productos" value={data.inventory.totalProducts} />
              <StatCardLarge title="Bajo Stock" value={data.inventory.lowStockProducts?.length ?? 0} />
            </div>
            <div className="grid gap-4 lg:grid-cols-2">
              <PieChartCard title="Items por Status" data={data.inventory.itemsByStatus ?? []} />
              <BarChartCard
                title="Top Productos Rentados"
                data={data.inventory.topRentedProducts ?? []}
                xKey="name"
                yKey="count"
                color="#F59E0B"
              />
            </div>
            {data.inventory.lowStockProducts?.length > 0 && (
              <div className="rounded-xl border border-yellow-500/20 bg-yellow-500/5 p-4">
                <h3 className="mb-3 text-sm font-semibold text-yellow-400">Alertas Stock Bajo</h3>
                <div className="space-y-1">
                  {data.inventory.lowStockProducts.map((p: { id: string; name: string; available: number; minStock: number }) => (
                    <div key={p.id} className="flex items-center justify-between text-sm">
                      <span className="text-slate-300">{p.name}</span>
                      <span className="text-yellow-400">
                        {p.available} / {p.minStock} mín.
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </section>
        )}

        {/* Quotes/Commercial Section */}
        {hasQuotes && data?.quotes && (
          <section className="space-y-4">
            <h2 className="flex items-center gap-2 text-sm font-semibold text-slate-300">
              <FileText size={16} /> Comercial
            </h2>
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
              <StatCardLarge title="Cotizaciones" value={data.quotes.totalQuotes} />
              <StatCardLarge title="Valor Cotizado" value={formatCOP(data.quotes.totalQuotedValue)} />
              <StatCardLarge title="Valor Aceptado" value={formatCOP(data.quotes.totalAcceptedValue)} />
              <StatCardLarge title="Conversión" value={`${data.quotes.conversionRate}%`} />
            </div>
            <div className="grid gap-4 lg:grid-cols-2">
              <PieChartCard title="Cotizaciones por Status" data={data.quotes.quotesByStatus ?? []} />
              <PieChartCard title="Pagos por Método" data={data.quotes.paymentMethodBreakdown ?? []} />
            </div>
            {data.quotes.invoiceSummary && (
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
                <StatCardLarge title="Total Facturado" value={formatCOP(data.quotes.invoiceSummary.totalBilled)} />
                <StatCardLarge title="Cobrado" value={formatCOP(data.quotes.invoiceSummary.totalPaid)} />
                <StatCardLarge title="Por Cobrar" value={formatCOP(data.quotes.invoiceSummary.pending)} />
                <StatCardLarge title="Facturas Vencidas" value={data.quotes.invoiceSummary.overdueCount} />
              </div>
            )}
          </section>
        )}

        {/* Calendar Section */}
        {hasCalendar && data?.calendar && (
          <section className="space-y-4">
            <h2 className="flex items-center gap-2 text-sm font-semibold text-slate-300">
              <Calendar size={16} /> Eventos
            </h2>
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
              <StatCardLarge title="Total Eventos" value={data.calendar.totalEvents} />
              <StatCardLarge title="Próximos" value={data.calendar.upcomingEvents?.length ?? 0} />
              <StatCardLarge title="Tipos" value={data.calendar.eventsByType?.length ?? 0} />
            </div>
            <div className="grid gap-4 lg:grid-cols-2">
              <PieChartCard title="Eventos por Tipo" data={data.calendar.eventsByType ?? []} />
              <BarChartCard
                title="Eventos por Mes"
                data={data.calendar.eventsPerMonth ?? []}
                xKey="month"
                yKey="count"
                color="#8B5CF6"
              />
            </div>
          </section>
        )}

        {/* Tasks Section */}
        {hasTasks && data?.tasks && (
          <section className="space-y-4">
            <h2 className="flex items-center gap-2 text-sm font-semibold text-slate-300">
              <CheckSquare size={16} /> Productividad
            </h2>
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
              <StatCardLarge title="Total Tareas" value={data.tasks.totalTasks} />
              <StatCardLarge title="Completadas" value={data.tasks.completedTasks} />
              <StatCardLarge title="Completación" value={`${data.tasks.completionRate}%`} />
              <StatCardLarge title="Vencidas" value={data.tasks.overdueCount} />
            </div>
            <div className="grid gap-4 lg:grid-cols-2">
              <PieChartCard title="Tareas por Prioridad" data={data.tasks.tasksByPriority ?? []} />
              {data.tasks.productivityByUser?.length > 0 && (
                <div className="rounded-xl border border-white/10 bg-white/5 p-4">
                  <h3 className="mb-3 text-sm font-semibold text-white">Productividad por Usuario</h3>
                  <div className="space-y-2">
                    {data.tasks.productivityByUser.map(
                      (u: { name: string; completed: number; total: number }, i: number) => (
                        <div key={i} className="flex items-center justify-between text-sm">
                          <span className="text-slate-300">{u.name}</span>
                          <span className="font-medium text-white">
                            {u.completed}/{u.total}
                          </span>
                        </div>
                      ),
                    )}
                  </div>
                </div>
              )}
            </div>
          </section>
        )}

        {!hasCrm && !hasInventory && !hasQuotes && !hasCalendar && !hasTasks && (
          <div className="rounded-xl border border-dashed border-white/10 p-12 text-center text-slate-400">
            Activa módulos para ver reportes.
          </div>
        )}

      </div>
    </ModuleGate>
  );
}
