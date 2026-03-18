'use client';

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiGet, apiPost, apiPatch, apiDelete } from '@/lib/api-client';
import { useToast } from '@/providers/toast-provider';
import type { EmailTemplate } from '@xenith/shared-types';

export function useTemplates() {
  return useQuery<EmailTemplate[]>({
    queryKey: ['email-templates'],
    queryFn: () => apiGet('/email/templates'),
  });
}

export function useTemplate(id: string) {
  return useQuery<EmailTemplate>({
    queryKey: ['email-template', id],
    queryFn: () => apiGet(`/email/templates/${id}`),
    enabled: !!id && id !== 'new',
  });
}

export function useTemplatePreview(id: string) {
  return useQuery<{ subject: string; body: string }>({
    queryKey: ['email-template-preview', id],
    queryFn: () => apiGet(`/email/templates/${id}/preview`),
    enabled: false,
  });
}

export function useCreateTemplate() {
  const qc = useQueryClient();
  const { toast } = useToast();
  return useMutation({
    mutationFn: (data: Partial<EmailTemplate>) => apiPost('/email/templates', data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['email-templates'] });
      toast.success('Plantilla creada');
    },
    onError: (err: Error) => toast.error('Error al crear plantilla', { description: err.message }),
  });
}

export function useUpdateTemplate(id: string) {
  const qc = useQueryClient();
  const { toast } = useToast();
  return useMutation({
    mutationFn: (data: Partial<EmailTemplate>) => apiPatch(`/email/templates/${id}`, data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['email-templates'] });
      qc.invalidateQueries({ queryKey: ['email-template', id] });
      toast.success('Plantilla actualizada');
    },
    onError: (err: Error) => toast.error('Error al actualizar plantilla', { description: err.message }),
  });
}

export function useDeleteTemplate() {
  const qc = useQueryClient();
  const { toast } = useToast();
  return useMutation({
    mutationFn: (id: string) => apiDelete(`/email/templates/${id}`),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['email-templates'] });
      toast.success('Plantilla eliminada');
    },
    onError: (err: Error) => toast.error('Error al eliminar plantilla', { description: err.message }),
  });
}
