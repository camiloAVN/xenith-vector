import { useApiQuery, useApiMutation } from '@/hooks/use-api';
import { apiPost, apiPatch, apiDelete } from '@/lib/api-client';
import type { Checklist, PaginatedResponse } from '@xenith/shared-types';

export function useChecklists(filters: { projectId?: string; page?: number } = {}) {
  const p = new URLSearchParams();
  if (filters.projectId) p.set('projectId', filters.projectId);
  if (filters.page && filters.page > 1) p.set('page', String(filters.page));
  const qs = p.toString();
  return useApiQuery<PaginatedResponse<Checklist>>(
    ['checklists', filters],
    `/checklists${qs ? `?${qs}` : ''}`,
  );
}

export function useChecklist(id: string) {
  return useApiQuery<Checklist>(['checklists', id], `/checklists/${id}`, { enabled: !!id });
}

export function useChecklistByQuote(quoteId: string) {
  return useApiQuery<Checklist | null>(
    ['checklists', 'by-quote', quoteId],
    `/checklists/by-quote/${quoteId}`,
    { enabled: !!quoteId },
  );
}

export function useCreateChecklistFromQuote(quoteId: string) {
  return useApiMutation<Checklist, { notes?: string }>(
    (data) => apiPost(`/checklists/from-quote/${quoteId}`, data),
    [['checklists'], ['checklists', 'by-quote', quoteId]],
    { success: 'Checklist guardado correctamente' },
  );
}

export function useToggleChecklistItem(checklistId: string) {
  return useApiMutation<object, { itemId: string; isChecked: boolean }>(
    ({ itemId, isChecked }) => apiPatch(`/checklists/${checklistId}/items/${itemId}/toggle`, { isChecked }),
    [['checklists', checklistId]],
  );
}

export function useDeleteChecklist() {
  return useApiMutation<void, string>(
    (id) => apiDelete(`/checklists/${id}`),
    [['checklists']],
    { success: 'Checklist eliminado' },
  );
}
