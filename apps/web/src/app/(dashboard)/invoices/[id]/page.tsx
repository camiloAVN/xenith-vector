'use client';

import { use, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, Download } from 'lucide-react';
import { useInvoice } from '@/modules/quotes/hooks/use-invoices';
import { InvoiceStatusBadge } from '@/modules/quotes/components/invoice-status-badge';
import { PaymentDialog } from '@/modules/quotes/components/payment-dialog';
import { ModuleGate } from '@/components/module-gate';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';

const BASE_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3001';

function formatCOP(n: number) {
  return `$${Math.round(n).toLocaleString('es-CO')}`;
}

const METHOD_LABELS: Record<string, string> = {
  CASH: 'Efectivo',
  BANK_TRANSFER: 'Transferencia',
  CREDIT_CARD: 'T. Crédito',
  DEBIT_CARD: 'T. Débito',
  NEQUI: 'Nequi',
  DAVIPLATA: 'Daviplata',
  OTHER: 'Otro',
};

export default function InvoiceDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { data: invoice, isLoading } = useInvoice(id);
  const [payOpen, setPayOpen] = useState(false);

  async function handleDownload() {
    if (!invoice) return;
    const token = typeof window !== 'undefined' ? localStorage.getItem('access-token') : null;
    const res = await fetch(`${BASE_URL}/api/invoices/${id}/pdf`, {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    });
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${invoice.number}.pdf`;
    a.click();
    URL.revokeObjectURL(url);
  }

  if (isLoading) {
    return (
      <div className="space-y-4">
        {[1, 2, 3].map((i) => (
          <div key={i} className="h-24 animate-pulse rounded-xl bg-white/5" />
        ))}
      </div>
    );
  }
  if (!invoice) {
    return <div className="p-8 text-center text-slate-400">Factura no encontrada</div>;
  }

  const balance = invoice.total - invoice.paidAmount;
  const paidPct = invoice.total > 0 ? (invoice.paidAmount / invoice.total) * 100 : 0;

  return (
    <ModuleGate moduleSlug="invoices">
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-wrap items-center gap-4">
          <Link href="/invoices" className="rounded-lg p-2 text-slate-400 hover:bg-white/5 hover:text-white">
            <ArrowLeft size={18} />
          </Link>
          <div className="flex-1">
            <div className="flex items-center gap-3">
              <span className="font-mono text-xl font-bold text-indigo-300">{invoice.number}</span>
              <InvoiceStatusBadge status={invoice.status} />
            </div>
            <p className="mt-0.5 text-sm text-slate-400">
              {invoice.contact
                ? `${(invoice.contact as { firstName: string; lastName: string }).firstName} ${(invoice.contact as { firstName: string; lastName: string }).lastName}`
                : '—'}
            </p>
          </div>
          <div className="flex gap-2">
            {invoice.status !== 'PAID' && invoice.status !== 'CANCELLED' && (
              <button
                onClick={() => setPayOpen(true)}
                className="rounded-xl bg-emerald-600 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-700"
              >
                Registrar Pago
              </button>
            )}
            <button
              onClick={handleDownload}
              className="flex items-center gap-2 rounded-xl border border-white/10 px-4 py-2 text-sm text-slate-400 hover:bg-white/5"
            >
              <Download size={14} /> PDF
            </button>
          </div>
        </div>

        {/* Info cards */}
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
          <div className="rounded-xl border border-white/10 bg-white/5 p-4">
            <p className="text-xs text-slate-400">Emisión</p>
            <p className="font-medium text-white">
              {format(new Date(invoice.issueDate), 'd MMM yyyy', { locale: es })}
            </p>
          </div>
          <div className="rounded-xl border border-white/10 bg-white/5 p-4">
            <p className="text-xs text-slate-400">Vencimiento</p>
            <p className="font-medium text-white">
              {format(new Date(invoice.dueDate), 'd MMM yyyy', { locale: es })}
            </p>
          </div>
          <div className="rounded-xl border border-white/10 bg-white/5 p-4">
            <p className="text-xs text-slate-400">Total</p>
            <p className="font-medium text-white">{formatCOP(invoice.total)}</p>
          </div>
          <div className="rounded-xl border border-white/10 bg-white/5 p-4">
            <p className="text-xs text-slate-400">Saldo</p>
            <p className={`font-medium ${balance > 0 ? 'text-red-400' : 'text-emerald-400'}`}>
              {formatCOP(balance)}
            </p>
          </div>
        </div>

        {/* Progress bar */}
        <div>
          <div className="mb-1 flex justify-between text-xs text-slate-400">
            <span>Progreso de pago</span>
            <span>
              {paidPct.toFixed(1)}% — {formatCOP(invoice.paidAmount)} de{' '}
              {formatCOP(invoice.total)}
            </span>
          </div>
          <div className="h-2 overflow-hidden rounded-full bg-white/10">
            <div
              className="h-full rounded-full bg-emerald-500 transition-all"
              style={{ width: `${Math.min(paidPct, 100)}%` }}
            />
          </div>
        </div>

        {/* Items */}
        <div className="rounded-xl border border-white/10 bg-white/5 p-6">
          <h2 className="mb-4 text-sm font-semibold text-slate-300">Ítems</h2>
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-white/10 text-left text-xs text-slate-500">
                <th className="pb-2 pr-4 font-medium">Descripción</th>
                <th className="pb-2 pr-4 font-medium text-right">Cant.</th>
                <th className="pb-2 pr-4 font-medium text-right">Precio</th>
                <th className="pb-2 font-medium text-right">Total</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {(invoice.items ?? []).map((item) => (
                <tr key={item.id}>
                  <td className="py-2 pr-4 text-slate-200">{item.description}</td>
                  <td className="py-2 pr-4 text-right text-slate-400">{item.quantity}</td>
                  <td className="py-2 pr-4 text-right text-slate-400">
                    {formatCOP(Number(item.unitPrice))}
                  </td>
                  <td className="py-2 text-right font-medium text-white">
                    {formatCOP(Number(item.total))}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <div className="mt-4 flex justify-end">
            <div className="w-64 space-y-1 border-t border-white/10 pt-3">
              <div className="flex justify-between text-sm">
                <span className="text-slate-400">Subtotal</span>
                <span>{formatCOP(invoice.subtotal)}</span>
              </div>
              {invoice.discountAmount > 0 && (
                <div className="flex justify-between text-sm">
                  <span className="text-slate-400">Descuento</span>
                  <span>-{formatCOP(invoice.discountAmount)}</span>
                </div>
              )}
              <div className="flex justify-between text-sm">
                <span className="text-slate-400">IVA ({invoice.taxPercent}%)</span>
                <span>{formatCOP(invoice.taxAmount)}</span>
              </div>
              <div className="flex justify-between font-bold text-base border-t border-white/10 pt-2">
                <span>Total</span>
                <span>{formatCOP(invoice.total)}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Payments */}
        <div className="rounded-xl border border-white/10 bg-white/5 p-6">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-300">Pagos Registrados</h2>
            {invoice.status !== 'PAID' && invoice.status !== 'CANCELLED' && (
              <button
                onClick={() => setPayOpen(true)}
                className="rounded-xl bg-emerald-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-emerald-700"
              >
                + Registrar Pago
              </button>
            )}
          </div>
          {(invoice.payments ?? []).length === 0 ? (
            <p className="text-sm text-slate-500">No hay pagos registrados</p>
          ) : (
            <div className="space-y-2">
              {(invoice.payments ?? []).map((p) => (
                <div
                  key={p.id}
                  className="flex items-center justify-between rounded-xl border border-white/10 bg-white/3 px-4 py-3"
                >
                  <div>
                    <p className="text-sm font-medium text-white">
                      {METHOD_LABELS[p.method] ?? p.method}
                    </p>
                    <p className="text-xs text-slate-400">
                      {format(new Date(p.paidAt), 'd MMM yyyy', { locale: es })}
                      {p.reference ? ` · Ref: ${p.reference}` : ''}
                    </p>
                  </div>
                  <span className="font-bold text-emerald-400">{formatCOP(Number(p.amount))}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <PaymentDialog
        open={payOpen}
        onClose={() => setPayOpen(false)}
        invoiceId={id}
        pendingAmount={balance}
      />
    </ModuleGate>
  );
}
