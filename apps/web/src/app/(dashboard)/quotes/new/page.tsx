'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { apiPost } from '@/lib/api-client';
import { useContacts } from '@/modules/crm/hooks/use-contacts';
import { FormField } from '@/components/ui/form-field';
import { ModuleGate } from '@/components/module-gate';

export default function NewQuotePage() {
  const router = useRouter();
  const { data: contactsData } = useContacts({ page: 1 });
  const contacts = (contactsData?.data ?? []) as Array<{
    id: string;
    firstName: string;
    lastName: string;
    company: { name: string } | null;
  }>;
  const [title, setTitle] = useState('');
  const [contactId, setContactId] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    try {
      const quote = await apiPost<{ id: string }>('/quotes', { title, contactId });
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
          <FormField
            as="select"
            label="Cliente"
            required
            value={contactId}
            onChange={(e) => setContactId(e.target.value)}
          >
            <option value="">Seleccionar contacto...</option>
            {contacts.map((c) => (
              <option key={c.id} value={c.id}>
                {c.firstName} {c.lastName}
                {c.company ? ` — ${c.company.name}` : ''}
              </option>
            ))}
          </FormField>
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
