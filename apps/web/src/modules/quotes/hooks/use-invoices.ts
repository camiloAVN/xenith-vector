import { useApiQuery, useApiMutation } from '@/hooks/use-api';
import { apiPost } from '@/lib/api-client';
import type { Invoice, InvoiceStats, PaginatedResponse } from '@xenith/shared-types';

interface InvoicesFilter {
  status?: string;
  contactId?: string;
  search?: string;
  overdue?: boolean;
  page?: number;
}

function buildQuery(f: InvoicesFilter) {
  const p = new URLSearchParams();
  if (f.status) p.set('status', f.status);
  if (f.contactId) p.set('contactId', f.contactId);
  if (f.search) p.set('search', f.search);
  if (f.overdue) p.set('overdue', 'true');
  if (f.page && f.page > 1) p.set('page', String(f.page));
  const qs = p.toString();
  return `/invoices${qs ? `?${qs}` : ''}`;
}

export function useInvoices(filters: InvoicesFilter = {}) {
  return useApiQuery<PaginatedResponse<Invoice>>(['invoices', filters], buildQuery(filters));
}

export function useInvoice(id: string) {
  return useApiQuery<Invoice>(['invoices', id], `/invoices/${id}`, { enabled: !!id });
}

export function useInvoiceStats() {
  return useApiQuery<InvoiceStats>(['invoices', 'stats'], '/invoices/stats');
}

export function useCreateInvoiceFromQuote() {
  return useApiMutation<Invoice, string>(
    (quoteId) => apiPost<Invoice>(`/invoices/from-quote/${quoteId}`),
    [['invoices'], ['quotes']],
    { success: 'Factura generada' },
  );
}

export function useRecordPayment(invoiceId: string) {
  return useApiMutation<Invoice, object>(
    (data) => apiPost<Invoice>(`/invoices/${invoiceId}/payment`, data),
    [['invoices', invoiceId], ['invoices']],
    { success: 'Pago registrado' },
  );
}

export function useCancelInvoice() {
  return useApiMutation<Invoice, string>(
    (id) => apiPost<Invoice>(`/invoices/${id}/cancel`),
    [['invoices']],
    { success: 'Factura cancelada' },
  );
}
