'use client';
import { useState } from 'react';
import { Package } from 'lucide-react';
import { ModuleGate } from '@/components/module-gate';
import { DateRangePicker } from '@/modules/reports/components/date-range-picker';
import { StatCardLarge } from '@/modules/reports/components/stat-card-large';
import { PieChartCard } from '@/modules/reports/components/pie-chart-card';
import { BarChartCard } from '@/modules/reports/components/bar-chart-card';
import { useInventoryReport } from '@/modules/reports/hooks/use-reports';
import { format, subDays } from 'date-fns';

export default function InventoryReportPage() {
  const [range, setRange] = useState({
    from: format(subDays(new Date(), 30), 'yyyy-MM-dd'),
    to: format(new Date(), 'yyyy-MM-dd'),
  });
  const { data, isLoading } = useInventoryReport(range);

  return (
    <ModuleGate moduleSlug="reports">
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <h1 className="text-2xl font-bold text-white">Reporte Inventario</h1>
          <DateRangePicker value={range} onChange={setRange} />
        </div>
        {isLoading && <div className="text-slate-400">Cargando...</div>}
        {data && (
          <>
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
              <StatCardLarge title="Total Items" value={data.totalItems} icon={<Package size={18} />} />
              <StatCardLarge title="Utilización" value={`${data.utilizationRate}%`} />
              <StatCardLarge title="Productos" value={data.totalProducts} />
              <StatCardLarge title="Bajo Stock" value={data.lowStockProducts?.length ?? 0} />
            </div>
            <div className="grid gap-4 lg:grid-cols-2">
              <PieChartCard title="Items por Status" data={data.itemsByStatus ?? []} />
              <BarChartCard
                title="Top Productos Rentados"
                data={data.topRentedProducts ?? []}
                xKey="name"
                yKey="count"
                color="#F59E0B"
              />
            </div>
            {data.lowStockProducts?.length > 0 && (
              <div className="rounded-xl border border-yellow-500/20 bg-yellow-500/5 p-4">
                <h3 className="mb-3 text-sm font-semibold text-yellow-400">Alertas Stock Bajo</h3>
                <div className="space-y-1">
                  {data.lowStockProducts.map(
                    (p: { id: string; name: string; available: number; minStock: number }) => (
                      <div key={p.id} className="flex items-center justify-between text-sm">
                        <span className="text-slate-300">{p.name}</span>
                        <span className="text-yellow-400">
                          {p.available} / {p.minStock} mín.
                        </span>
                      </div>
                    ),
                  )}
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </ModuleGate>
  );
}
