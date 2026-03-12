'use client';

import { use, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, Clock, DollarSign, Target } from 'lucide-react';
import { useLead, useUpdateLeadStage } from '@/modules/crm/hooks/use-leads';
import { useActivities, useCreateActivity } from '@/modules/crm/hooks/use-activities';
import { Badge } from '@/components/ui/badge';
import { Modal } from '@/components/ui/modal';
import { FormField } from '@/components/ui/form-field';
import { ModuleGate } from '@/components/module-gate';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import type { Activity } from '@xenith/shared-types';

const STAGE_CONFIG: Record<string, { label: string; variant: 'info' | 'warning' | 'purple' | 'success' | 'danger' | 'slate' | 'default' }> = {
  NEW:         { label: 'Nuevo',        variant: 'slate'   },
  CONTACTED:   { label: 'Contactado',   variant: 'info'    },
  PROPOSAL:    { label: 'Propuesta',    variant: 'warning' },
  NEGOTIATION: { label: 'Negociación',  variant: 'purple'  },
  WON:         { label: 'Ganado',       variant: 'success' },
  LOST:        { label: 'Perdido',      variant: 'danger'  },
};

const STAGES = ['NEW', 'CONTACTED', 'PROPOSAL', 'NEGOTIATION', 'WON', 'LOST'];

const ACTIVITY_TYPE_LABELS: Record<string, string> = {
  CALL: 'Llamada', EMAIL: 'Email', MEETING: 'Reunión', NOTE: 'Nota', TASK: 'Tarea', FOLLOW_UP: 'Seguimiento',
};

export default function LeadDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { data: lead, isLoading } = useLead(id);
  const { data: activitiesData } = useActivities({ leadId: id });
  const activities = activitiesData?.data ?? [];
  const updateStage = useUpdateLeadStage(id);

  const [actOpen, setActOpen] = useState(false);
  const [stageOpen, setStageOpen] = useState(false);
  const [selectedStage, setSelectedStage] = useState('');
  const [lostReason, setLostReason] = useState('');
  const [actForm, setActForm] = useState({ type: 'CALL', title: '', description: '', scheduledAt: '' });
  const createActivity = useCreateActivity({ leadId: id });

  async function handleStageChange() {
    await updateStage.mutateAsync({ stage: selectedStage, lostReason: lostReason || undefined });
    setStageOpen(false);
    setLostReason('');
  }

  async function handleActivitySubmit(e: React.FormEvent) {
    e.preventDefault();
    await createActivity.mutateAsync({ ...actForm, leadId: id });
    setActOpen(false);
    setActForm({ type: 'CALL', title: '', description: '', scheduledAt: '' });
  }

  function setAct(field: string, value: string) {
    setActForm((f) => ({ ...f, [field]: value }));
  }

  if (isLoading) {
    return (
      <div className="space-y-4">
        {[1, 2, 3].map((i) => <div key={i} className="h-24 animate-pulse rounded-xl bg-white/5" />)}
      </div>
    );
  }

  if (!lead) {
    return <div className="rounded-xl border border-white/10 bg-white/5 p-8 text-center text-slate-400">Lead no encontrado</div>;
  }

  const currentCfg = STAGE_CONFIG[lead.stage] ?? { label: lead.stage, variant: 'default' as const };

  return (
    <ModuleGate moduleSlug="crm">
      <div className="space-y-6">
        <div className="flex items-center gap-4">
          <Link href="/leads" className="rounded-lg p-2 text-slate-400 transition-colors hover:bg-white/5 hover:text-white">
            <ArrowLeft size={18} />
          </Link>
          <div className="flex-1">
            <h1 className="text-2xl font-bold text-white">{lead.title}</h1>
            <p className="mt-1 text-sm text-slate-400">
              Creado {format(new Date(lead.createdAt), "d 'de' MMMM yyyy", { locale: es })}
            </p>
          </div>
          <Badge variant={currentCfg.variant}>{currentCfg.label}</Badge>
        </div>

        {/* Pipeline visual */}
        <div className="flex gap-1 overflow-x-auto">
          {STAGES.map((s) => {
            const cfg = STAGE_CONFIG[s];
            const current = s === lead.stage;
            return (
              <button
                key={s}
                onClick={() => { setSelectedStage(s); setStageOpen(true); }}
                disabled={s === lead.stage}
                className={`flex-1 rounded-lg py-2 text-xs font-medium transition-colors ${
                  current
                    ? 'bg-indigo-600 text-white'
                    : 'border border-white/10 bg-white/5 text-slate-400 hover:bg-white/8 hover:text-slate-200'
                }`}
              >
                {cfg.label}
              </button>
            );
          })}
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          {/* Info */}
          <div className="space-y-4 lg:col-span-1">
            <div className="rounded-xl border border-white/10 bg-white/5 p-5">
              <h2 className="mb-4 text-sm font-semibold text-slate-300">Detalles</h2>
              <div className="space-y-3">
                {lead.estimatedValue && (
                  <div className="flex items-center gap-2 text-sm">
                    <DollarSign size={14} className="text-slate-400" />
                    <span className="text-emerald-400 font-medium">
                      ${Number(lead.estimatedValue).toLocaleString('es-CO')}
                    </span>
                  </div>
                )}
                {lead.score !== null && lead.score !== undefined && (
                  <div className="flex items-center gap-2 text-sm">
                    <Target size={14} className="text-slate-400" />
                    <div className="flex flex-1 items-center gap-2">
                      <div className="h-1.5 flex-1 rounded-full bg-white/10">
                        <div className="h-1.5 rounded-full bg-indigo-500" style={{ width: `${lead.score}%` }} />
                      </div>
                      <span className="text-slate-300">{lead.score}/100</span>
                    </div>
                  </div>
                )}
                {lead.expectedCloseDate && (
                  <div className="flex items-center gap-2 text-sm">
                    <Clock size={14} className="text-slate-400" />
                    <span className="text-slate-300">
                      Cierre: {format(new Date(lead.expectedCloseDate), "d 'de' MMM yyyy", { locale: es })}
                    </span>
                  </div>
                )}
              </div>
            </div>

            {lead.notes && (
              <div className="rounded-xl border border-white/10 bg-white/5 p-5">
                <h2 className="mb-2 text-sm font-semibold text-slate-300">Notas</h2>
                <p className="text-sm text-slate-400">{lead.notes}</p>
              </div>
            )}

            {lead.lostReason && (
              <div className="rounded-xl border border-red-500/20 bg-red-500/5 p-5">
                <h2 className="mb-2 text-sm font-semibold text-red-400">Motivo de pérdida</h2>
                <p className="text-sm text-slate-300">{lead.lostReason}</p>
              </div>
            )}
          </div>

          {/* Actividades */}
          <div className="lg:col-span-2">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-slate-300">Actividades ({activities.length})</h2>
              <button
                onClick={() => setActOpen(true)}
                className="flex items-center gap-1.5 rounded-lg bg-indigo-600/20 px-3 py-1.5 text-xs font-medium text-indigo-400 transition-colors hover:bg-indigo-600/30"
              >
                <Clock size={12} />
                Agregar
              </button>
            </div>

            <div className="mt-4 space-y-3">
              {activities.length === 0 && (
                <div className="rounded-xl border border-white/10 bg-white/5 p-6 text-center text-sm text-slate-400">
                  Sin actividades registradas
                </div>
              )}
              {activities.map((act: Activity) => (
                <div key={act.id} className="rounded-xl border border-white/10 bg-white/5 p-3">
                  <div className="flex items-start justify-between">
                    <div>
                      <p className="text-sm font-medium text-white">{act.title}</p>
                      <p className="text-xs text-slate-400">
                        {ACTIVITY_TYPE_LABELS[act.type] ?? act.type}
                        {act.scheduledAt && ` · ${format(new Date(act.scheduledAt), "d MMM yyyy HH:mm", { locale: es })}`}
                      </p>
                      {act.description && <p className="mt-1 text-xs text-slate-300">{act.description}</p>}
                    </div>
                    {act.completedAt && (
                      <Badge variant="success">Completada</Badge>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Modal cambio de etapa */}
        <Modal open={stageOpen} onClose={() => setStageOpen(false)} title="Cambiar etapa">
          <div className="space-y-4">
            <p className="text-sm text-slate-400">
              Mover a <strong className="text-white">{STAGE_CONFIG[selectedStage]?.label}</strong>
            </p>
            {selectedStage === 'LOST' && (
              <FormField
                as="textarea"
                label="Motivo de pérdida"
                value={lostReason}
                onChange={(e) => setLostReason(e.target.value)}
                placeholder="¿Por qué se perdió este lead?"
              />
            )}
            <div className="flex justify-end gap-3">
              <button onClick={() => setStageOpen(false)} className="rounded-xl border border-white/10 px-4 py-2 text-sm text-slate-300 hover:bg-white/5">
                Cancelar
              </button>
              <button
                onClick={handleStageChange}
                disabled={updateStage.isPending}
                className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-60"
              >
                {updateStage.isPending ? 'Guardando...' : 'Confirmar'}
              </button>
            </div>
          </div>
        </Modal>

        {/* Modal actividad */}
        <Modal open={actOpen} onClose={() => setActOpen(false)} title="Nueva actividad">
          <form onSubmit={handleActivitySubmit} className="space-y-4">
            <FormField as="select" label="Tipo" value={actForm.type} onChange={(e) => setAct('type', e.target.value)}>
              {Object.entries(ACTIVITY_TYPE_LABELS).map(([k, v]) => (
                <option key={k} value={k}>{v}</option>
              ))}
            </FormField>
            <FormField label="Título" required value={actForm.title} onChange={(e) => setAct('title', e.target.value)} placeholder="Llamada de seguimiento" />
            <FormField as="textarea" label="Descripción" value={actForm.description} onChange={(e) => setAct('description', e.target.value)} />
            <FormField label="Fecha programada" type="datetime-local" value={actForm.scheduledAt} onChange={(e) => setAct('scheduledAt', e.target.value)} />
            <div className="flex justify-end gap-3 pt-2">
              <button type="button" onClick={() => setActOpen(false)} className="rounded-xl border border-white/10 px-4 py-2 text-sm text-slate-300 hover:bg-white/5">
                Cancelar
              </button>
              <button
                type="submit"
                disabled={createActivity.isPending}
                className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-60"
              >
                {createActivity.isPending ? 'Guardando...' : 'Crear'}
              </button>
            </div>
          </form>
        </Modal>
      </div>
    </ModuleGate>
  );
}
