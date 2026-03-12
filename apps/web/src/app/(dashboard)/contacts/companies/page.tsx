'use client';

import { useState } from 'react';
import { Building2 } from 'lucide-react';
import { useCompanies, useCreateCompany } from '@/modules/crm/hooks/use-companies';
import { DataTable, Pagination, type Column } from '@/components/ui/data-table';
import { SearchInput } from '@/components/ui/search-input';
import { Modal } from '@/components/ui/modal';
import { FormField } from '@/components/ui/form-field';
import { ModuleGate } from '@/components/module-gate';
import type { Company } from '@xenith/shared-types';

const COLUMNS: Column<Company>[] = [
  { key: 'name', header: 'Empresa', render: (c) => <span className="font-medium text-white">{c.name}</span> },
  { key: 'industry', header: 'Industria', render: (c) => c.industry ?? '—' },
  { key: 'nit', header: 'NIT', render: (c) => c.nit ?? '—' },
  { key: 'phone', header: 'Teléfono', render: (c) => c.phone ?? '—' },
  {
    key: 'website',
    header: 'Sitio web',
    render: (c) =>
      c.website ? (
        <a
          href={c.website}
          target="_blank"
          rel="noopener noreferrer"
          className="text-indigo-400 hover:underline"
          onClick={(e) => e.stopPropagation()}
        >
          {c.website.replace(/^https?:\/\//, '')}
        </a>
      ) : (
        <>—</>
      ),
  },
  {
    key: '_contacts',
    header: 'Contactos',
    render: (c) => {
      const count = (c as Company & { _count?: { contacts: number } })._count?.contacts ?? 0;
      return <span className="text-slate-400">{count}</span>;
    },
  },
];

export default function CompaniesPage() {
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ name: '', industry: '', website: '', phone: '', nit: '', address: '', notes: '' });

  const filters = { search, page };
  const { data, isLoading } = useCompanies(filters);
  const createCompany = useCreateCompany(filters);

  const companies = data?.data ?? [];
  const totalPages = data?.meta ? Math.ceil(data.meta.total / data.meta.pageSize) : 1;

  function set(field: string, value: string) {
    setForm((f) => ({ ...f, [field]: value }));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    await createCompany.mutateAsync(form);
    setOpen(false);
    setForm({ name: '', industry: '', website: '', phone: '', nit: '', address: '', notes: '' });
  }

  return (
    <ModuleGate moduleSlug="crm">
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-white">Empresas</h1>
            <p className="mt-1 text-sm text-slate-400">{data?.meta.total ?? 0} empresas registradas</p>
          </div>
          <button
            onClick={() => setOpen(true)}
            className="flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-indigo-700"
          >
            <Building2 size={16} />
            Nueva empresa
          </button>
        </div>

        <SearchInput
          value={search}
          onChange={(v) => { setSearch(v); setPage(1); }}
          placeholder="Buscar empresa..."
          className="max-w-sm"
        />

        <DataTable
          columns={COLUMNS}
          data={companies}
          isLoading={isLoading}
          keyField="id"
          emptyMessage="No se encontraron empresas"
          footer={<Pagination page={page} totalPages={totalPages} onPageChange={setPage} />}
        />

        <Modal open={open} onClose={() => setOpen(false)} title="Nueva empresa" size="lg">
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <FormField label="Nombre" required value={form.name} onChange={(e) => set('name', e.target.value)} placeholder="Acme Corp" className="col-span-2" />
              <FormField label="Industria" value={form.industry} onChange={(e) => set('industry', e.target.value)} placeholder="Tecnología" />
              <FormField label="NIT" value={form.nit} onChange={(e) => set('nit', e.target.value)} placeholder="900.123.456-7" />
              <FormField label="Teléfono" value={form.phone} onChange={(e) => set('phone', e.target.value)} placeholder="+57 1 234 5678" />
              <FormField label="Sitio web" type="url" value={form.website} onChange={(e) => set('website', e.target.value)} placeholder="https://empresa.com" />
            </div>
            <FormField label="Dirección" value={form.address} onChange={(e) => set('address', e.target.value)} placeholder="Calle 123 # 45-67, Bogotá" />
            <FormField as="textarea" label="Notas" value={form.notes} onChange={(e) => set('notes', e.target.value)} placeholder="Información adicional..." />
            <div className="flex justify-end gap-3 pt-2">
              <button type="button" onClick={() => setOpen(false)} className="rounded-xl border border-white/10 px-4 py-2 text-sm text-slate-300 hover:bg-white/5">
                Cancelar
              </button>
              <button
                type="submit"
                disabled={createCompany.isPending}
                className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-60"
              >
                {createCompany.isPending ? 'Guardando...' : 'Crear empresa'}
              </button>
            </div>
          </form>
        </Modal>
      </div>
    </ModuleGate>
  );
}
