'use client';

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiGet, apiPost, apiPatch, apiDelete } from '@/lib/api-client';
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
  return useMutation({
    mutationFn: (data: Partial<EmailTemplate>) => apiPost('/email/templates', data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['email-templates'] }),
  });
}

export function useUpdateTemplate(id: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: Partial<EmailTemplate>) => apiPatch(`/email/templates/${id}`, data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['email-templates'] });
      qc.invalidateQueries({ queryKey: ['email-template', id] });
    },
  });
}

export function useDeleteTemplate() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => apiDelete(`/email/templates/${id}`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['email-templates'] }),
  });
}
