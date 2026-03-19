import { useApiQuery, useApiMutation, usePost } from '@/hooks/use-api';
import { apiPatch, apiDelete, apiPost } from '@/lib/api-client';
import type { Service, ServiceStats, PaginatedResponse } from '@xenith/shared-types';

interface ServicesFilter {
  search?: string;
  category?: string;
  isActive?: string;
  page?: number;
}

function buildQuery(f: ServicesFilter) {
  const p = new URLSearchParams();
  if (f.search) p.set('search', f.search);
  if (f.category) p.set('category', f.category);
  if (f.isActive !== undefined && f.isActive !== '') p.set('isActive', f.isActive);
  if (f.page && f.page > 1) p.set('page', String(f.page));
  const qs = p.toString();
  return `/services${qs ? `?${qs}` : ''}`;
}

export function useServices(filters: ServicesFilter = {}) {
  return useApiQuery<PaginatedResponse<Service>>(['services', filters], buildQuery(filters));
}

export function useService(id: string) {
  return useApiQuery<Service>(['services', id], `/services/${id}`, { enabled: !!id });
}

export function useServiceStats() {
  return useApiQuery<ServiceStats>(['services', 'stats'], '/services/stats');
}

export function useCreateService() {
  return usePost<Service, object>('/services', [['services'], ['services', 'stats']], {
    success: 'Servicio creado',
  });
}

export function useUpdateService(id: string) {
  return useApiMutation<Service, object>(
    (data) => apiPatch<Service>(`/services/${id}`, data),
    [['services', id], ['services'], ['services', 'stats']],
    { success: 'Servicio actualizado' },
  );
}

export function useToggleService() {
  return useApiMutation<Service, string>(
    (id) => apiPost<Service>(`/services/${id}/toggle`),
    [['services'], ['services', 'stats']],
    { success: 'Estado actualizado' },
  );
}

export function useDeleteService() {
  return useApiMutation<void, string>(
    (id) => apiDelete(`/services/${id}`),
    [['services'], ['services', 'stats']],
    { success: 'Servicio eliminado' },
  );
}
