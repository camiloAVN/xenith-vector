import { useApiQuery, useApiMutation, usePost } from '@/hooks/use-api';
import { apiPost, apiPatch, apiDelete } from '@/lib/api-client';
import type { Package, PackageStats, PaginatedResponse } from '@xenith/shared-types';

interface PackagesFilter {
  search?: string;
  isActive?: string;
  page?: number;
}

function buildQuery(f: PackagesFilter) {
  const p = new URLSearchParams();
  if (f.search) p.set('search', f.search);
  if (f.isActive !== undefined) p.set('isActive', f.isActive);
  if (f.page && f.page > 1) p.set('page', String(f.page));
  const qs = p.toString();
  return `/packages${qs ? `?${qs}` : ''}`;
}

export function usePackages(filters: PackagesFilter = {}) {
  return useApiQuery<PaginatedResponse<Package>>(['packages', filters], buildQuery(filters));
}

export function usePackage(id: string) {
  return useApiQuery<Package>(['packages', id], `/packages/${id}`, { enabled: !!id });
}

export function usePackageStats() {
  return useApiQuery<PackageStats>(['packages', 'stats'], '/packages/stats');
}

export function useCreatePackage() {
  return usePost<Package, object>('/packages', [['packages']], { success: 'Paquete creado' });
}

export function useUpdatePackage(id: string) {
  return useApiMutation<Package, object>(
    (data) => apiPatch<Package>(`/packages/${id}`, data),
    [['packages', id], ['packages']],
    { success: 'Paquete actualizado' },
  );
}

export function useDeletePackage() {
  return useApiMutation<void, string>(
    (id) => apiDelete(`/packages/${id}`),
    [['packages']],
    { success: 'Paquete eliminado' },
  );
}

export function useAddPackageItem(packageId: string) {
  return useApiMutation<object, object>(
    (data) => apiPost(`/packages/${packageId}/items`, data),
    [['packages', packageId]],
  );
}

export function useUpdatePackageItem(packageId: string) {
  return useApiMutation<object, { itemId: string } & object>(
    ({ itemId, ...data }) => apiPatch(`/packages/${packageId}/items/${itemId}`, data),
    [['packages', packageId]],
  );
}

export function useRemovePackageItem(packageId: string) {
  return useApiMutation<void, string>(
    (itemId) => apiDelete(`/packages/${packageId}/items/${itemId}`),
    [['packages', packageId]],
  );
}

export function useAddPackageToQuote(quoteId: string) {
  return useApiMutation<object, string>(
    (packageId) => apiPost(`/quotes/${quoteId}/packages/${packageId}`, {}),
    [['quotes', quoteId]],
    { success: 'Paquete agregado a la cotización' },
  );
}
