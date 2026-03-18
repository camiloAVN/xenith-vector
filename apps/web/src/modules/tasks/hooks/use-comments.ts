'use client';

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiGet, apiPost, apiDelete } from '@/lib/api-client';
import { useToast } from '@/providers/toast-provider';
import type { TaskComment } from '@xenith/shared-types';

export function useComments(taskId: string) {
  return useQuery<TaskComment[]>({
    queryKey: ['comments', taskId],
    queryFn: () => apiGet(`/tasks/${taskId}/comments`),
    enabled: !!taskId,
  });
}

export function useCreateComment(taskId: string) {
  const qc = useQueryClient();
  const { toast } = useToast();
  return useMutation({
    mutationFn: (content: string) => apiPost(`/tasks/${taskId}/comments`, { content }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['comments', taskId] });
      toast.success('Comentario agregado');
    },
    onError: (err: Error) => toast.error('Error al agregar comentario', { description: err.message }),
  });
}

export function useDeleteComment(taskId: string) {
  const qc = useQueryClient();
  const { toast } = useToast();
  return useMutation({
    mutationFn: (commentId: string) => apiDelete(`/tasks/${taskId}/comments/${commentId}`),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['comments', taskId] });
      toast.success('Comentario eliminado');
    },
    onError: (err: Error) => toast.error('Error al eliminar comentario', { description: err.message }),
  });
}
