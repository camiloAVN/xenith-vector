'use client';

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiGet, apiPost, apiPatch, apiDelete } from '@/lib/api-client';
import type { Board } from '@xenith/shared-types';

export function useBoards(filters?: { archived?: boolean; eventId?: string }) {
  const params = new URLSearchParams();
  if (filters?.archived) params.set('archived', 'true');
  if (filters?.eventId) params.set('eventId', filters.eventId);
  return useQuery<Board[]>({
    queryKey: ['boards', filters],
    queryFn: () => apiGet(`/boards?${params.toString()}`),
  });
}

export function useBoard(id: string) {
  return useQuery<Board>({
    queryKey: ['board', id],
    queryFn: () => apiGet(`/boards/${id}`),
    enabled: !!id,
  });
}

export function useCreateBoard() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: { name: string; description?: string; eventId?: string }) => apiPost('/boards', data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['boards'] }),
  });
}

export function useUpdateBoard(id: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: Partial<{ name: string; description: string }>) => apiPatch(`/boards/${id}`, data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['board', id] }),
  });
}

export function useArchiveBoard() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => apiPost(`/boards/${id}/archive`, {}),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['boards'] }),
  });
}

export function useAddColumn(boardId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: { name: string; color?: string }) => apiPost(`/boards/${boardId}/columns`, data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['board', boardId] }),
  });
}

export function useDeleteColumn(boardId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (columnId: string) => apiDelete(`/boards/${boardId}/columns/${columnId}`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['board', boardId] }),
  });
}
