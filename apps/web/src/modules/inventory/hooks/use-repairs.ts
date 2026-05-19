import { useApiQuery, usePost, usePatch } from '@/hooks/use-api';
import { apiPost } from '@/lib/api-client';
import { useQueryClient } from '@tanstack/react-query';
import { useMutation } from '@tanstack/react-query';

export type RepairStatus = 'OPEN' | 'IN_PROGRESS' | 'COMPLETED' | 'CANCELLED';

export interface Repair {
  id: string;
  tenantId: string;
  stockItemId: string;
  reportedById: string;
  failureDescription: string;
  estimatedCost: number | null;
  actualCost: number | null;
  startDate: string;
  endDate: string | null;
  technicianName: string | null;
  status: RepairStatus;
  resolution: string | null;
  returnStatus: string;
  stockItem: {
    id: string;
    serialNumber: string | null;
    barcode: string | null;
    status: string;
    product: { id: string; name: string; sku: string; category?: { name: string } | null };
    location?: { name: string } | null;
  };
  reporter: { id: string; firstName: string; lastName: string };
  createdAt: string;
  updatedAt: string;
}

export interface RepairStats {
  open: number;
  inProgress: number;
  completed: number;
  cancelled: number;
  total: number;
}

interface RepairFilters {
  status?: string;
  stockItemId?: string;
  page?: number;
}

function buildQuery(filters: RepairFilters) {
  const p = new URLSearchParams();
  if (filters.status) p.set('status', filters.status);
  if (filters.stockItemId) p.set('stockItemId', filters.stockItemId);
  if (filters.page && filters.page > 1) p.set('page', String(filters.page));
  const qs = p.toString();
  return `/repairs${qs ? `?${qs}` : ''}`;
}

export function useRepairs(filters: RepairFilters = {}) {
  return useApiQuery<{ data: Repair[]; meta: { total: number; totalPages: number; page: number } }>(
    ['repairs', filters],
    buildQuery(filters),
  );
}

export function useRepair(id: string) {
  return useApiQuery<Repair>(['repairs', id], `/repairs/${id}`, { enabled: !!id });
}

export function useRepairStats() {
  return useApiQuery<RepairStats>(['repairs', 'stats'], '/repairs/stats');
}

export function useCreateRepair() {
  return usePost<Repair, Partial<Repair>>(
    '/repairs',
    [['repairs'], ['repairs', 'stats'], ['stock-items']],
    { success: 'Reparación registrada' },
  );
}

export function useUpdateRepair(id: string) {
  return usePatch<Repair, Partial<Repair>>(
    () => `/repairs/${id}`,
    [['repairs'], ['repairs', id], ['repairs', 'stats']],
    { success: 'Reparación actualizada' },
  );
}

export function useCompleteRepair(id: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: { actualCost?: number; resolution?: string; returnStatus?: string }) =>
      apiPost<Repair>(`/repairs/${id}/complete`, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['repairs'] });
      queryClient.invalidateQueries({ queryKey: ['stock-items'] });
      queryClient.invalidateQueries({ queryKey: ['products'] });
    },
  });
}

export function useCancelRepair(id: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => apiPost<Repair>(`/repairs/${id}/cancel`, {}),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['repairs'] });
      queryClient.invalidateQueries({ queryKey: ['stock-items'] });
      queryClient.invalidateQueries({ queryKey: ['products'] });
    },
  });
}
