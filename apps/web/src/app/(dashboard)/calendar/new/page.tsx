'use client';

import { Suspense, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
import { ModuleGate } from '@/components/module-gate';
import { useCreateEvent } from '@/modules/calendar/hooks/use-events';

const EVENT_TYPES = ['WEDDING', 'CORPORATE', 'CONCERT', 'SOCIAL', 'CONFERENCE', 'EXHIBITION', 'OTHER'];
const TYPE_LABELS: Record<string, string> = { WEDDING: 'Boda', CORPORATE: 'Corporativo', CONCERT: 'Concierto', SOCIAL: 'Social', CONFERENCE: 'Conferencia', EXHIBITION: 'Exhibición', OTHER: 'Otro' };
const COLORS = ['#EC4899', '#3B82F6', '#8B5CF6', '#10B981', '#F97316', '#14B8A6', '#64748B', '#EF4444'];

export default function NewEventPage() {
  return (
    <Suspense>
      <NewEventForm />
    </Suspense>
  );
}

function NewEventForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const defaultDate = searchParams.get('date') ?? new Date().toISOString().split('T')[0];
  const createEvent = useCreateEvent();

  const [form, setForm] = useState({
    title: '',
    type: 'OTHER',
    startDate: `${defaultDate}T10:00`,
    endDate: `${defaultDate}T18:00`,
    setupDate: '',
    teardownDate: '',
    location: '',
    address: '',
    color: '#3B82F6',
    budget: '',
    notes: '',
  });

  const set = (k: string, v: string) => setForm((f) => ({ ...f, [k]: v }));

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const created = await createEvent.mutateAsync({
      ...form,
      budget: form.budget ? parseFloat(form.budget) : undefined,
      setupDate: form.setupDate || undefined,
      teardownDate: form.teardownDate || undefined,
    });
    router.push(`/calendar/${(created as any).id}`);
  }

  return (
    <ModuleGate moduleSlug="calendar">
      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="flex items-center gap-3">
          <button type="button" onClick={() => router.back()} className="rounded-xl p-1.5 text-slate-400 hover:bg-white/5">
            <ArrowLeft size={18} />
          </button>
          <h1 className="text-2xl font-bold text-white">Nuevo Evento</h1>
          <button type="submit" disabled={createEvent.isPending} className="ml-auto rounded-xl bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-50">
            {createEvent.isPending ? 'Guardando...' : 'Guardar Evento'}
          </button>
        </div>

        <div className="grid gap-6 lg:grid-cols-2">
          <div className="space-y-4">
            <div>
              <label className="mb-1 block text-sm text-slate-400">Título *</label>
              <input required value={form.title} onChange={(e) => set('title', e.target.value)} className="w-full rounded-xl border border-white/10 bg-slate-800 px-3 py-2 text-sm text-white" placeholder="Ej: Boda Rodríguez-García" />
            </div>
            <div>
              <label className="mb-1 block text-sm text-slate-400">Tipo</label>
              <select value={form.type} onChange={(e) => set('type', e.target.value)} className="w-full rounded-xl border border-white/10 bg-slate-800 px-3 py-2 text-sm text-white">
                {EVENT_TYPES.map((t) => <option key={t} value={t}>{TYPE_LABELS[t]}</option>)}
              </select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-sm text-slate-400">Inicio *</label>
                <input required type="datetime-local" value={form.startDate} onChange={(e) => set('startDate', e.target.value)} className="w-full rounded-xl border border-white/10 bg-slate-800 px-3 py-2 text-sm text-white" />
              </div>
              <div>
                <label className="mb-1 block text-sm text-slate-400">Fin *</label>
                <input required type="datetime-local" value={form.endDate} onChange={(e) => set('endDate', e.target.value)} className="w-full rounded-xl border border-white/10 bg-slate-800 px-3 py-2 text-sm text-white" />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-sm text-slate-400">Montaje</label>
                <input type="datetime-local" value={form.setupDate} onChange={(e) => set('setupDate', e.target.value)} className="w-full rounded-xl border border-white/10 bg-slate-800 px-3 py-2 text-sm text-white" />
              </div>
              <div>
                <label className="mb-1 block text-sm text-slate-400">Desmontaje</label>
                <input type="datetime-local" value={form.teardownDate} onChange={(e) => set('teardownDate', e.target.value)} className="w-full rounded-xl border border-white/10 bg-slate-800 px-3 py-2 text-sm text-white" />
              </div>
            </div>
          </div>

          <div className="space-y-4">
            <div>
              <label className="mb-1 block text-sm text-slate-400">Lugar</label>
              <input value={form.location} onChange={(e) => set('location', e.target.value)} className="w-full rounded-xl border border-white/10 bg-slate-800 px-3 py-2 text-sm text-white" placeholder="Ej: Club Campestre" />
            </div>
            <div>
              <label className="mb-1 block text-sm text-slate-400">Dirección</label>
              <input value={form.address} onChange={(e) => set('address', e.target.value)} className="w-full rounded-xl border border-white/10 bg-slate-800 px-3 py-2 text-sm text-white" />
            </div>
            <div>
              <label className="mb-1 block text-sm text-slate-400">Presupuesto</label>
              <input type="number" value={form.budget} onChange={(e) => set('budget', e.target.value)} className="w-full rounded-xl border border-white/10 bg-slate-800 px-3 py-2 text-sm text-white" placeholder="0" />
            </div>
            <div>
              <label className="mb-2 block text-sm text-slate-400">Color</label>
              <div className="flex gap-2">
                {COLORS.map((c) => (
                  <button key={c} type="button" onClick={() => set('color', c)} className={`h-6 w-6 rounded-full border-2 ${form.color === c ? 'border-white' : 'border-transparent'}`} style={{ backgroundColor: c }} />
                ))}
              </div>
            </div>
            <div>
              <label className="mb-1 block text-sm text-slate-400">Notas</label>
              <textarea value={form.notes} onChange={(e) => set('notes', e.target.value)} rows={3} className="w-full rounded-xl border border-white/10 bg-slate-800 px-3 py-2 text-sm text-white" />
            </div>
          </div>
        </div>
      </form>
    </ModuleGate>
  );
}
