'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { apiPost } from '@/lib/api-client';
import { useContacts } from '@/modules/crm/hooks/use-contacts';
import { useProjects } from '@/modules/projects/hooks/use-projects';
import { FormField } from '@/components/ui/form-field';
import { SearchSelect } from '@/components/ui/search-select';
import { ModuleGate } from '@/components/module-gate';
import { useAuth } from '@/providers/auth-provider';
import { hasModule } from '@/lib/module-loader';

export default function NewQuotePage() {
  const router = useRouter();
  const { user } = useAuth();
  const hasProyectos = hasModule(user?.modules ?? [], 'proyectos');

  const { data: contactsData } = useContacts({ page: 1 });
  const contacts = (contactsData?.data ?? []) as Array<{
    id: string; firstName: string; lastName: string; company: { name: string } | null;
  }>;
  const { data: projects } = useProjects();

  const [title, setTitle] = useState('');
  const [contactId, setContactId] = useState('');
  const [projectId, setProjectId] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    try {
      const quote = await apiPost<{ id: string }>('/quotes', {
        title,
        contactId,
        ...(projectId ? { projectId } : {}),
      });
      router.push(`/quotes/${quote.id}`);
    } finally {
      setLoading(false);
    }
  }

  return (
    <ModuleGate moduleSlug="quotes">
      <div className="mx-auto max-w-lg space-y-6">
        <h1 className="text-2xl font-bold text-white">Nueva Cotización</h1>
        <form
          onSubmit={handleCreate}
          className="space-y-4 rounded-xl border border-white/10 bg-white/5 p-6"
        >
          <FormField
            label="Título"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Cotización Boda Rodríguez - Audio y Video"
          />

          <div>
            <label className="mb-1.5 block text-sm text-slate-400">
              Cliente <span className="text-red-400">*</span>
            </label>
            <SearchSelect
              value={contactId}
              onChange={setContactId}
              options={contacts.map((c) => ({
                id: c.id,
                label: `${c.firstName} ${c.lastName}`,
                sublabel: c.company?.name,
              }))}
              placeholder="Buscar contacto..."
            />
          </div>

          {hasProyectos && projects && projects.length > 0 && (
            <div>
              <label className="mb-1.5 block text-sm text-slate-400">Proyecto (opcional)</label>
              <SearchSelect
                value={projectId}
                onChange={setProjectId}
                options={projects.map((p) => ({
                  id: p.id,
                  label: p.title,
                  sublabel: p.status,
                }))}
                placeholder="Asociar a un proyecto..."
              />
            </div>
          )}

          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => router.back()}
              className="rounded-xl border border-white/10 px-4 py-2 text-sm text-slate-300 hover:bg-white/5"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={loading || !title || !contactId}
              className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-60"
            >
              {loading ? 'Creando...' : 'Crear Cotización'}
            </button>
          </div>
        </form>
      </div>
    </ModuleGate>
  );
}
