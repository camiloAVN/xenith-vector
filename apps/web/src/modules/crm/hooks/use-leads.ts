import { useApiQuery, usePost, usePatch, useApiMutation } from '@/hooks/use-api';
import { apiPatch } from '@/lib/api-client';
import type { Lead, LeadStats, PaginatedResponse } from '@xenith/shared-types';

interface LeadsFilter {
  search?: string;
  stage?: string;
  assignedToId?: string;
  page?: number;
}

function buildQuery(filters: LeadsFilter) {
  const p = new URLSearchParams();
  if (filters.search) p.set('search', filters.search);
  if (filters.stage) p.set('stage', filters.stage);
  if (filters.assignedToId) p.set('assignedToId', filters.assignedToId);
  if (filters.page && filters.page > 1) p.set('page', String(filters.page));
  const qs = p.toString();
  return `/leads${qs ? `?${qs}` : ''}`;
}

export function useLeads(filters: LeadsFilter = {}) {
  return useApiQuery<PaginatedResponse<Lead>>(['leads', filters], buildQuery(filters));
}

export function useLeadsKanban() {
  return useApiQuery<Record<string, Lead[]>>(['leads', 'kanban'], '/leads/kanban');
}

export function useLeadStats() {
  return useApiQuery<LeadStats>(['leads', 'stats'], '/leads/stats');
}

export function useLead(id: string) {
  return useApiQuery<Lead>(['leads', id], `/leads/${id}`, { enabled: !!id });
}

export function useCreateLead(filters: LeadsFilter = {}) {
  return usePost<Lead, Partial<Lead>>('/leads', [['leads', filters], ['leads', 'kanban'], ['leads', 'stats']], {
    success: 'Lead creado',
  });
}

export function useUpdateLead(filters: LeadsFilter = {}) {
  return usePatch<Lead, Partial<Lead>>(
    (vars) => `/leads/${vars.id}`,
    [['leads', filters], ['leads', 'kanban']],
    { success: 'Lead actualizado' },
  );
}

export function useUpdateLeadStage(id: string) {
  return useApiMutation<Lead, { stage: string; lostReason?: string }>(
    (vars) => apiPatch(`/leads/${id}/stage`, vars),
    [['leads', 'kanban'], ['leads', id], ['leads', 'stats']],
    { success: 'Etapa actualizada' },
  );
}
