'use client';

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiGet, apiPost, apiPatch } from '@/lib/api-client';
import { useToast } from '@/providers/toast-provider';
import type { EmailCampaign } from '@xenith/shared-types';

export function useCampaigns(filters?: { status?: string }) {
  const params = new URLSearchParams();
  if (filters?.status) params.set('status', filters.status);
  return useQuery<EmailCampaign[]>({
    queryKey: ['email-campaigns', filters],
    queryFn: () => apiGet(`/email/campaigns?${params.toString()}`),
  });
}

export function useCampaign(id: string) {
  return useQuery<EmailCampaign>({
    queryKey: ['email-campaign', id],
    queryFn: () => apiGet(`/email/campaigns/${id}`),
    enabled: !!id && id !== 'new',
  });
}

export function useCampaignStats(id: string) {
  return useQuery<{ totalRecipients: number; sentCount: number; openedCount: number; sentRate: number; openRate: number }>({
    queryKey: ['email-campaign-stats', id],
    queryFn: () => apiGet(`/email/campaigns/${id}/stats`),
    enabled: !!id,
  });
}

export function useCreateCampaign() {
  const qc = useQueryClient();
  const { toast } = useToast();
  return useMutation({
    mutationFn: (data: any) => apiPost('/email/campaigns', data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['email-campaigns'] });
      toast.success('Campaña creada');
    },
    onError: (err: Error) => toast.error('Error al crear campaña', { description: err.message }),
  });
}

export function useUpdateCampaign(id: string) {
  const qc = useQueryClient();
  const { toast } = useToast();
  return useMutation({
    mutationFn: (data: any) => apiPatch(`/email/campaigns/${id}`, data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['email-campaign', id] });
      toast.success('Campaña actualizada');
    },
    onError: (err: Error) => toast.error('Error al actualizar campaña', { description: err.message }),
  });
}

export function useSendCampaign() {
  const qc = useQueryClient();
  const { toast } = useToast();
  return useMutation({
    mutationFn: (id: string) => apiPost(`/email/campaigns/${id}/send`, {}),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['email-campaigns'] });
      toast.success('Campaña enviada');
    },
    onError: (err: Error) => toast.error('Error al enviar campaña', { description: err.message }),
  });
}

export function useCancelCampaign() {
  const qc = useQueryClient();
  const { toast } = useToast();
  return useMutation({
    mutationFn: (id: string) => apiPost(`/email/campaigns/${id}/cancel`, {}),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['email-campaigns'] });
      toast.success('Campaña cancelada');
    },
    onError: (err: Error) => toast.error('Error al cancelar campaña', { description: err.message }),
  });
}
