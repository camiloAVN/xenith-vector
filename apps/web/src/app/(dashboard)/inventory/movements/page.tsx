'use client';

import { useState } from 'react';
import { useMovements } from '@/modules/inventory/hooks/use-movements';
import { DataTable, Pagination, type Column } from '@/components/ui/data-table';
import { Badge } from '@/components/ui/badge';
import { ModuleGate } from '@/components/module-gate';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import type { StockMovement } from '@xenith/shared-types';

const TYPE_LABELS: Record<string, string> = {
  CHECK_OUT: 'Salida', CHECK_IN: 'Entrada', TRANSFER: 'Transferencia',
  MAINTENANCE_OUT: 'A Mantenimiento', MAINTENANCE_IN: 'De Mantenimiento',
  LOST: 'Perdido', FOUND: 'Encontrado', ADJUSTMENT: 'Ajuste',
};

const TYPE_VARIANTS: Record<string, 'warning' | 'success' | 'info' | 'purple' | 'danger' | 'slate'> = {
  CHECK_OUT: 'warning', CHECK_IN: 'success', TRANSFER: 'info',
  MAINTENANCE_OUT: 'purple', MAINTENANCE_IN: 'info',
  LOST: 'danger', FOUND: 'success', ADJUSTMENT: 'slate',
};

const COLUMNS: Column<StockMovement>[] = [
  { key: 'createdAt', header: 'Fecha/Hora', render: (m) => format(new Date(m.createdAt), "d MMM yyyy HH:mm", { locale: es }) },
  { key: 'product', header: 'Producto', render: (m) => (m.stockItem as any)?.product?.name ?? '—' },
  { key: 'serial', header: 'Serial', render: (m) => m.stockItem?.serialNumber ?? <span className="text-slate-500">Sin serial</span> },
  { key: 'type', header: 'Tipo', render: (m) => <Badge variant={TYPE_VARIANTS[m.type] ?? 'default'}>{TYPE_LABELS[m.type] ?? m.type}</Badge> },
  { key: 'from', header: 'Desde', render: (m) => (m.fromLocation as any)?.name ?? '—' },
  { key: 'to', header: 'Hasta', render: (m) => (m.toLocation as any)?.name ?? '—' },
  { key: 'user', header: 'Usuario', render: (m) => m.user ? `${m.user.firstName} ${m.user.lastName}` : '—' },
  { key: 'eventReference', header: 'Referencia', render: (m) => m.eventReference ?? '—' },
];

const MOVEMENT_TYPES = ['CHECK_OUT', 'CHECK_IN', 'TRANSFER', 'MAINTENANCE_OUT', 'MAINTENANCE_IN', 'LOST', 'FOUND'];

export default function MovementsPage() {
  const [type, setType] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [page, setPage] = useState(1);

  const filters = { type: type || undefined, dateFrom: dateFrom || undefined, dateTo: dateTo || undefined, page };
  const { data, isLoading } = useMovements(filters);
  const movements = data?.data ?? [];
  const totalPages = data?.meta ? Math.ceil(data.meta.total / data.meta.pageSize) : 1;

  return (
    <ModuleGate moduleSlug="inventory">
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-white">Historial de Movimientos</h1>
          <p className="mt-1 text-sm text-slate-400">{data?.meta.total ?? 0} movimientos registrados</p>
        </div>

        <div className="flex flex-wrap gap-3">
          <select
            value={type}
            onChange={(e) => { setType(e.target.value); setPage(1); }}
            className="rounded-xl border border-white/10 bg-slate-800 px-3 py-2 text-sm text-slate-200"
          >
            <option value="">Todos los tipos</option>
            {MOVEMENT_TYPES.map((t) => <option key={t} value={t}>{TYPE_LABELS[t]}</option>)}
          </select>
          <input
            type="date"
            value={dateFrom}
            onChange={(e) => { setDateFrom(e.target.value); setPage(1); }}
            className="rounded-xl border border-white/10 bg-slate-800 px-3 py-2 text-sm text-slate-200"
          />
          <span className="self-center text-slate-500">—</span>
          <input
            type="date"
            value={dateTo}
            onChange={(e) => { setDateTo(e.target.value); setPage(1); }}
            className="rounded-xl border border-white/10 bg-slate-800 px-3 py-2 text-sm text-slate-200"
          />
        </div>

        <DataTable
          columns={COLUMNS}
          data={movements}
          isLoading={isLoading}
          keyField="id"
          emptyMessage="No hay movimientos registrados"
          footer={<Pagination page={page} totalPages={totalPages} onPageChange={setPage} />}
        />
      </div>
    </ModuleGate>
  );
}
