import { useApiQuery, usePost, usePatch, useApiMutation } from '@/hooks/use-api';
import { apiPost } from '@/lib/api-client';
import type { Contact, PaginatedResponse } from '@xenith/shared-types';

interface ContactsFilter {
  search?: string;
  companyId?: string;
  source?: string;
  isActive?: boolean;
  page?: number;
}

function buildQuery(filters: ContactsFilter) {
  const p = new URLSearchParams();
  if (filters.search) p.set('search', filters.search);
  if (filters.companyId) p.set('companyId', filters.companyId);
  if (filters.source) p.set('source', filters.source);
  if (filters.isActive !== undefined) p.set('isActive', String(filters.isActive));
  if (filters.page && filters.page > 1) p.set('page', String(filters.page));
  const qs = p.toString();
  return `/contacts${qs ? `?${qs}` : ''}`;
}

export function useContacts(filters: ContactsFilter = {}) {
  const key = ['contacts', filters];
  return useApiQuery<PaginatedResponse<Contact>>(key, buildQuery(filters));
}

export function useContact(id: string) {
  return useApiQuery<Contact>(['contacts', id], `/contacts/${id}`, { enabled: !!id });
}

export function useCreateContact(filters: ContactsFilter = {}) {
  return usePost<Contact, Partial<Contact>>('/contacts', [['contacts', filters]], {
    success: 'Contacto creado',
  });
}

export function useUpdateContact(filters: ContactsFilter = {}) {
  return usePatch<Contact, Partial<Contact>>(
    (vars) => `/contacts/${vars.id}`,
    [['contacts', filters]],
    { success: 'Contacto actualizado' },
  );
}

export function useDeactivateContact(id: string, filters: ContactsFilter = {}) {
  return useApiMutation<Contact, void>(
    () => apiPost(`/contacts/${id}/deactivate`, {}),
    [['contacts', filters], ['contacts', id]],
    { success: 'Contacto desactivado' },
  );
}
