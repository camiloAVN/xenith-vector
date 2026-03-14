'use client';

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiGet, apiPost, apiPatch } from '@/lib/api-client';
import type { CalendarEvent } from '@xenith/shared-types';

export function useEvents(filters?: Record<string, string>) {
  const params = new URLSearchParams(filters ?? {});
  return useQuery<CalendarEvent[]>({
    queryKey: ['events', filters],
    queryFn: () => apiGet(`/events?${params.toString()}`),
  });
}

export function useCalendarEvents(start: string, end: string) {
  return useQuery<CalendarEvent[]>({
    queryKey: ['events-calendar', start, end],
    queryFn: () => apiGet(`/events/calendar?start=${start}&end=${end}`),
    enabled: !!start && !!end,
  });
}

export function useUpcomingEvents(limit = 5) {
  return useQuery<CalendarEvent[]>({
    queryKey: ['events-upcoming', limit],
    queryFn: () => apiGet(`/events/upcoming?limit=${limit}`),
  });
}

export function useEventStats() {
  return useQuery({
    queryKey: ['event-stats'],
    queryFn: () => apiGet('/events/stats'),
  });
}

export function useEvent(id: string) {
  return useQuery<CalendarEvent>({
    queryKey: ['event', id],
    queryFn: () => apiGet(`/events/${id}`),
    enabled: !!id,
  });
}

export function useCreateEvent() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: any) => apiPost('/events', data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['events'] });
      qc.invalidateQueries({ queryKey: ['events-calendar'] });
      qc.invalidateQueries({ queryKey: ['events-upcoming'] });
    },
  });
}

export function useUpdateEvent(id: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: any) => apiPatch(`/events/${id}`, data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['event', id] });
      qc.invalidateQueries({ queryKey: ['events-calendar'] });
    },
  });
}

export function useUpdateEventStatus(id: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (status: string) => apiPatch(`/events/${id}/status`, { status }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['event', id] }),
  });
}

export function useCancelEvent() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => apiPost(`/events/${id}/cancel`, {}),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['events'] });
      qc.invalidateQueries({ queryKey: ['events-calendar'] });
    },
  });
}
