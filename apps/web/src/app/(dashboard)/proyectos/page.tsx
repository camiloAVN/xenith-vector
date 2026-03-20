'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  Plus, FolderKanban, Calendar, Users,
  AlertTriangle, CheckCircle2, Clock, Pause, XCircle, Filter,
  TrendingUp,
} from 'lucide-react';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { ModuleGate } from '@/components/module-gate';
import { useProjects, useProjectStats, useCreateProject } from '@/modules/projects/hooks/use-projects';
import { useAuth } from '@/providers/auth-provider';
import { apiGet } from '@/lib/api-client';
import { useQuery } from '@tanstack/react-query';
import type { Project } from '@xenith/shared-types';

// ─── Status helpers ───────────────────────────────────────────────────────────

const STATUS_CONFIG = {
  PLANNING:    { label: 'Planificación', color: '#6366f1', bg: 'bg-indigo-500/20', text: 'text-indigo-300', icon: Clock },
  IN_PROGRESS: { label: 'En progreso',  color: '#10b981', bg: 'bg-emerald-500/20', text: 'text-emerald-300', icon: TrendingUp },
  ON_HOLD:     { label: 'En pausa',     color: '#f59e0b', bg: 'bg-amber-500/20',   text: 'text-amber-300',  icon: Pause },
  COMPLETED:   { label: 'Completado',   color: '#22c55e', bg: 'bg-green-500/20',   text: 'text-green-300',  icon: CheckCircle2 },
  CANCELLED:   { label: 'Cancelado',    color: '#ef4444', bg: 'bg-red-500/20',     text: 'text-red-300',    icon: XCircle },
};

const PRIORITY_CONFIG = {
  LOW:      { label: 'Baja',     dot: 'bg-slate-400' },
  MEDIUM:   { label: 'Media',    dot: 'bg-blue-400' },
  HIGH:     { label: 'Alta',     dot: 'bg-amber-400' },
  CRITICAL: { label: 'Crítica',  dot: 'bg-red-400' },
};

function StatusBadge({ status }: { status: string }) {
  const cfg = STATUS_CONFIG[status as keyof typeof STATUS_CONFIG];
  if (!cfg) return null;
  const Icon = cfg.icon;
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium ${cfg.bg} ${cfg.text}`}>
      <Icon size={11} />
      {cfg.label}
    </span>
  );
}

// ─── Create Project Modal ─────────────────────────────────────────────────────

function CreateProjectModal({ onClose }: { onClose: () => void }) {
  const { user } = useAuth();
  const createProject = useCreateProject();
  const { data: tenantUsers = [] } = useQuery<{ id: string; firstName: string; lastName: string; email: string }[]>({
    queryKey: ['tenant-users-simple'],
    queryFn: () => apiGet('/users'),
  });

  const [form, setForm] = useState({
    title: '',
    description: '',
    status: 'PLANNING',
    priority: 'MEDIUM',
    budget: '',
    startDate: '',
    dueDate: '',
    color: '#6366f1',
    notes: '',
    managerId: user?.sub ?? '',
    memberIds: [] as string[],
    tags: '',
  });

  const set = (field: string) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
    setForm((f) => ({ ...f, [field]: e.target.value }));

  const toggleMember = (id: string) => {
    setForm((f) => ({
      ...f,
      memberIds: f.memberIds.includes(id) ? f.memberIds.filter((m) => m !== id) : [...f.memberIds, id],
    }));
  };

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    await createProject.mutateAsync({
      title: form.title,
      description: form.description || undefined,
      status: form.status,
      priority: form.priority,
      budget: form.budget ? parseFloat(form.budget) : undefined,
      startDate: form.startDate || undefined,
      dueDate: form.dueDate || undefined,
      color: form.color,
      notes: form.notes || undefined,
      managerId: form.managerId,
      memberIds: form.memberIds,
      tags: form.tags ? form.tags.split(',').map((t) => t.trim()).filter(Boolean) : [],
    });
    onClose();
  }

  const inputClass = 'w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-sm text-white placeholder-slate-500 outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500/30';
  const labelClass = 'mb-1 block text-xs font-medium text-slate-400 uppercase tracking-wide';

  const COLORS = ['#6366f1','#10b981','#0ea5e9','#f59e0b','#ec4899','#8b5cf6','#ef4444','#14b8a6'];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
      <div className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-2xl border border-white/10 bg-slate-900 shadow-2xl">
        <div className="flex items-center justify-between border-b border-white/10 px-6 py-4">
          <h2 className="text-lg font-bold text-white">Nuevo Proyecto</h2>
          <button onClick={onClose} className="text-slate-400 hover:text-white text-xl leading-none">✕</button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5 px-6 py-5">
          {/* Title */}
          <div>
            <label className={labelClass}>Título del proyecto *</label>
            <input required value={form.title} onChange={set('title')} placeholder="Ej. Campaña publicitaria Q4" className={inputClass} />
          </div>

          {/* Description */}
          <div>
            <label className={labelClass}>Descripción</label>
            <textarea value={form.description} onChange={set('description')} rows={3} placeholder="Describe el objetivo y alcance del proyecto..." className={`${inputClass} resize-none`} />
          </div>

          {/* Status / Priority / Color */}
          <div className="grid grid-cols-3 gap-4">
            <div>
              <label className={labelClass}>Estado</label>
              <select value={form.status} onChange={set('status')} className={inputClass}>
                {Object.entries(STATUS_CONFIG).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
              </select>
            </div>
            <div>
              <label className={labelClass}>Prioridad</label>
              <select value={form.priority} onChange={set('priority')} className={inputClass}>
                {Object.entries(PRIORITY_CONFIG).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
              </select>
            </div>
            <div>
              <label className={labelClass}>Color</label>
              <div className="flex gap-2 flex-wrap mt-1">
                {COLORS.map((c) => (
                  <button key={c} type="button" onClick={() => setForm((f) => ({ ...f, color: c }))}
                    className={`h-6 w-6 rounded-full transition-transform ${form.color === c ? 'scale-125 ring-2 ring-white/50' : ''}`}
                    style={{ background: c }} />
                ))}
              </div>
            </div>
          </div>

          {/* Budget / Dates */}
          <div className="grid grid-cols-3 gap-4">
            <div>
              <label className={labelClass}>Presupuesto</label>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500 text-sm">$</span>
                <input type="number" min="0" step="0.01" value={form.budget} onChange={set('budget')} placeholder="0.00"
                  className={`${inputClass} pl-7`} />
              </div>
            </div>
            <div>
              <label className={labelClass}>Fecha de inicio</label>
              <input type="date" value={form.startDate} onChange={set('startDate')} className={inputClass} />
            </div>
            <div>
              <label className={labelClass}>Fecha límite</label>
              <input type="date" value={form.dueDate} onChange={set('dueDate')} className={inputClass} />
            </div>
          </div>

          {/* Manager */}
          <div>
            <label className={labelClass}>Jefe de proyecto *</label>
            <select required value={form.managerId} onChange={set('managerId')} className={inputClass}>
              <option value="">Seleccionar responsable...</option>
              {tenantUsers.map((u) => (
                <option key={u.id} value={u.id}>{u.firstName} {u.lastName} — {u.email}</option>
              ))}
            </select>
          </div>

          {/* Team members */}
          <div>
            <label className={labelClass}>Equipo de trabajo</label>
            <div className="mt-1 max-h-40 overflow-y-auto rounded-xl border border-white/10 divide-y divide-white/5">
              {tenantUsers.map((u) => (
                <label key={u.id} className="flex cursor-pointer items-center gap-3 px-3 py-2 hover:bg-white/5">
                  <input type="checkbox" checked={form.memberIds.includes(u.id)}
                    onChange={() => toggleMember(u.id)}
                    className="rounded border-white/20 accent-indigo-500" />
                  <div className="flex h-7 w-7 items-center justify-center rounded-full bg-indigo-500/20 text-xs font-bold text-indigo-300">
                    {u.firstName[0]}{u.lastName[0]}
                  </div>
                  <span className="text-sm text-slate-300">{u.firstName} {u.lastName}</span>
                  <span className="ml-auto text-xs text-slate-500">{u.email}</span>
                </label>
              ))}
              {tenantUsers.length === 0 && <p className="px-3 py-3 text-xs text-slate-500">No hay usuarios disponibles</p>}
            </div>
          </div>

          {/* Tags / Notes */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className={labelClass}>Etiquetas (separadas por coma)</label>
              <input value={form.tags} onChange={set('tags')} placeholder="diseño, marketing, urgente" className={inputClass} />
            </div>
            <div>
              <label className={labelClass}>Notas internas</label>
              <input value={form.notes} onChange={set('notes')} placeholder="Información adicional..." className={inputClass} />
            </div>
          </div>

          <div className="flex justify-end gap-3 border-t border-white/10 pt-4">
            <button type="button" onClick={onClose} className="rounded-xl border border-white/10 px-4 py-2 text-sm text-slate-400 hover:text-white">
              Cancelar
            </button>
            <button type="submit" disabled={createProject.isPending}
              className="flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60">
              <Plus size={15} />
              {createProject.isPending ? 'Creando...' : 'Crear proyecto'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ─── Project Card ─────────────────────────────────────────────────────────────

function ProjectCard({ project }: { project: Project }) {
  const router = useRouter();
  const prio = PRIORITY_CONFIG[project.priority as keyof typeof PRIORITY_CONFIG];
  const now = new Date();
  const isOverdue = project.dueDate && new Date(project.dueDate) < now &&
    project.status !== 'COMPLETED' && project.status !== 'CANCELLED';

  const budgetPct = project.budget && project.budgetSpent
    ? Math.min(100, Math.round((Number(project.budgetSpent) / Number(project.budget)) * 100))
    : null;

  return (
    <div
      onClick={() => router.push(`/proyectos/${project.id}`)}
      className="group cursor-pointer rounded-2xl border border-white/10 bg-white/5 p-5 transition-all hover:bg-white/8 hover:border-white/20"
    >
      {/* Color accent + status */}
      <div className="flex items-start justify-between mb-3">
        <div className="flex items-center gap-2">
          <div className="h-3 w-3 rounded-full flex-shrink-0" style={{ background: project.color ?? '#6366f1' }} />
          <StatusBadge status={project.status} />
        </div>
        <div className="flex items-center gap-1.5">
          <span className={`h-2 w-2 rounded-full ${prio?.dot}`} />
          <span className="text-xs text-slate-500">{prio?.label}</span>
        </div>
      </div>

      {/* Title */}
      <h3 className="font-semibold text-white group-hover:text-indigo-300 transition-colors line-clamp-2 mb-1">
        {project.title}
      </h3>
      {project.description && (
        <p className="text-xs text-slate-500 line-clamp-2 mb-3">{project.description}</p>
      )}

      {/* Budget bar */}
      {budgetPct !== null && (
        <div className="mb-3">
          <div className="flex justify-between text-xs text-slate-500 mb-1">
            <span>Presupuesto</span>
            <span className={budgetPct > 90 ? 'text-red-400' : ''}>{budgetPct}%</span>
          </div>
          <div className="h-1.5 rounded-full bg-white/10">
            <div className="h-full rounded-full transition-all"
              style={{ width: `${budgetPct}%`, background: budgetPct > 90 ? '#ef4444' : project.color ?? '#6366f1' }} />
          </div>
        </div>
      )}

      {/* Meta row */}
      <div className="flex items-center justify-between text-xs text-slate-500">
        <div className="flex items-center gap-1.5">
          <Users size={12} />
          <span>{project._count.members} miembro{project._count.members !== 1 ? 's' : ''}</span>
        </div>
        {project.dueDate && (
          <div className={`flex items-center gap-1 ${isOverdue ? 'text-red-400' : ''}`}>
            {isOverdue && <AlertTriangle size={11} />}
            <Calendar size={11} />
            <span>{format(new Date(project.dueDate), 'd MMM yyyy', { locale: es })}</span>
          </div>
        )}
      </div>

      {/* Manager */}
      <div className="mt-3 flex items-center gap-2 border-t border-white/5 pt-3">
        <div className="flex h-6 w-6 items-center justify-center rounded-full bg-indigo-500/20 text-[10px] font-bold text-indigo-300">
          {project.manager.firstName[0]}{project.manager.lastName[0]}
        </div>
        <span className="text-xs text-slate-400">
          {project.manager.firstName} {project.manager.lastName}
        </span>
        {project.tags.length > 0 && (
          <div className="ml-auto flex gap-1">
            {project.tags.slice(0, 2).map((t) => (
              <span key={t} className="rounded-full bg-white/5 px-2 py-0.5 text-[10px] text-slate-400">{t}</span>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

// ─── Stats bar ────────────────────────────────────────────────────────────────

function StatsBar({ stats }: { stats: { total: number; byStatus: Record<string, number>; overdue: number } }) {
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-6">
      {[
        { label: 'Total', value: stats.total, color: 'text-white' },
        { label: 'En progreso', value: stats.byStatus.IN_PROGRESS ?? 0, color: 'text-emerald-400' },
        { label: 'Planificación', value: stats.byStatus.PLANNING ?? 0, color: 'text-indigo-400' },
        { label: 'En pausa', value: stats.byStatus.ON_HOLD ?? 0, color: 'text-amber-400' },
        { label: 'Completados', value: stats.byStatus.COMPLETED ?? 0, color: 'text-green-400' },
        { label: 'Vencidos', value: stats.overdue, color: stats.overdue > 0 ? 'text-red-400' : 'text-slate-500' },
      ].map(({ label, value, color }) => (
        <div key={label} className="rounded-xl border border-white/10 bg-white/5 px-4 py-3">
          <p className={`text-2xl font-black ${color}`}>{value}</p>
          <p className="text-xs text-slate-500 mt-0.5">{label}</p>
        </div>
      ))}
    </div>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function ProyectosPage() {
  const [showModal, setShowModal] = useState(false);
  const [statusFilter, setStatusFilter] = useState('');
  const { data: projects = [], isLoading } = useProjects(statusFilter || undefined);
  const { data: stats } = useProjectStats();

  return (
    <ModuleGate moduleSlug="proyectos">
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <FolderKanban size={24} className="text-indigo-400" />
            <h1 className="text-2xl font-bold text-white">Proyectos</h1>
          </div>
          <div className="flex items-center gap-2">
            <div className="flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/5 px-3 py-2">
              <Filter size={13} className="text-slate-400" />
              <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}
                className="bg-transparent text-sm text-slate-300 outline-none">
                <option value="">Todos los estados</option>
                {Object.entries(STATUS_CONFIG).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
              </select>
            </div>
            <button
              onClick={() => setShowModal(true)}
              className="flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
            >
              <Plus size={15} />
              Nuevo proyecto
            </button>
          </div>
        </div>

        {/* Stats */}
        {stats && <StatsBar stats={stats} />}

        {/* Grid */}
        {isLoading ? (
          <div className="text-slate-400">Cargando proyectos...</div>
        ) : projects.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-white/10 py-16 text-center">
            <FolderKanban size={40} className="mx-auto mb-3 text-slate-600" />
            <p className="text-slate-400 font-medium">No hay proyectos aún</p>
            <p className="text-sm text-slate-600 mt-1">Crea tu primer proyecto para comenzar</p>
            <button onClick={() => setShowModal(true)}
              className="mt-4 flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 mx-auto">
              <Plus size={14} /> Crear proyecto
            </button>
          </div>
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {projects.map((p) => <ProjectCard key={p.id} project={p} />)}
          </div>
        )}
      </div>

      {showModal && <CreateProjectModal onClose={() => setShowModal(false)} />}
    </ModuleGate>
  );
}
