'use client';

import { useState } from 'react';
import { MapPin, Plus, ChevronRight, ChevronDown, Package } from 'lucide-react';
import { useLocations, useCreateLocation } from '@/modules/inventory/hooks/use-locations';
import { Modal } from '@/components/ui/modal';
import { FormField } from '@/components/ui/form-field';
import { Badge } from '@/components/ui/badge';
import { ModuleGate } from '@/components/module-gate';
import type { Location } from '@xenith/shared-types';

const TYPE_LABELS: Record<string, string> = {
  WAREHOUSE: 'Bodega', ZONE: 'Zona', SHELF: 'Estante', VEHICLE: 'Vehículo', EVENT_SITE: 'Sitio de Evento',
};
const TYPE_VARIANTS: Record<string, any> = {
  WAREHOUSE: 'info', ZONE: 'purple', SHELF: 'slate', VEHICLE: 'warning', EVENT_SITE: 'success',
};

function LocationNode({ loc, depth }: { loc: Location; depth: number }) {
  const [open, setOpen] = useState(depth === 0);
  const hasChildren = loc.children && loc.children.length > 0;

  return (
    <div>
      <div
        className="flex cursor-pointer items-center gap-3 rounded-xl border border-white/10 bg-white/5 px-4 py-3 transition-colors hover:bg-white/8"
        style={{ marginLeft: `${depth * 24}px` }}
        onClick={() => setOpen((v) => !v)}
      >
        <div className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-lg bg-indigo-500/15 text-indigo-400">
          <MapPin size={15} />
        </div>
        <div className="flex-1">
          <div className="flex items-center gap-2">
            <span className="text-sm font-medium text-white">{loc.name}</span>
            <Badge variant={TYPE_VARIANTS[loc.type] ?? 'default'}>{TYPE_LABELS[loc.type] ?? loc.type}</Badge>
          </div>
          {loc.address && <p className="text-xs text-slate-400">{loc.address}</p>}
        </div>
        <div className="flex items-center gap-3 text-sm">
          <span className="flex items-center gap-1 text-slate-400">
            <Package size={13} />
            {loc._count?.stockItems ?? 0} items
          </span>
          {hasChildren && (
            open ? <ChevronDown size={14} className="text-slate-400" /> : <ChevronRight size={14} className="text-slate-400" />
          )}
        </div>
      </div>
      {open && hasChildren && (
        <div className="mt-2 space-y-2">
          {(loc.children ?? []).map((child) => (
            <LocationNode key={child.id} loc={child} depth={depth + 1} />
          ))}
        </div>
      )}
    </div>
  );
}

const LOCATION_TYPES = ['WAREHOUSE', 'ZONE', 'SHELF', 'VEHICLE', 'EVENT_SITE'];

export default function LocationsPage() {
  const [createOpen, setCreateOpen] = useState(false);
  const [form, setForm] = useState({ name: '', type: 'WAREHOUSE', parentId: '', address: '' });

  const { data: locations, isLoading } = useLocations();
  const createLocation = useCreateLocation();

  function set(field: string, value: string) {
    setForm((f) => ({ ...f, [field]: value }));
  }

  function flattenLocs(locs: Location[], depth = 0): Location[] {
    return locs.flatMap((l) => [l, ...flattenLocs(l.children ?? [], depth + 1)]);
  }

  const flatLocs = flattenLocs(locations ?? []);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    await createLocation.mutateAsync({ ...form, parentId: form.parentId || undefined } as any);
    setCreateOpen(false);
    setForm({ name: '', type: 'WAREHOUSE', parentId: '', address: '' });
  }

  return (
    <ModuleGate moduleSlug="inventory">
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-white">Ubicaciones</h1>
            <p className="mt-1 text-sm text-slate-400">Árbol de bodegas, zonas y estantes</p>
          </div>
          <button
            onClick={() => setCreateOpen(true)}
            className="flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-indigo-700"
          >
            <Plus size={15} />
            Nueva Ubicación
          </button>
        </div>

        {isLoading && (
          <div className="space-y-2">
            {[1, 2, 3].map((i) => <div key={i} className="h-16 animate-pulse rounded-xl bg-white/5" />)}
          </div>
        )}

        <div className="space-y-2">
          {(locations ?? []).map((loc) => (
            <LocationNode key={loc.id} loc={loc} depth={0} />
          ))}
        </div>

        <Modal open={createOpen} onClose={() => setCreateOpen(false)} title="Nueva Ubicación">
          <form onSubmit={handleSubmit} className="space-y-4">
            <FormField label="Nombre" required value={form.name} onChange={(e) => set('name', e.target.value)} placeholder="Zona Audio" />
            <FormField as="select" label="Tipo" value={form.type} onChange={(e) => set('type', e.target.value)}>
              {LOCATION_TYPES.map((t) => <option key={t} value={t}>{TYPE_LABELS[t]}</option>)}
            </FormField>
            <FormField as="select" label="Ubicación padre" value={form.parentId} onChange={(e) => set('parentId', e.target.value)}>
              <option value="">Raíz (sin padre)</option>
              {flatLocs.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
            </FormField>
            <FormField label="Dirección" value={form.address} onChange={(e) => set('address', e.target.value)} placeholder="Calle 123, Bogotá" />
            <div className="flex justify-end gap-3 pt-2">
              <button type="button" onClick={() => setCreateOpen(false)} className="rounded-xl border border-white/10 px-4 py-2 text-sm text-slate-300 hover:bg-white/5">
                Cancelar
              </button>
              <button type="submit" disabled={createLocation.isPending} className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-60">
                {createLocation.isPending ? 'Guardando...' : 'Crear'}
              </button>
            </div>
          </form>
        </Modal>
      </div>
    </ModuleGate>
  );
}
