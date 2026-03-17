'use client';
import { useState } from 'react';
import { Users } from 'lucide-react';
import { ModuleGate } from '@/components/module-gate';
import { DateRangePicker } from '@/modules/reports/components/date-range-picker';
import { StatCardLarge } from '@/modules/reports/components/stat-card-large';
import { PieChartCard } from '@/modules/reports/components/pie-chart-card';
import { BarChartCard } from '@/modules/reports/components/bar-chart-card';
import { useCrmReport } from '@/modules/reports/hooks/use-reports';
import { format, subDays } from 'date-fns';

export default function CrmReportPage() {
  const [range, setRange] = useState({
    from: format(subDays(new Date(), 30), 'yyyy-MM-dd'),
    to: format(new Date(), 'yyyy-MM-dd'),
  });
  const { data, isLoading } = useCrmReport(range);

  function formatCOP(v: number) {
    return `$${Math.round(v).toLocaleString('es-CO')}`;
  }

  return (
    <ModuleGate moduleSlug="reports">
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <h1 className="text-2xl font-bold text-white">Reporte CRM</h1>
          <DateRangePicker value={range} onChange={setRange} />
        </div>
        {isLoading && <div className="text-slate-400">Cargando...</div>}
        {data && (
          <>
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
              <StatCardLarge title="Contactos" value={data.totalContacts} icon={<Users size={18} />} />
              <StatCardLarge title="Nuevos" value={data.newContactsInPeriod} />
              <StatCardLarge title="Pipeline" value={formatCOP(data.pipelineValue)} />
              <StatCardLarge title="Conversión" value={`${data.conversionRate}%`} />
            </div>
            <div className="grid gap-4 lg:grid-cols-2">
              <PieChartCard title="Por Fuente" data={data.contactsBySource ?? []} />
              <BarChartCard title="Leads por Stage" data={data.leadsByStage ?? []} xKey="stage" yKey="count" />
            </div>
            <BarChartCard
              title="Actividades por Tipo"
              data={data.activitySummary ?? []}
              xKey="type"
              yKey="count"
              color="#10B981"
            />
          </>
        )}
      </div>
    </ModuleGate>
  );
}
