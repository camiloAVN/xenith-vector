import { useApiMutation } from '@/hooks/use-api';
import { apiPost, apiPatch, apiDelete } from '@/lib/api-client';
import type { Quote } from '@xenith/shared-types';

export function useAddQuoteItem(quoteId: string) {
  return useApiMutation<Quote, object>(
    (data) => apiPost<Quote>(`/quotes/${quoteId}/items`, data),
    [['quotes', quoteId]],
    { success: 'Ítem agregado' },
  );
}

export function useUpdateQuoteItem(quoteId: string) {
  return useApiMutation<Quote, { itemId: string } & Record<string, unknown>>(
    ({ itemId, ...data }) => apiPatch<Quote>(`/quotes/${quoteId}/items/${itemId}`, data),
    [['quotes', quoteId]],
    { success: 'Ítem actualizado' },
  );
}

export function useRemoveQuoteItem(quoteId: string) {
  return useApiMutation<void, string>(
    (itemId) => apiDelete(`/quotes/${quoteId}/items/${itemId}`),
    [['quotes', quoteId]],
    { success: 'Ítem eliminado' },
  );
}
