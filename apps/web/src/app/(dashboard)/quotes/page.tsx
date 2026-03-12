'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Plus, Download, Copy, Send } from 'lucide-react';
import { useQuotes, useQuoteStats, useDuplicateQuote, useSendQuote } from '@/modules/quotes/hooks/use-quotes';
import { QuoteStatusBadge } from '@/modules/quotes/components/quote-status-badge';
import { DataTable, Pagination, type Column } from '@/components/ui/data-table';
import { StatCard } from '@/components/ui/stat-card';
import { SearchInput } from '@/components/ui/search-input';
import { ModuleGate } from '@/components/module-gate';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import type { Quote } from '@xenith/shared-types';

const BASE_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3001';

function formatCOP(n: number) {
  return `$${Math.round(n).toLocaleString('es-CO')}`;
}

const QUOTE_STATUSES = ['DRAFT', 'SENT', 'VIEWED', 'ACCEPTED', 'REJECTED', 'EXPIRED'];

export default function QuotesPage() {
  const router = useRouter();
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
  const filters = { search, status: status || undefined, page };
  const { data, isLoading } = useQuotes(filters);
  const { data: stats } = useQuoteStats();
  const duplicate = useDuplicateQuote();
  const sendQuote = useSendQuote();
  const quotes = data?.data ?? [];
  const totalPages = data?.meta ? Math.ceil(data.meta.total / data.meta.pageSize) : 1;

  async function handleDownloadPdf(id: string, number: string) {
    const token = typeof window !== 'undefined' ? localStorage.getItem('access-token') : null;
    const res = await fetch(`${BASE_URL}/api/quotes/${id}/pdf`, {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    });
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${number}.pdf`;
    a.click();
    URL.revokeObjectURL(url);
  }

  const COLUMNS: Column<Quote>[] = [
    {
      key: 'number',
      header: 'Número',
      render: (q) => <span className="font-mono font-medium text-indigo-300">{q.number}</span>,
    },
    {
      key: 'title',
      header: 'Título',
      render: (q) => <span className="text-white">{q.title}</span>,
    },
    {
      key: 'contact',
      header: 'Cliente',
      render: (q) =>
        q.contact
          ? `${(q.contact as { firstName: string; lastName: string }).firstName} ${(q.contact as { firstName: string; lastName: string }).lastName}`
          : '—',
    },
    {
      key: 'eventDate',
      header: 'Evento',
      render: (q) =>
        q.eventDate ? format(new Date(q.eventDate), 'd MMM yyyy', { locale: es }) : '—',
    },
    {
      key: 'status',
      header: 'Estado',
      render: (q) => <QuoteStatusBadge status={q.status} />,
    },
    {
      key: 'total',
      header: 'Total',
      render: (q) => <span className="font-medium">{formatCOP(q.total)}</span>,
    },
    {
      key: 'createdAt',
      header: 'Fecha',
      render: (q) => format(new Date(q.createdAt), 'd MMM', { locale: es }),
    },
    {
      key: 'actions',
      header: '',
      render: (q) => (
        <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
          {q.status === 'DRAFT' && (
            <button
              onClick={() => sendQuote.mutate(q.id)}
              title="Enviar"
              className="rounded-lg p-1.5 text-slate-500 hover:bg-white/5 hover:text-blue-400"
            >
              <Send size={13} />
            </button>
          )}
          <button
            onClick={() => duplicate.mutate(q.id)}
            title="Duplicar"
            className="rounded-lg p-1.5 text-slate-500 hover:bg-white/5 hover:text-slate-200"
          >
            <Copy size={13} />
          </button>
          <button
            onClick={() => handleDownloadPdf(q.id, q.number)}
            title="PDF"
            className="rounded-lg p-1.5 text-slate-500 hover:bg-white/5 hover:text-slate-200"
          >
            <Download size={13} />
          </button>
        </div>
      ),
    },
  ];

  return (
    <ModuleGate moduleSlug="quotes">
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="text-2xl font-bold text-white">Cotizaciones</h1>
          <Link
            href="/quotes/new"
            className="flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700"
          >
            <Plus size={15} />
            Nueva Cotización
          </Link>
        </div>

        {stats && (
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
            <StatCard title="Total Cotizaciones" value={stats.totalQuotes} />
            <StatCard title="Aceptadas" value={stats.acceptedCount} />
            <StatCard title="Valor Aceptado" value={formatCOP(stats.totalAcceptedValue)} />
            <StatCard title="Conversión" value={`${stats.conversionRate.toFixed(1)}%`} />
          </div>
        )}

        <div className="flex flex-wrap gap-3">
          <SearchInput
            value={search}
            onChange={(v) => {
              setSearch(v);
              setPage(1);
            }}
            placeholder="Buscar por número o título..."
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
            {QUOTE_STATUSES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </div>

        <DataTable
          columns={COLUMNS}
          data={quotes}
          isLoading={isLoading}
          keyField="id"
          onRowClick={(q) => router.push(`/quotes/${q.id}`)}
          emptyMessage="No hay cotizaciones"
          footer={<Pagination page={page} totalPages={totalPages} onPageChange={setPage} />}
        />
      </div>
    </ModuleGate>
  );
}
