'use client';

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiGet, apiPost, apiPatch, apiDelete } from '@/lib/api-client';
import { useToast } from '@/providers/toast-provider';
import type { Project, ProjectStats } from '@xenith/shared-types';

export function useProjects(status?: string) {
  const params = status ? `?status=${status}` : '';
  return useQuery<Project[]>({
    queryKey: ['projects', status],
    queryFn: () => apiGet(`/projects${params}`),
  });
}

export function useMyProjects() {
  return useQuery<Project[]>({
    queryKey: ['projects', 'my'],
    queryFn: () => apiGet('/projects/my'),
  });
}

export function useProject(id: string) {
  return useQuery<Project>({
    queryKey: ['project', id],
    queryFn: () => apiGet(`/projects/${id}`),
    enabled: !!id,
  });
}

export function useProjectStats() {
  return useQuery<ProjectStats>({
    queryKey: ['projects', 'stats'],
    queryFn: () => apiGet('/projects/stats'),
  });
}

export function useCreateProject() {
  const qc = useQueryClient();
  const { toast } = useToast();
  return useMutation({
    mutationFn: (data: Record<string, unknown>) => apiPost('/projects', data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['projects'] });
      toast.success('Proyecto creado exitosamente');
    },
    onError: (err: Error) => toast.error('Error al crear proyecto', { description: err.message }),
  });
}

export function useUpdateProject(id: string) {
  const qc = useQueryClient();
  const { toast } = useToast();
  return useMutation({
    mutationFn: (data: Record<string, unknown>) => apiPatch(`/projects/${id}`, data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['project', id] });
      qc.invalidateQueries({ queryKey: ['projects'] });
      toast.success('Proyecto actualizado');
    },
    onError: (err: Error) => toast.error('Error al actualizar proyecto', { description: err.message }),
  });
}

export function useDeleteProject() {
  const qc = useQueryClient();
  const { toast } = useToast();
  return useMutation({
    mutationFn: (id: string) => apiDelete(`/projects/${id}`),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['projects'] });
      toast.success('Proyecto eliminado');
    },
    onError: (err: Error) => toast.error('Error al eliminar proyecto', { description: err.message }),
  });
}

export function useAddMember(projectId: string) {
  const qc = useQueryClient();
  const { toast } = useToast();
  return useMutation({
    mutationFn: (data: { userId: string; role?: string }) => apiPost(`/projects/${projectId}/members`, data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['project', projectId] });
      toast.success('Miembro agregado');
    },
    onError: (err: Error) => toast.error('Error al agregar miembro', { description: err.message }),
  });
}

export function useRemoveMember(projectId: string) {
  const qc = useQueryClient();
  const { toast } = useToast();
  return useMutation({
    mutationFn: (userId: string) => apiDelete(`/projects/${projectId}/members/${userId}`),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['project', projectId] });
      toast.success('Miembro removido');
    },
    onError: (err: Error) => toast.error('Error al remover miembro', { description: err.message }),
  });
}
