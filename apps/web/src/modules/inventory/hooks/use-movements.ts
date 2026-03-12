import { useApiQuery } from '@/hooks/use-api';
import type { StockMovement, PaginatedResponse } from '@xenith/shared-types';

interface MovementsFilter {
  stockItemId?: string;
  type?: string;
  dateFrom?: string;
  dateTo?: string;
  page?: number;
}

function buildQuery(filters: MovementsFilter) {
  const p = new URLSearchParams();
  if (filters.stockItemId) p.set('stockItemId', filters.stockItemId);
  if (filters.type) p.set('type', filters.type);
  if (filters.dateFrom) p.set('dateFrom', filters.dateFrom);
  if (filters.dateTo) p.set('dateTo', filters.dateTo);
  if (filters.page && filters.page > 1) p.set('page', String(filters.page));
  const qs = p.toString();
  return `/movements${qs ? `?${qs}` : ''}`;
}

export function useMovements(filters: MovementsFilter = {}) {
  return useApiQuery<PaginatedResponse<StockMovement>>(['movements', filters], buildQuery(filters));
}

export function useItemMovements(stockItemId: string) {
  return useApiQuery<StockMovement[]>(
    ['movements', 'item', stockItemId],
    `/movements/stock-item/${stockItemId}`,
    { enabled: !!stockItemId },
  );
}
