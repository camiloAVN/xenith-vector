'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Plus, LayoutGrid, List } from 'lucide-react';
import { useLeadsKanban, useLeadStats, useCreateLead, useUpdateLeadStage } from '@/modules/crm/hooks/use-leads';
import { Badge } from '@/components/ui/badge';
import { Modal } from '@/components/ui/modal';
import { FormField } from '@/components/ui/form-field';
import { StatCard } from '@/components/ui/stat-card';
import { ModuleGate } from '@/components/module-gate';
import type { Lead } from '@xenith/shared-types';

const STAGE_CONFIG: Record<string, { label: string; variant: 'info' | 'warning' | 'purple' | 'success' | 'danger' | 'slate' | 'default'; color: string }> = {
  NEW:          { label: 'Nuevo',         variant: 'slate',   color: 'border-slate-500/30'   },
  CONTACTED:    { label: 'Contactado',    variant: 'info',    color: 'border-sky-500/30'     },
  PROPOSAL:     { label: 'Propuesta',     variant: 'warning', color: 'border-amber-500/30'   },
  NEGOTIATION:  { label: 'Negociación',   variant: 'purple',  color: 'border-violet-500/30'  },
  WON:          { label: 'Ganado',        variant: 'success', color: 'border-emerald-500/30' },
  LOST:         { label: 'Perdido',       variant: 'danger',  color: 'border-red-500/30'     },
};

const STAGES = ['NEW', 'CONTACTED', 'PROPOSAL', 'NEGOTIATION', 'WON', 'LOST'] as const;

function KanbanCard({ lead, onDragStart }: { lead: Lead; onDragStart: (id: string) => void }) {
  const router = useRouter();
  return (
    <div
      draggable
      onDragStart={() => onDragStart(lead.id)}
      onClick={() => router.push(`/leads/${lead.id}`)}
      className="cursor-pointer rounded-xl border border-white/10 bg-white/5 p-3 transition-colors hover:bg-white/8 active:opacity-60"
    >
      <p className="text-sm font-medium text-white">{lead.title}</p>
      {lead.estimatedValue && (
        <p className="mt-1 text-xs text-emerald-400">
          ${Number(lead.estimatedValue).toLocaleString('es-CO')}
        </p>
      )}
      {lead.score !== undefined && lead.score !== null && (
        <div className="mt-2 flex items-center gap-1">
          <div className="h-1 flex-1 rounded-full bg-white/10">
            <div
              className="h-1 rounded-full bg-indigo-500"
              style={{ width: `${lead.score}%` }}
            />
          </div>
          <span className="text-xs text-slate-400">{lead.score}</span>
        </div>
      )}
    </div>
  );
}

function KanbanColumn({
  stage,
  leads,
  onDragStart,
  onDrop,
}: {
  stage: string;
  leads: Lead[];
  onDragStart: (id: string) => void;
  onDrop: (stage: string) => void;
}) {
  const cfg = STAGE_CONFIG[stage];
  const [over, setOver] = useState(false);

  return (
    <div
      onDragOver={(e) => { e.preventDefault(); setOver(true); }}
      onDragLeave={() => setOver(false)}
      onDrop={() => { setOver(false); onDrop(stage); }}
      className={`flex w-64 flex-shrink-0 flex-col rounded-xl border ${cfg.color} bg-white/3 transition-colors ${over ? 'bg-white/6' : ''}`}
    >
      <div className="flex items-center justify-between px-4 py-3">
        <div className="flex items-center gap-2">
          <Badge variant={cfg.variant}>{cfg.label}</Badge>
        </div>
        <span className="text-xs text-slate-400">{leads.length}</span>
      </div>
      <div className="flex flex-col gap-2 px-3 pb-3">
        {leads.map((lead) => (
          <KanbanCard key={lead.id} lead={lead} onDragStart={onDragStart} />
        ))}
        {leads.length === 0 && (
          <div className="rounded-lg border border-dashed border-white/10 py-6 text-center text-xs text-slate-500">
            Sin leads
          </div>
        )}
      </div>
    </div>
  );
}

export default function LeadsPage() {
  const [view, setView] = useState<'kanban' | 'list'>('kanban');
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ title: '', estimatedValue: '', score: '', notes: '' });
  const [draggingId, setDraggingId] = useState<string | null>(null);

  const { data: kanban, isLoading } = useLeadsKanban();
  const { data: stats } = useLeadStats();
  const createLead = useCreateLead();
  const updateStage = useUpdateLeadStage(draggingId ?? '');

  function set(field: string, value: string) {
    setForm((f) => ({ ...f, [field]: value }));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    await createLead.mutateAsync({
      ...form,
      estimatedValue: form.estimatedValue ? Number(form.estimatedValue) : undefined,
      score: form.score ? Number(form.score) : undefined,
    });
    setOpen(false);
    setForm({ title: '', estimatedValue: '', score: '', notes: '' });
  }

  async function handleDrop(stage: string) {
    if (!draggingId) return;
    await updateStage.mutateAsync({ stage });
    setDraggingId(null);
  }

  return (
    <ModuleGate moduleSlug="crm">
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-white">Leads</h1>
            {stats && (
              <p className="mt-1 text-sm text-slate-400">
                {stats.total} leads · {stats.conversionRate.toFixed(1)}% conversión
              </p>
            )}
          </div>
          <div className="flex items-center gap-3">
            <div className="flex rounded-xl border border-white/10 bg-white/5 p-1">
              <button
                onClick={() => setView('kanban')}
                className={`rounded-lg px-3 py-1.5 text-xs transition-colors ${view === 'kanban' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-white'}`}
              >
                <LayoutGrid size={14} />
              </button>
              <button
                onClick={() => setView('list')}
                className={`rounded-lg px-3 py-1.5 text-xs transition-colors ${view === 'list' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-white'}`}
              >
                <List size={14} />
              </button>
            </div>
            <button
              onClick={() => setOpen(true)}
              className="flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-indigo-700"
            >
              <Plus size={16} />
              Nuevo lead
            </button>
          </div>
        </div>

        {stats && (
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
            <StatCard title="Total leads" value={stats.total} />
            <StatCard title="Ganados" value={stats.byStage.WON ?? 0} />
            <StatCard title="Pipeline" value={`$${(stats.pipelineValue / 1_000_000).toFixed(1)}M`} />
            <StatCard title="Conversión" value={`${stats.conversionRate.toFixed(1)}%`} />
          </div>
        )}

        {view === 'kanban' && (
          <div className="overflow-x-auto pb-4">
            <div className="flex gap-4" style={{ minWidth: 'max-content' }}>
              {STAGES.map((stage) => (
                <KanbanColumn
                  key={stage}
                  stage={stage}
                  leads={(kanban?.[stage] ?? []) as Lead[]}
                  onDragStart={(id) => setDraggingId(id)}
                  onDrop={handleDrop}
                />
              ))}
            </div>
          </div>
        )}

        {view === 'list' && (
          <div className="space-y-2">
            {isLoading && Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="h-14 animate-pulse rounded-xl bg-white/5" />
            ))}
            {STAGES.flatMap((stage) =>
              (kanban?.[stage] ?? []).map((lead) => (
                <LeadListRow key={(lead as Lead).id} lead={lead as Lead} stage={stage} />
              ))
            )}
          </div>
        )}

        <Modal open={open} onClose={() => setOpen(false)} title="Nuevo lead">
          <form onSubmit={handleSubmit} className="space-y-4">
            <FormField label="Título" required value={form.title} onChange={(e) => set('title', e.target.value)} placeholder="Proyecto de automatización" />
            <div className="grid grid-cols-2 gap-4">
              <FormField label="Valor estimado (COP)" type="number" value={form.estimatedValue} onChange={(e) => set('estimatedValue', e.target.value)} placeholder="5000000" />
              <FormField label="Score (0-100)" type="number" value={form.score} onChange={(e) => set('score', e.target.value)} placeholder="50" />
            </div>
            <FormField as="textarea" label="Notas" value={form.notes} onChange={(e) => set('notes', e.target.value)} placeholder="Detalles del lead..." />
            <div className="flex justify-end gap-3 pt-2">
              <button type="button" onClick={() => setOpen(false)} className="rounded-xl border border-white/10 px-4 py-2 text-sm text-slate-300 hover:bg-white/5">
                Cancelar
              </button>
              <button
                type="submit"
                disabled={createLead.isPending}
                className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-60"
              >
                {createLead.isPending ? 'Guardando...' : 'Crear lead'}
              </button>
            </div>
          </form>
        </Modal>
      </div>
    </ModuleGate>
  );
}

function LeadListRow({ lead, stage }: { lead: Lead; stage: string }) {
  const router = useRouter();
  const cfg = STAGE_CONFIG[stage];
  return (
    <div
      onClick={() => router.push(`/leads/${lead.id}`)}
      className="flex cursor-pointer items-center gap-4 rounded-xl border border-white/10 bg-white/5 px-4 py-3 transition-colors hover:bg-white/8"
    >
      <Badge variant={cfg.variant}>{cfg.label}</Badge>
      <span className="flex-1 text-sm font-medium text-white">{lead.title}</span>
      {lead.estimatedValue && (
        <span className="text-sm text-emerald-400">${Number(lead.estimatedValue).toLocaleString('es-CO')}</span>
      )}
      {lead.score !== undefined && lead.score !== null && (
        <span className="text-xs text-slate-400">Score: {lead.score}</span>
      )}
    </div>
  );
}
