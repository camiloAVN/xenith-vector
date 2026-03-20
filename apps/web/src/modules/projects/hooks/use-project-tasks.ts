import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiGet, apiPost, apiPatch, apiDelete } from '@/lib/api-client';
import type { ProjectTask } from '@xenith/shared-types';

const QK = {
  byProject: (pid: string) => ['project-tasks', pid] as const,
  my: () => ['project-tasks', 'my'] as const,
  stats: (pid: string) => ['project-task-stats', pid] as const,
};

export function useProjectTasks(projectId: string) {
  return useQuery<ProjectTask[]>({
    queryKey: QK.byProject(projectId),
    queryFn: () => apiGet(`/projects/${projectId}/tasks`),
    enabled: !!projectId,
  });
}

export function useMyProjectTasks() {
  return useQuery<ProjectTask[]>({
    queryKey: QK.my(),
    queryFn: () => apiGet('/project-tasks/my'),
  });
}

export function useProjectTaskStats(projectId: string) {
  return useQuery({
    queryKey: QK.stats(projectId),
    queryFn: () => apiGet(`/projects/${projectId}/tasks/stats`),
    enabled: !!projectId,
  });
}

export function useCreateProjectTask(projectId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: Record<string, unknown>) =>
      apiPost(`/projects/${projectId}/tasks`, data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: QK.byProject(projectId) });
      qc.invalidateQueries({ queryKey: QK.stats(projectId) });
    },
  });
}

export function useUpdateProjectTask(projectId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, ...data }: { id: string } & Record<string, unknown>) =>
      apiPatch(`/project-tasks/${id}`, data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: QK.byProject(projectId) });
      qc.invalidateQueries({ queryKey: QK.stats(projectId) });
      qc.invalidateQueries({ queryKey: QK.my() });
    },
  });
}

export function useMoveProjectTask(projectId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, status, position }: { id: string; status: string; position?: number }) =>
      apiPatch(`/project-tasks/${id}/move`, { status, position }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: QK.byProject(projectId) });
      qc.invalidateQueries({ queryKey: QK.stats(projectId) });
      qc.invalidateQueries({ queryKey: QK.my() });
    },
  });
}

export function useDeleteProjectTask(projectId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => apiDelete(`/project-tasks/${id}`),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: QK.byProject(projectId) });
      qc.invalidateQueries({ queryKey: QK.stats(projectId) });
    },
  });
}
