import { useApiQuery, usePost, useApiMutation, usePatch } from '@/hooks/use-api';
import { apiPost } from '@/lib/api-client';
import type { StockItem, PaginatedResponse } from '@xenith/shared-types';

interface StockFilter {
  productId?: string;
  status?: string;
  locationId?: string;
  search?: string;
  page?: number;
  pageSize?: number;
}

function buildQuery(filters: StockFilter) {
  const p = new URLSearchParams();
  if (filters.productId) p.set('productId', filters.productId);
  if (filters.status) p.set('status', filters.status);
  if (filters.locationId) p.set('locationId', filters.locationId);
  if (filters.search) p.set('search', filters.search);
  if (filters.page && filters.page > 1) p.set('page', String(filters.page));
  if (filters.pageSize) p.set('pageSize', String(filters.pageSize));
  const qs = p.toString();
  return `/stock-items${qs ? `?${qs}` : ''}`;
}

export function useStockItems(filters: StockFilter = {}) {
  return useApiQuery<PaginatedResponse<StockItem>>(['stock-items', filters], buildQuery(filters));
}

export function useStockItem(id: string) {
  return useApiQuery<StockItem>(['stock-items', id], `/stock-items/${id}`, { enabled: !!id });
}

export function useSearchBySerial(serial: string) {
  return useApiQuery<StockItem>(
    ['stock-items', 'serial', serial],
    `/stock-items/search/serial/${encodeURIComponent(serial)}`,
    { enabled: serial.length >= 2, retry: false },
  );
}

export function useCreateStockItem(filters: StockFilter = {}) {
  return usePost<StockItem, Partial<StockItem>>('/stock-items', [['stock-items', filters], ['products', 'stats']], {
    success: 'Ítem de stock creado',
  });
}

export function useBulkCreateStockItems(filters: StockFilter = {}) {
  return useApiMutation<StockItem[], { productId: string; quantity: number; locationId?: string }>(
    (data) => apiPost('/stock-items/bulk', data),
    [['stock-items', filters], ['products', 'stats']],
    { success: 'Ítems creados en lote' },
  );
}

export function useCheckOut(filters: StockFilter = {}) {
  return useApiMutation<StockItem[], { itemIds: string[]; eventReference?: string; notes?: string }>(
    (data) => apiPost('/stock-items/check-out', data),
    [['stock-items', filters], ['products', 'stats'], ['movements']],
    { success: 'Check-out registrado' },
  );
}

export function useCheckIn(filters: StockFilter = {}) {
  return useApiMutation<StockItem[], { itemIds: string[]; notes?: string; toLocationId?: string }>(
    (data) => apiPost('/stock-items/check-in', data),
    [['stock-items', filters], ['products', 'stats'], ['movements']],
    { success: 'Check-in registrado' },
  );
}

export function useUpdateStockItem() {
  return usePatch<StockItem, Partial<StockItem>>(
    (vars) => `/stock-items/${vars.id}`,
    [['stock-items'], ['products']],
    { success: 'Ítem actualizado' },
  );
}

export function useSearchItemByQuery(query: string, status?: string) {
  return useApiQuery<PaginatedResponse<StockItem>>(
    ['stock-items', 'quick-search', query, status],
    `/stock-items?search=${encodeURIComponent(query)}${status ? `&status=${status}` : ''}&pageSize=10`,
    { enabled: query.length >= 1 },
  );
}
