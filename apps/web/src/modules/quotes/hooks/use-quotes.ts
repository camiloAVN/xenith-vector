import { useApiQuery, useApiMutation, usePost } from '@/hooks/use-api';
import { apiPost, apiGet, apiPatch } from '@/lib/api-client';
import type { Quote, QuoteStats, PaginatedResponse } from '@xenith/shared-types';

interface QuotesFilter {
  status?: string;
  contactId?: string;
  search?: string;
  page?: number;
}

function buildQuery(f: QuotesFilter) {
  const p = new URLSearchParams();
  if (f.status) p.set('status', f.status);
  if (f.contactId) p.set('contactId', f.contactId);
  if (f.search) p.set('search', f.search);
  if (f.page && f.page > 1) p.set('page', String(f.page));
  const qs = p.toString();
  return `/quotes${qs ? `?${qs}` : ''}`;
}

export function useQuotes(filters: QuotesFilter = {}) {
  return useApiQuery<PaginatedResponse<Quote>>(['quotes', filters], buildQuery(filters));
}

export function useQuote(id: string) {
  return useApiQuery<Quote>(['quotes', id], `/quotes/${id}`, { enabled: !!id });
}

export function useQuoteStats() {
  return useApiQuery<QuoteStats>(['quotes', 'stats'], '/quotes/stats');
}

export function useCreateQuote() {
  return usePost<Quote, object>('/quotes', [['quotes']]);
}

export function useUpdateQuote(id: string) {
  return useApiMutation<Quote, object>(
    (data) => apiPost(`/quotes/${id}`, data).then(() => apiGet<Quote>(`/quotes/${id}`)),
    [['quotes', id], ['quotes']],
  );
}

export function usePatchQuote(id: string) {
  return useApiMutation<Quote, object>(
    (data) => apiPatch<Quote>(`/quotes/${id}`, data),
    [['quotes', id], ['quotes']],
  );
}

export function useSendQuote() {
  return useApiMutation<Quote, string>(
    (id) => apiPost<Quote>(`/quotes/${id}/send`),
    [['quotes']],
  );
}

export function useAcceptQuote() {
  return useApiMutation<Quote, string>(
    (id) => apiPost<Quote>(`/quotes/${id}/accept`),
    [['quotes']],
  );
}

export function useRejectQuote() {
  return useApiMutation<Quote, { id: string; reason?: string }>(
    ({ id, reason }) => apiPost<Quote>(`/quotes/${id}/reject`, { reason }),
    [['quotes']],
  );
}

export function useDuplicateQuote() {
  return useApiMutation<Quote, string>(
    (id) => apiPost<Quote>(`/quotes/${id}/duplicate`),
    [['quotes']],
  );
}

export function useCheckAvailability(productId: string, quantity: number, enabled = true) {
  return useApiQuery<{ available: number; requested: number; isAvailable: boolean }>(
    ['availability', productId, quantity],
    `/quotes/check-availability?productId=${productId}&quantity=${quantity}`,
    { enabled: enabled && !!productId && quantity > 0 },
  );
}
