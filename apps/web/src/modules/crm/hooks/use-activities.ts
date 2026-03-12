import { useApiQuery, usePost, useApiMutation } from '@/hooks/use-api';
import { apiPost } from '@/lib/api-client';
import type { Activity, PaginatedResponse } from '@xenith/shared-types';

interface ActivitiesFilter {
  contactId?: string;
  leadId?: string;
}

export function useActivities(filters: ActivitiesFilter = {}) {
  const p = new URLSearchParams();
  if (filters.contactId) p.set('contactId', filters.contactId);
  if (filters.leadId) p.set('leadId', filters.leadId);
  const qs = p.toString();
  return useApiQuery<PaginatedResponse<Activity>>(
    ['activities', filters],
    `/activities${qs ? `?${qs}` : ''}`,
    { enabled: !!(filters.contactId || filters.leadId) },
  );
}

export function useRecentActivities() {
  return useApiQuery<Activity[]>(['activities', 'recent'], '/activities/recent');
}

export function useCreateActivity(invalidateFilters: ActivitiesFilter = {}) {
  return usePost<Activity, Partial<Activity>>('/activities', [
    ['activities', invalidateFilters],
    ['activities', 'recent'],
  ]);
}

export function useCompleteActivity(id: string, invalidateFilters: ActivitiesFilter = {}) {
  return useApiMutation<Activity, void>(
    () => apiPost(`/activities/${id}/complete`, {}),
    [['activities', invalidateFilters], ['activities', 'recent']],
  );
}
