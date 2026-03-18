import { useApiQuery, usePost, usePatch } from '@/hooks/use-api';
import type { Company, PaginatedResponse } from '@xenith/shared-types';

interface CompaniesFilter {
  search?: string;
  page?: number;
}

function buildQuery(filters: CompaniesFilter) {
  const p = new URLSearchParams();
  if (filters.search) p.set('search', filters.search);
  if (filters.page && filters.page > 1) p.set('page', String(filters.page));
  const qs = p.toString();
  return `/companies${qs ? `?${qs}` : ''}`;
}

export function useCompanies(filters: CompaniesFilter = {}) {
  return useApiQuery<PaginatedResponse<Company>>(['companies', filters], buildQuery(filters));
}

export function useCompany(id: string) {
  return useApiQuery<Company>(['companies', id], `/companies/${id}`, { enabled: !!id });
}

export function useCreateCompany(filters: CompaniesFilter = {}) {
  return usePost<Company, Partial<Company>>('/companies', [['companies', filters]], {
    success: 'Empresa creada',
  });
}

export function useUpdateCompany(filters: CompaniesFilter = {}) {
  return usePatch<Company, Partial<Company>>(
    (vars) => `/companies/${vars.id}`,
    [['companies', filters]],
    { success: 'Empresa actualizada' },
  );
}
