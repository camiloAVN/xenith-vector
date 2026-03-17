'use client';
import { useState } from 'react';
import { ModuleGate } from '@/components/module-gate';
import { DateRangePicker } from '@/modules/reports/components/date-range-picker';
import { StatCardLarge } from '@/modules/reports/components/stat-card-large';
import { PieChartCard } from '@/modules/reports/components/pie-chart-card';
import { useQuotesReport } from '@/modules/reports/hooks/use-reports';
import { format, subDays } from 'date-fns';

export default function FinancialReportPage() {
  const [range, setRange] = useState({
    from: format(subDays(new Date(), 30), 'yyyy-MM-dd'),
    to: format(new Date(), 'yyyy-MM-dd'),
  });
  const { data, isLoading } = useQuotesReport(range);

  function formatCOP(v: number) {
    return `$${Math.round(v).toLocaleString('es-CO')}`;
  }

  return (
    <ModuleGate moduleSlug="reports">
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <h1 className="text-2xl font-bold text-white">Reporte Financiero</h1>
          <DateRangePicker value={range} onChange={setRange} />
        </div>
        {isLoading && <div className="text-slate-400">Cargando...</div>}
        {data && (
          <>
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
              <StatCardLarge title="Cotizaciones" value={data.totalQuotes} />
              <StatCardLarge title="Valor Cotizado" value={formatCOP(data.totalQuotedValue)} />
              <StatCardLarge title="Valor Aceptado" value={formatCOP(data.totalAcceptedValue)} />
              <StatCardLarge title="Conversión" value={`${data.conversionRate}%`} />
            </div>
            <div className="grid gap-4 lg:grid-cols-2">
              <PieChartCard title="Cotizaciones por Status" data={data.quotesByStatus ?? []} />
              <PieChartCard title="Pagos por Método" data={data.paymentMethodBreakdown ?? []} />
            </div>
            {data.invoiceSummary && (
              <div className="space-y-4">
                <h2 className="text-sm font-semibold text-slate-300">Resumen de Facturas</h2>
                <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
                  <StatCardLarge title="Total Facturado" value={formatCOP(data.invoiceSummary.totalBilled)} />
                  <StatCardLarge title="Cobrado" value={formatCOP(data.invoiceSummary.totalPaid)} />
                  <StatCardLarge title="Por Cobrar" value={formatCOP(data.invoiceSummary.pending)} />
                  <StatCardLarge title="Facturas Vencidas" value={data.invoiceSummary.overdueCount} />
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </ModuleGate>
  );
}
