'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { ModuleGate } from '@/components/module-gate';
import { FormField } from '@/components/ui/form-field';
import { useCreatePackage } from '@/modules/packages/hooks/use-packages';
import type { Package } from '@xenith/shared-types';

export default function NewPaquetePage() {
  const router = useRouter();
  const createPackage = useCreatePackage();
  const [form, setForm] = useState({ name: '', description: '', notes: '' });

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const pkg = await createPackage.mutateAsync(form) as Package;
    router.push(`/paquetes/${pkg.id}`);
  }

  return (
    <ModuleGate moduleSlug="paquetes">
      <div className="mx-auto max-w-lg space-y-6">
        <h1 className="text-2xl font-bold text-white">Nuevo Paquete</h1>
        <form
          onSubmit={handleSubmit}
          className="space-y-4 rounded-xl border border-white/10 bg-white/5 p-6"
        >
          <FormField
            label="Nombre del paquete"
            required
            value={form.name}
            onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
            placeholder="Ej: Paquete Boda Básico"
          />
          <FormField
            label="Descripción"
            as="textarea"
            value={form.description}
            onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
            placeholder="Describe brevemente qué incluye este paquete..."
          />
          <FormField
            label="Notas internas"
            as="textarea"
            value={form.notes}
            onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))}
            placeholder="Notas para el equipo..."
          />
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
              disabled={createPackage.isPending || !form.name}
              className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-60"
            >
              {createPackage.isPending ? 'Creando...' : 'Crear y agregar ítems'}
            </button>
          </div>
        </form>
      </div>
    </ModuleGate>
  );
}
