'use client';
import { useQuery } from '@tanstack/react-query';
import { apiGet } from '@/lib/api-client';

type DateRange = { from: string; to: string };

export function useFullDashboard(range: DateRange) {
  return useQuery<any>({
    queryKey: ['reports-dashboard', range.from, range.to],
    queryFn: () => apiGet<any>(`/reports/dashboard?dateFrom=${range.from}&dateTo=${range.to}`),
  });
}

export function useCrmReport(range: DateRange) {
  return useQuery<any>({
    queryKey: ['reports-crm', range.from, range.to],
    queryFn: () => apiGet<any>(`/reports/crm?dateFrom=${range.from}&dateTo=${range.to}`),
  });
}

export function useInventoryReport(range: DateRange) {
  return useQuery<any>({
    queryKey: ['reports-inventory', range.from, range.to],
    queryFn: () => apiGet<any>(`/reports/inventory?dateFrom=${range.from}&dateTo=${range.to}`),
  });
}

export function useQuotesReport(range: DateRange) {
  return useQuery<any>({
    queryKey: ['reports-quotes', range.from, range.to],
    queryFn: () => apiGet<any>(`/reports/quotes?dateFrom=${range.from}&dateTo=${range.to}`),
  });
}

export function useCalendarReport(range: DateRange) {
  return useQuery<any>({
    queryKey: ['reports-calendar', range.from, range.to],
    queryFn: () => apiGet<any>(`/reports/calendar?dateFrom=${range.from}&dateTo=${range.to}`),
  });
}

export function useTasksReport(range: DateRange) {
  return useQuery<any>({
    queryKey: ['reports-tasks', range.from, range.to],
    queryFn: () => apiGet<any>(`/reports/tasks?dateFrom=${range.from}&dateTo=${range.to}`),
  });
}
