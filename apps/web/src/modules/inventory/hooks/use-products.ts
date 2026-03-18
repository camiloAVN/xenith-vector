import { useApiQuery, usePost, usePatch } from '@/hooks/use-api';
import type { Product, InventoryStats, PaginatedResponse } from '@xenith/shared-types';

interface ProductsFilter {
  search?: string;
  categoryId?: string;
  isActive?: string;
  lowStock?: boolean;
  page?: number;
  pageSize?: number;
}

function buildQuery(filters: ProductsFilter) {
  const p = new URLSearchParams();
  if (filters.search) p.set('search', filters.search);
  if (filters.categoryId) p.set('categoryId', filters.categoryId);
  if (filters.isActive !== undefined) p.set('isActive', filters.isActive);
  if (filters.lowStock) p.set('lowStock', 'true');
  if (filters.page && filters.page > 1) p.set('page', String(filters.page));
  if (filters.pageSize) p.set('pageSize', String(filters.pageSize));
  const qs = p.toString();
  return `/products${qs ? `?${qs}` : ''}`;
}

export function useProducts(filters: ProductsFilter = {}) {
  return useApiQuery<PaginatedResponse<Product>>(['products', filters], buildQuery(filters));
}

export function useProduct(id: string) {
  return useApiQuery<Product>(['products', id], `/products/${id}`, { enabled: !!id });
}

export function useProductStats() {
  return useApiQuery<InventoryStats>(['products', 'stats'], '/products/stats');
}

export function useCreateProduct(filters: ProductsFilter = {}) {
  return usePost<Product, Partial<Product>>('/products', [['products', filters], ['products', 'stats']], {
    success: 'Producto creado',
  });
}

export function useUpdateProduct(filters: ProductsFilter = {}) {
  return usePatch<Product, Partial<Product>>(
    (vars) => `/products/${vars.id}`,
    [['products', filters], ['products', 'stats']],
    { success: 'Producto actualizado' },
  );
}
