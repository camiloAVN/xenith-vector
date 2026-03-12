'use client';

import { use } from 'react';
import Link from 'next/link';
import { ArrowLeft, Mail, Phone, Building2, Tag, CheckCircle2, Clock } from 'lucide-react';
import { useContact } from '@/modules/crm/hooks/use-contacts';
import { useActivities, useCreateActivity, useCompleteActivity } from '@/modules/crm/hooks/use-activities';
import { Badge } from '@/components/ui/badge';
import { Modal } from '@/components/ui/modal';
import { FormField } from '@/components/ui/form-field';
import { ModuleGate } from '@/components/module-gate';
import { useState } from 'react';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import type { Activity, Contact } from '@xenith/shared-types';

const ACTIVITY_TYPE_LABELS: Record<string, string> = {
  CALL: 'Llamada',
  EMAIL: 'Email',
  MEETING: 'Reunión',
  NOTE: 'Nota',
  TASK: 'Tarea',
  FOLLOW_UP: 'Seguimiento',
};

const ACTIVITY_ICONS: Record<string, React.ComponentType<{ size?: number; className?: string }>> = {
  CALL: Phone,
  EMAIL: Mail,
  MEETING: Building2,
};

function ActivityItem({ activity }: { activity: Activity }) {
  const complete = useCompleteActivity(activity.id, { contactId: activity.contactId ?? undefined });
  const Icon = ACTIVITY_ICONS[activity.type] ?? Tag;

  return (
    <div className="flex gap-3">
      <div className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full bg-indigo-500/15 text-indigo-400">
        <Icon size={14} />
      </div>
      <div className="flex-1 rounded-xl border border-white/10 bg-white/5 p-3">
        <div className="flex items-start justify-between gap-2">
          <div>
            <p className="text-sm font-medium text-white">{activity.title}</p>
            <p className="text-xs text-slate-400">
              {ACTIVITY_TYPE_LABELS[activity.type] ?? activity.type}
              {activity.scheduledAt &&
                ` · ${format(new Date(activity.scheduledAt), "d MMM yyyy 'a las' HH:mm", { locale: es })}`}
            </p>
            {activity.description && <p className="mt-1 text-xs text-slate-300">{activity.description}</p>}
          </div>
          {!activity.completedAt && (
            <button
              onClick={() => complete.mutateAsync()}
              className="flex items-center gap-1 rounded-lg border border-emerald-500/30 px-2 py-1 text-xs text-emerald-400 transition-colors hover:bg-emerald-500/10"
            >
              <CheckCircle2 size={12} />
              Completar
            </button>
          )}
          {activity.completedAt && (
            <span className="flex items-center gap-1 text-xs text-emerald-400">
              <CheckCircle2 size={12} />
              Completada
            </span>
          )}
        </div>
      </div>
    </div>
  );
}

export default function ContactDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { data: contact, isLoading } = useContact(id);
  const { data: activitiesData } = useActivities({ contactId: id });
  const activities = activitiesData?.data ?? [];

  const [actOpen, setActOpen] = useState(false);
  const [actForm, setActForm] = useState({ type: 'CALL', title: '', description: '', scheduledAt: '' });
  const createActivity = useCreateActivity({ contactId: id });

  function setAct(field: string, value: string) {
    setActForm((f) => ({ ...f, [field]: value }));
  }

  async function handleActivitySubmit(e: React.FormEvent) {
    e.preventDefault();
    await createActivity.mutateAsync({ ...actForm, contactId: id });
    setActOpen(false);
    setActForm({ type: 'CALL', title: '', description: '', scheduledAt: '' });
  }

  if (isLoading) {
    return (
      <div className="space-y-4">
        {[1, 2, 3].map((i) => (
          <div key={i} className="h-24 animate-pulse rounded-xl bg-white/5" />
        ))}
      </div>
    );
  }

  if (!contact) {
    return (
      <div className="rounded-xl border border-white/10 bg-white/5 p-8 text-center text-slate-400">
        Contacto no encontrado
      </div>
    );
  }

  return (
    <ModuleGate moduleSlug="crm">
      <div className="space-y-6">
        <div className="flex items-center gap-4">
          <Link href="/contacts" className="rounded-lg p-2 text-slate-400 transition-colors hover:bg-white/5 hover:text-white">
            <ArrowLeft size={18} />
          </Link>
          <div>
            <h1 className="text-2xl font-bold text-white">
              {contact.firstName} {contact.lastName}
            </h1>
            <p className="text-sm text-slate-400">{contact.position ?? 'Sin cargo'}</p>
          </div>
          <div className="ml-auto">
            <Badge variant={contact.isActive ? 'success' : 'danger'}>
              {contact.isActive ? 'Activo' : 'Inactivo'}
            </Badge>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          {/* Info */}
          <div className="space-y-4 lg:col-span-1">
            <div className="rounded-xl border border-white/10 bg-white/5 p-5">
              <h2 className="mb-4 text-sm font-semibold text-slate-300">Información de contacto</h2>
              <div className="space-y-3">
                {contact.email && (
                  <div className="flex items-center gap-2 text-sm">
                    <Mail size={14} className="text-slate-400" />
                    <a href={`mailto:${contact.email}`} className="text-indigo-400 hover:underline">
                      {contact.email}
                    </a>
                  </div>
                )}
                {contact.phone && (
                  <div className="flex items-center gap-2 text-sm">
                    <Phone size={14} className="text-slate-400" />
                    <span className="text-slate-200">{contact.phone}</span>
                  </div>
                )}
                {(contact as Contact & { company?: { id: string; name: string } }).company && (
                  <div className="flex items-center gap-2 text-sm">
                    <Building2 size={14} className="text-slate-400" />
                    <Link
                      href={`/contacts/companies`}
                      className="text-indigo-400 hover:underline"
                    >
                      {(contact as Contact & { company?: { name: string } }).company?.name}
                    </Link>
                  </div>
                )}
                {contact.tags && contact.tags.length > 0 && (
                  <div className="flex flex-wrap gap-1 pt-1">
                    {contact.tags.map((tag) => (
                      <Badge key={tag} variant="slate">{tag}</Badge>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {contact.notes && (
              <div className="rounded-xl border border-white/10 bg-white/5 p-5">
                <h2 className="mb-2 text-sm font-semibold text-slate-300">Notas</h2>
                <p className="text-sm text-slate-400">{contact.notes}</p>
              </div>
            )}
          </div>

          {/* Actividades */}
          <div className="lg:col-span-2">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-slate-300">
                Actividades ({activities.length})
              </h2>
              <button
                onClick={() => setActOpen(true)}
                className="flex items-center gap-1.5 rounded-lg bg-indigo-600/20 px-3 py-1.5 text-xs font-medium text-indigo-400 transition-colors hover:bg-indigo-600/30"
              >
                <Clock size={12} />
                Agregar actividad
              </button>
            </div>

            <div className="mt-4 space-y-3">
              {activities.length === 0 && (
                <div className="rounded-xl border border-white/10 bg-white/5 p-6 text-center text-sm text-slate-400">
                  Sin actividades registradas
                </div>
              )}
              {activities.map((act) => (
                <ActivityItem key={act.id} activity={act} />
              ))}
            </div>
          </div>
        </div>

        <Modal open={actOpen} onClose={() => setActOpen(false)} title="Nueva actividad">
          <form onSubmit={handleActivitySubmit} className="space-y-4">
            <FormField as="select" label="Tipo" value={actForm.type} onChange={(e) => setAct('type', e.target.value)}>
              {Object.entries(ACTIVITY_TYPE_LABELS).map(([k, v]) => (
                <option key={k} value={k}>{v}</option>
              ))}
            </FormField>
            <FormField label="Título" required value={actForm.title} onChange={(e) => setAct('title', e.target.value)} placeholder="Llamada de seguimiento" />
            <FormField as="textarea" label="Descripción" value={actForm.description} onChange={(e) => setAct('description', e.target.value)} placeholder="Detalles de la actividad..." />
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
