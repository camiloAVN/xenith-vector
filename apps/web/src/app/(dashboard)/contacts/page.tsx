'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { UserPlus } from 'lucide-react';
import { useContacts, useCreateContact } from '@/modules/crm/hooks/use-contacts';
import { DataTable, Pagination, type Column } from '@/components/ui/data-table';
import { SearchInput } from '@/components/ui/search-input';
import { Modal } from '@/components/ui/modal';
import { Badge } from '@/components/ui/badge';
import { FormField } from '@/components/ui/form-field';
import { ModuleGate } from '@/components/module-gate';
import type { Contact } from '@xenith/shared-types';

const SOURCE_LABELS: Record<string, string> = {
  REFERRAL: 'Referido',
  WEBSITE: 'Sitio web',
  SOCIAL_MEDIA: 'Redes sociales',
  EVENT: 'Evento',
  COLD_OUTREACH: 'Prospección',
  OTHER: 'Otro',
};

const SOURCE_VARIANTS: Record<string, 'success' | 'info' | 'purple' | 'warning' | 'slate'> = {
  REFERRAL: 'success',
  WEBSITE: 'info',
  SOCIAL_MEDIA: 'purple',
  EVENT: 'warning',
  COLD_OUTREACH: 'slate',
  OTHER: 'slate',
};

const COLUMNS: Column<Contact>[] = [
  {
    key: 'firstName',
    header: 'Nombre',
    render: (c) => (
      <span className="font-medium text-white">
        {c.firstName} {c.lastName}
      </span>
    ),
  },
  { key: 'email', header: 'Email', render: (c) => c.email ?? '—' },
  { key: 'phone', header: 'Teléfono', render: (c) => c.phone ?? '—' },
  {
    key: 'company',
    header: 'Empresa',
    render: (c) => (c as Contact & { company?: { name: string } }).company?.name ?? '—',
  },
  {
    key: 'source',
    header: 'Origen',
    render: (c) =>
      c.source ? (
        <Badge variant={SOURCE_VARIANTS[c.source] ?? 'slate'}>{SOURCE_LABELS[c.source] ?? c.source}</Badge>
      ) : (
        <>—</>
      ),
  },
  {
    key: 'isActive',
    header: 'Estado',
    render: (c) => <Badge variant={c.isActive ? 'success' : 'danger'}>{c.isActive ? 'Activo' : 'Inactivo'}</Badge>,
  },
];

export default function ContactsPage() {
  const router = useRouter();
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ firstName: '', lastName: '', email: '', phone: '', source: '', notes: '' });

  const filters = { search, page };
  const { data, isLoading } = useContacts(filters);
  const createContact = useCreateContact(filters);

  const contacts = data?.data ?? [];
  const totalPages = data?.meta ? Math.ceil(data.meta.total / data.meta.pageSize) : 1;

  function set(field: string, value: string) {
    setForm((f) => ({ ...f, [field]: value }));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    await createContact.mutateAsync(form);
    setOpen(false);
    setForm({ firstName: '', lastName: '', email: '', phone: '', source: '', notes: '' });
  }

  return (
    <ModuleGate moduleSlug="crm">
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-white">Contactos</h1>
            <p className="mt-1 text-sm text-slate-400">{data?.meta.total ?? 0} contactos en total</p>
          </div>
          <button
            onClick={() => setOpen(true)}
            className="flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-indigo-700"
          >
            <UserPlus size={16} />
            Nuevo contacto
          </button>
        </div>

        <SearchInput
          value={search}
          onChange={(v) => { setSearch(v); setPage(1); }}
          placeholder="Buscar por nombre o email..."
          className="max-w-sm"
        />

        <DataTable
          columns={COLUMNS}
          data={contacts}
          isLoading={isLoading}
          keyField="id"
          onRowClick={(c) => router.push(`/contacts/${c.id}`)}
          emptyMessage="No se encontraron contactos"
          footer={<Pagination page={page} totalPages={totalPages} onPageChange={setPage} />}
        />

        <Modal open={open} onClose={() => setOpen(false)} title="Nuevo contacto">
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <FormField label="Nombre" required value={form.firstName} onChange={(e) => set('firstName', e.target.value)} placeholder="Juan" />
              <FormField label="Apellido" required value={form.lastName} onChange={(e) => set('lastName', e.target.value)} placeholder="Pérez" />
            </div>
            <FormField label="Email" type="email" value={form.email} onChange={(e) => set('email', e.target.value)} placeholder="juan@ejemplo.com" />
            <FormField label="Teléfono" value={form.phone} onChange={(e) => set('phone', e.target.value)} placeholder="+57 300 123 4567" />
            <FormField as="select" label="Origen" value={form.source} onChange={(e) => set('source', e.target.value)}>
              <option value="">Sin especificar</option>
              {Object.entries(SOURCE_LABELS).map(([k, v]) => (
                <option key={k} value={k}>{v}</option>
              ))}
            </FormField>
            <FormField as="textarea" label="Notas" value={form.notes} onChange={(e) => set('notes', e.target.value)} placeholder="Información adicional..." />
            <div className="flex justify-end gap-3 pt-2">
              <button type="button" onClick={() => setOpen(false)} className="rounded-xl border border-white/10 px-4 py-2 text-sm text-slate-300 hover:bg-white/5">
                Cancelar
              </button>
              <button
                type="submit"
                disabled={createContact.isPending}
                className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-60"
              >
                {createContact.isPending ? 'Guardando...' : 'Crear contacto'}
              </button>
            </div>
          </form>
        </Modal>
      </div>
    </ModuleGate>
  );
}
