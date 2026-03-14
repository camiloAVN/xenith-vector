'use client';

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiGet, apiPost } from '@/lib/api-client';

export function useEventEquipment(eventId: string) {
  return useQuery({
    queryKey: ['event-equipment', eventId],
    queryFn: () => apiGet(`/events/${eventId}/equipment`),
    enabled: !!eventId,
  });
}

export function useAssignEquipment(eventId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (stockItemIds: string[]) => apiPost(`/events/${eventId}/equipment`, { stockItemIds }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['event-equipment', eventId] }),
  });
}

export function useCheckOutEquipment(eventId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () => apiPost(`/events/${eventId}/equipment/check-out`, {}),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['event-equipment', eventId] }),
  });
}

export function useReturnEquipment(eventId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () => apiPost(`/events/${eventId}/equipment/return`, {}),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['event-equipment', eventId] }),
  });
}
