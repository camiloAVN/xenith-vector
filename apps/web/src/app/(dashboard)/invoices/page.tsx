'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useInvoices, useInvoiceStats } from '@/modules/quotes/hooks/use-invoices';
import { InvoiceStatusBadge } from '@/modules/quotes/components/invoice-status-badge';
import { DataTable, Pagination, type Column } from '@/components/ui/data-table';
import { StatCard } from '@/components/ui/stat-card';
import { SearchInput } from '@/components/ui/search-input';
import { ModuleGate } from '@/components/module-gate';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import type { Invoice } from '@xenith/shared-types';

function formatCOP(n: number) {
  return `$${Math.round(n).toLocaleString('es-CO')}`;
}

const INVOICE_STATUSES = ['DRAFT', 'SENT', 'PAID', 'PARTIALLY_PAID', 'OVERDUE', 'CANCELLED'];

export default function InvoicesPage() {
  const router = useRouter();
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
  const filters = { search, status: status || undefined, page };
  const { data, isLoading } = useInvoices(filters);
  const { data: stats } = useInvoiceStats();
  const invoices = data?.data ?? [];
  const totalPages = data?.meta ? Math.ceil(data.meta.total / data.meta.pageSize) : 1;

  const COLUMNS: Column<Invoice>[] = [
    {
      key: 'number',
      header: 'Número',
      render: (inv) => (
        <span className="font-mono font-medium text-indigo-300">{inv.number}</span>
      ),
    },
    {
      key: 'contact',
      header: 'Cliente',
      render: (inv) =>
        inv.contact
          ? `${(inv.contact as { firstName: string; lastName: string }).firstName} ${(inv.contact as { firstName: string; lastName: string }).lastName}`
          : '—',
    },
    {
      key: 'issueDate',
      header: 'Emisión',
      render: (inv) => format(new Date(inv.issueDate), 'd MMM yyyy', { locale: es }),
    },
    {
      key: 'dueDate',
      header: 'Vence',
      render: (inv) => format(new Date(inv.dueDate), 'd MMM yyyy', { locale: es }),
    },
    {
      key: 'total',
      header: 'Total',
      render: (inv) => formatCOP(inv.total),
    },
    {
      key: 'paidAmount',
      header: 'Pagado',
      render: (inv) => <span className="text-emerald-400">{formatCOP(inv.paidAmount)}</span>,
    },
    {
      key: 'balance',
      header: 'Saldo',
      render: (inv) => {
        const bal = inv.total - inv.paidAmount;
        return bal > 0 ? (
          <span className="text-red-400">{formatCOP(bal)}</span>
        ) : (
          <span className="text-slate-500">—</span>
        );
      },
    },
    {
      key: 'status',
      header: 'Estado',
      render: (inv) => <InvoiceStatusBadge status={inv.status} />,
    },
  ];

  return (
    <ModuleGate moduleSlug="invoices">
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-bold text-white">Facturación</h1>
        </div>

        {stats && (
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
            <StatCard title="Total Facturado" value={formatCOP(stats.totalBilled)} />
            <StatCard title="Total Cobrado" value={formatCOP(stats.totalCollected)} />
            <StatCard title="Por Cobrar" value={formatCOP(stats.pending)} />
            <StatCard title="Facturas Vencidas" value={stats.overdueCount} />
          </div>
        )}

        <div className="flex flex-wrap gap-3">
          <SearchInput
            value={search}
            onChange={(v) => {
              setSearch(v);
              setPage(1);
            }}
            placeholder="Buscar factura..."
            className="max-w-xs"
          />
          <select
            value={status}
            onChange={(e) => {
              setStatus(e.target.value);
              setPage(1);
            }}
            className="rounded-xl border border-white/10 bg-slate-800 px-3 py-2 text-sm text-slate-200"
          >
            <option value="">Todos los estados</option>
            {INVOICE_STATUSES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </div>

        <DataTable
          columns={COLUMNS}
          data={invoices}
          isLoading={isLoading}
          keyField="id"
          onRowClick={(inv) => router.push(`/invoices/${inv.id}`)}
          emptyMessage="No hay facturas"
          footer={<Pagination page={page} totalPages={totalPages} onPageChange={setPage} />}
        />
      </div>
    </ModuleGate>
  );
}
