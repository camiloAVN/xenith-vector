'use client';

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiGet, apiPost, apiPatch } from '@/lib/api-client';
import { useToast } from '@/providers/toast-provider';
import type { Task, TaskStats } from '@xenith/shared-types';

export function useTask(id: string) {
  return useQuery<Task>({
    queryKey: ['task', id],
    queryFn: () => apiGet(`/tasks/${id}`),
    enabled: !!id,
  });
}

export function useMyTasks() {
  return useQuery<Task[]>({
    queryKey: ['tasks-my'],
    queryFn: () => apiGet('/tasks/my'),
  });
}

export function useTaskStats() {
  return useQuery<TaskStats>({
    queryKey: ['task-stats'],
    queryFn: () => apiGet('/tasks/stats'),
  });
}

export function useCreateTask() {
  const qc = useQueryClient();
  const { toast } = useToast();
  return useMutation<Task, Error, any>({
    mutationFn: (data: any) => apiPost('/tasks', data) as Promise<Task>,
    onSuccess: (task) => {
      qc.invalidateQueries({ queryKey: ['board', task.boardId] });
      qc.invalidateQueries({ queryKey: ['tasks-my'] });
      toast.success('Tarea creada');
    },
    onError: (err) => toast.error('Error al crear tarea', { description: err.message }),
  });
}

export function useUpdateTask(id: string) {
  const qc = useQueryClient();
  const { toast } = useToast();
  return useMutation<Task, Error, any>({
    mutationFn: (data: any) => apiPatch(`/tasks/${id}`, data) as Promise<Task>,
    onSuccess: (task) => {
      qc.invalidateQueries({ queryKey: ['task', id] });
      qc.invalidateQueries({ queryKey: ['board', task.boardId] });
      toast.success('Tarea actualizada');
    },
    onError: (err) => toast.error('Error al actualizar tarea', { description: err.message }),
  });
}

export function useMoveTask() {
  const qc = useQueryClient();
  return useMutation<Task, Error, { id: string; columnId: string; sortOrder: number }>({
    mutationFn: ({ id, columnId, sortOrder }) =>
      apiPost(`/tasks/${id}/move`, { columnId, sortOrder }) as Promise<Task>,
    onSuccess: (task) => {
      qc.invalidateQueries({ queryKey: ['board', task.boardId] });
    },
  });
}

export function useToggleChecklistItem() {
  const qc = useQueryClient();
  return useMutation<Task, Error, { taskId: string; itemId: string }>({
    mutationFn: ({ taskId, itemId }) =>
      apiPost(`/tasks/${taskId}/checklist/${itemId}/toggle`, {}) as Promise<Task>,
    onSuccess: (task) => {
      qc.invalidateQueries({ queryKey: ['task', task.id] });
      qc.invalidateQueries({ queryKey: ['board', task.boardId] });
    },
  });
}
