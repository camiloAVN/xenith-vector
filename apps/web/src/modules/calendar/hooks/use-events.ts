'use client';

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiGet, apiPost, apiPatch } from '@/lib/api-client';
import { useToast } from '@/providers/toast-provider';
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
  const { toast } = useToast();
  return useMutation({
    mutationFn: (data: any) => apiPost('/events', data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['events'] });
      qc.invalidateQueries({ queryKey: ['events-calendar'] });
      qc.invalidateQueries({ queryKey: ['events-upcoming'] });
      toast.success('Evento creado');
    },
    onError: (err: Error) => toast.error('Error al crear evento', { description: err.message }),
  });
}

export function useUpdateEvent(id: string) {
  const qc = useQueryClient();
  const { toast } = useToast();
  return useMutation({
    mutationFn: (data: any) => apiPatch(`/events/${id}`, data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['event', id] });
      qc.invalidateQueries({ queryKey: ['events-calendar'] });
      toast.success('Evento actualizado');
    },
    onError: (err: Error) => toast.error('Error al actualizar evento', { description: err.message }),
  });
}

export function useUpdateEventStatus(id: string) {
  const qc = useQueryClient();
  const { toast } = useToast();
  return useMutation({
    mutationFn: (status: string) => apiPatch(`/events/${id}/status`, { status }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['event', id] });
      toast.success('Estado actualizado');
    },
    onError: (err: Error) => toast.error('Error al actualizar estado', { description: err.message }),
  });
}

export function useCancelEvent() {
  const qc = useQueryClient();
  const { toast } = useToast();
  return useMutation({
    mutationFn: (id: string) => apiPost(`/events/${id}/cancel`, {}),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['events'] });
      qc.invalidateQueries({ queryKey: ['events-calendar'] });
      toast.success('Evento cancelado');
    },
    onError: (err: Error) => toast.error('Error al cancelar evento', { description: err.message }),
  });
}
