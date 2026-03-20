'use client';

import { useState, use } from 'react';
import { useRouter } from 'next/navigation';
import {
  ChevronLeft, Calendar, DollarSign, Users, Tag,
  Edit3, Trash2, UserPlus, UserMinus, AlertTriangle, CheckCircle2,
  Clock, TrendingUp, Pause, XCircle, Save, Columns, BarChart2,
  List, Info, Plus,
} from 'lucide-react';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { ModuleGate } from '@/components/module-gate';
import {
  useProject, useUpdateProject, useDeleteProject,
  useAddMember, useRemoveMember,
} from '@/modules/projects/hooks/use-projects';
import { useProjectTasks } from '@/modules/projects/hooks/use-project-tasks';
import { ProjectKanban, CreateTaskModal, TaskEditModal } from '@/modules/projects/components/project-kanban';
import { ProjectGantt } from '@/modules/projects/components/project-gantt';
import { useAuth } from '@/providers/auth-provider';
import { apiGet } from '@/lib/api-client';
import { useQuery } from '@tanstack/react-query';
import type { Project, ProjectTask } from '@xenith/shared-types';

// ─── Config ──────────────────────────────────────────────────────────────────

const STATUS_CONFIG = {
  PLANNING:    { label: 'Planificación', color: '#6366f1', bg: 'bg-indigo-500/20', text: 'text-indigo-300', icon: Clock },
  IN_PROGRESS: { label: 'En progreso',  color: '#10b981', bg: 'bg-emerald-500/20', text: 'text-emerald-300', icon: TrendingUp },
  ON_HOLD:     { label: 'En pausa',     color: '#f59e0b', bg: 'bg-amber-500/20',   text: 'text-amber-300',  icon: Pause },
  COMPLETED:   { label: 'Completado',   color: '#22c55e', bg: 'bg-green-500/20',   text: 'text-green-300',  icon: CheckCircle2 },
  CANCELLED:   { label: 'Cancelado',    color: '#ef4444', bg: 'bg-red-500/20',     text: 'text-red-300',    icon: XCircle },
};

const PRIORITY_CONFIG = {
  LOW:      { label: 'Baja',    color: 'text-slate-400' },
  MEDIUM:   { label: 'Media',   color: 'text-blue-400' },
  HIGH:     { label: 'Alta',    color: 'text-amber-400' },
  CRITICAL: { label: 'Crítica', color: 'text-red-400' },
};

const TASK_STATUS_LABEL: Record<string, string> = {
  BACKLOG: 'Pendiente', TODO: 'Por hacer', IN_PROGRESS: 'En progreso',
  IN_REVIEW: 'En revisión', DONE: 'Completado',
};

const TASK_STATUS_COLORS: Record<string, string> = {
  BACKLOG: 'bg-slate-500/20 text-slate-300', TODO: 'bg-blue-500/20 text-blue-300',
  IN_PROGRESS: 'bg-amber-500/20 text-amber-300', IN_REVIEW: 'bg-purple-500/20 text-purple-300',
  DONE: 'bg-green-500/20 text-green-300',
};

type Tab = 'overview' | 'kanban' | 'gantt' | 'tasks';

function StatusBadge({ status }: { status: string }) {
  const cfg = STATUS_CONFIG[status as keyof typeof STATUS_CONFIG];
  if (!cfg) return null;
  const Icon = cfg.icon;
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold ${cfg.bg} ${cfg.text}`}>
      <Icon size={12} />{cfg.label}
    </span>
  );
}

function formatCurrency(val: number | null) {
  if (val === null) return '—';
  return new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN', maximumFractionDigits: 0 }).format(Number(val));
}

const inputClass = 'w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-sm text-white placeholder-slate-500 outline-none focus:border-indigo-500';
const labelClass = 'mb-1 block text-xs font-medium text-slate-400 uppercase tracking-wide';

// ─── Task List Tab ────────────────────────────────────────────────────────────

function TaskListTab({ tasks, projectId, members, projectColor }: {
  tasks: ProjectTask[];
  projectId: string;
  members: { id: string; firstName: string; lastName: string }[];
  projectColor: string | null;
}) {
  const now = new Date();
  const [filter, setFilter] = useState('');
  const [showCreate, setShowCreate] = useState(false);
  const [editingTask, setEditingTask] = useState<ProjectTask | null>(null);

  const filtered = filter
    ? tasks.filter((t) => t.status === filter)
    : tasks;

  const statuses = ['BACKLOG', 'TODO', 'IN_PROGRESS', 'IN_REVIEW', 'DONE'];

  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => setFilter('')}
            className={`rounded-full px-3 py-1 text-xs font-medium transition-colors ${!filter ? 'bg-indigo-500/20 text-indigo-300' : 'text-slate-400 hover:text-slate-200'}`}
          >
            Todas ({tasks.length})
          </button>
          {statuses.map((s) => {
            const count = tasks.filter((t) => t.status === s).length;
            if (count === 0) return null;
            return (
              <button
                key={s}
                onClick={() => setFilter(s === filter ? '' : s)}
                className={`rounded-full px-3 py-1 text-xs font-medium transition-colors ${filter === s ? TASK_STATUS_COLORS[s] : 'text-slate-400 hover:text-slate-200'}`}
              >
                {TASK_STATUS_LABEL[s]} ({count})
              </button>
            );
          })}
        </div>
        <button
          onClick={() => setShowCreate(true)}
          className="flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
        >
          <Plus size={15} /> Nueva tarea
        </button>
      </div>

      {/* Task rows */}
      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-white/10 py-12 text-center space-y-3">
          <p className="text-slate-500 text-sm">No hay tareas{filter ? ' en esta categoría' : ' en este proyecto'}</p>
          {!filter && (
            <button
              onClick={() => setShowCreate(true)}
              className="inline-flex items-center gap-2 rounded-xl border border-indigo-500/30 px-4 py-2 text-sm text-indigo-400 hover:border-indigo-500/60"
            >
              <Plus size={14} /> Crear primera tarea
            </button>
          )}
        </div>
      ) : (
        <div className="space-y-2">
          {filtered.map((task) => {
            const isOverdue = task.dueDate && new Date(task.dueDate) < now && task.status !== 'DONE';
            return (
              <div
                key={task.id}
                onClick={() => setEditingTask(task)}
                className="flex cursor-pointer items-center gap-4 rounded-xl border border-white/8 bg-white/3 px-4 py-3 hover:bg-white/6 hover:border-white/15 transition-all"
              >
                <div className="h-2 w-2 rounded-full flex-shrink-0" style={{ background: projectColor ?? '#6366f1' }} />
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium text-white truncate">{task.title}</p>
                  {task.description && <p className="text-xs text-slate-500 truncate">{task.description}</p>}
                </div>
                <span className={`hidden sm:inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-medium ${TASK_STATUS_COLORS[task.status]}`}>
                  {TASK_STATUS_LABEL[task.status]}
                </span>
                {task.assignee ? (
                  <div
                    className="hidden md:flex h-7 w-7 items-center justify-center rounded-full bg-indigo-500/20 text-[11px] font-bold text-indigo-300 flex-shrink-0"
                    title={`${task.assignee.firstName} ${task.assignee.lastName}`}
                  >
                    {task.assignee.firstName[0]}{task.assignee.lastName[0]}
                  </div>
                ) : (
                  <div className="hidden md:flex h-7 w-7 items-center justify-center rounded-full border border-dashed border-slate-700 flex-shrink-0">
                    <span className="text-[10px] text-slate-600">—</span>
                  </div>
                )}
                {task.dueDate && (
                  <div className={`hidden lg:flex items-center gap-1 text-xs ${isOverdue ? 'text-red-400' : 'text-slate-500'}`}>
                    {isOverdue && <AlertTriangle size={11} />}
                    <Calendar size={11} />
                    {format(new Date(task.dueDate), 'd MMM', { locale: es })}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {showCreate && (
        <CreateTaskModal projectId={projectId} members={members} onClose={() => setShowCreate(false)} />
      )}
      {editingTask && (
        <TaskEditModal task={editingTask} projectId={projectId} members={members} onClose={() => setEditingTask(null)} />
      )}
    </div>
  );
}

// ─── Overview Tab ─────────────────────────────────────────────────────────────

function OverviewTab({ project, canEdit, editing, editForm, setEditForm,
  showAddMember, setShowAddMember, tenantUsers, addMember, removeMember }: {
  project: Project;
  canEdit: boolean;
  editing: boolean;
  editForm: Record<string, string>;
  setEditForm: (f: (prev: Record<string, string>) => Record<string, string>) => void;
  showAddMember: boolean;
  setShowAddMember: (v: boolean) => void;
  tenantUsers: { id: string; firstName: string; lastName: string; email: string }[];
  addMember: { mutate: (d: any) => void };
  removeMember: { mutate: (id: string) => void };
}) {
  const now = new Date();
  const isOverdue = project.dueDate && new Date(project.dueDate) < now &&
    project.status !== 'COMPLETED' && project.status !== 'CANCELLED';
  const budgetPct = project.budget && project.budgetSpent
    ? Math.min(100, Math.round((Number(project.budgetSpent) / Number(project.budget)) * 100))
    : null;
  const memberUserIds = new Set(project.members.map((m) => m.userId));
  const availableToAdd = tenantUsers.filter((u) => !memberUserIds.has(u.id));
  const COLORS = ['#6366f1','#10b981','#0ea5e9','#f59e0b','#ec4899','#8b5cf6','#ef4444','#14b8a6'];

  return (
    <div className="space-y-6">
      <div className="grid gap-6 lg:grid-cols-3">
        {/* Main info */}
        <div className="space-y-5 lg:col-span-2">
          <div className="rounded-2xl border border-white/10 bg-white/5 p-6">
            {editing ? (
              <div className="space-y-4">
                <div>
                  <label className={labelClass}>Título *</label>
                  <input value={editForm.title} onChange={(e) => setEditForm((f) => ({ ...f, title: e.target.value }))} className={inputClass} />
                </div>
                <div>
                  <label className={labelClass}>Descripción</label>
                  <textarea value={editForm.description} onChange={(e) => setEditForm((f) => ({ ...f, description: e.target.value }))} rows={3} className={`${inputClass} resize-none`} />
                </div>
                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <label className={labelClass}>Estado</label>
                    <select value={editForm.status} onChange={(e) => setEditForm((f) => ({ ...f, status: e.target.value }))} className={inputClass}>
                      {Object.entries(STATUS_CONFIG).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className={labelClass}>Prioridad</label>
                    <select value={editForm.priority} onChange={(e) => setEditForm((f) => ({ ...f, priority: e.target.value }))} className={inputClass}>
                      {Object.entries(PRIORITY_CONFIG).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className={labelClass}>Color</label>
                    <div className="flex gap-2 flex-wrap mt-1">
                      {COLORS.map((c) => (
                        <button key={c} type="button" onClick={() => setEditForm((f) => ({ ...f, color: c }))}
                          className={`h-6 w-6 rounded-full transition-transform ${editForm.color === c ? 'scale-125 ring-2 ring-white/50' : ''}`}
                          style={{ background: c }} />
                      ))}
                    </div>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className={labelClass}>Fecha de inicio</label>
                    <input type="date" value={editForm.startDate} onChange={(e) => setEditForm((f) => ({ ...f, startDate: e.target.value }))} className={inputClass} />
                  </div>
                  <div>
                    <label className={labelClass}>Fecha límite</label>
                    <input type="date" value={editForm.dueDate} onChange={(e) => setEditForm((f) => ({ ...f, dueDate: e.target.value }))} className={inputClass} />
                  </div>
                </div>
                <div>
                  <label className={labelClass}>Jefe de proyecto</label>
                  <select value={editForm.managerId} onChange={(e) => setEditForm((f) => ({ ...f, managerId: e.target.value }))} className={inputClass}>
                    {tenantUsers.map((u) => (
                      <option key={u.id} value={u.id}>{u.firstName} {u.lastName}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className={labelClass}>Notas</label>
                  <textarea value={editForm.notes} onChange={(e) => setEditForm((f) => ({ ...f, notes: e.target.value }))} rows={2} className={`${inputClass} resize-none`} />
                </div>
              </div>
            ) : (
              <>
                <div className="flex items-start gap-3 mb-4">
                  <div className="h-4 w-4 rounded-full mt-1 flex-shrink-0" style={{ background: project.color ?? '#6366f1' }} />
                  <div className="flex-1 min-w-0">
                    <h1 className="text-2xl font-bold text-white">{project.title}</h1>
                    {project.description && <p className="mt-1 text-slate-400 leading-relaxed">{project.description}</p>}
                  </div>
                </div>
                <div className="flex flex-wrap gap-2 mb-4">
                  <StatusBadge status={project.status} />
                  <span className={`text-xs font-medium ${PRIORITY_CONFIG[project.priority as keyof typeof PRIORITY_CONFIG]?.color}`}>
                    Prioridad: {PRIORITY_CONFIG[project.priority as keyof typeof PRIORITY_CONFIG]?.label}
                  </span>
                  {isOverdue && (
                    <span className="inline-flex items-center gap-1 text-xs text-red-400">
                      <AlertTriangle size={11} /> Vencido
                    </span>
                  )}
                </div>
                {project.tags.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 mb-4">
                    <Tag size={13} className="text-slate-500 mt-0.5" />
                    {project.tags.map((t) => (
                      <span key={t} className="rounded-full bg-white/5 px-2.5 py-0.5 text-xs text-slate-400">{t}</span>
                    ))}
                  </div>
                )}
                {project.notes && (
                  <div className="rounded-xl border border-white/5 bg-white/3 px-4 py-3">
                    <p className="text-xs font-medium text-slate-500 uppercase tracking-wide mb-1">Notas</p>
                    <p className="text-sm text-slate-300">{project.notes}</p>
                  </div>
                )}
              </>
            )}
          </div>
        </div>

        {/* Sidebar */}
        <div className="space-y-5">
          <div className="rounded-2xl border border-white/10 bg-white/5 p-5">
            <p className="text-xs font-medium text-slate-400 uppercase tracking-wide mb-3 flex items-center gap-1.5">
              <DollarSign size={13} /> Presupuesto
            </p>
            {editing ? (
              <div className="space-y-3">
                <div>
                  <label className="text-xs text-slate-500 mb-1 block">Total</label>
                  <input type="number" min="0" value={editForm.budget}
                    onChange={(e) => setEditForm((f) => ({ ...f, budget: e.target.value }))}
                    placeholder="0.00" className={inputClass} />
                </div>
                <div>
                  <label className="text-xs text-slate-500 mb-1 block">Gastado</label>
                  <input type="number" min="0" value={editForm.budgetSpent}
                    onChange={(e) => setEditForm((f) => ({ ...f, budgetSpent: e.target.value }))}
                    placeholder="0.00" className={inputClass} />
                </div>
              </div>
            ) : (
              <>
                <div className="flex justify-between text-sm mb-2">
                  <span className="text-slate-400">Total</span>
                  <span className="font-semibold text-white">{formatCurrency(project.budget)}</span>
                </div>
                <div className="flex justify-between text-sm mb-3">
                  <span className="text-slate-400">Gastado</span>
                  <span className={`font-semibold ${budgetPct !== null && budgetPct > 90 ? 'text-red-400' : 'text-white'}`}>
                    {formatCurrency(project.budgetSpent)}
                  </span>
                </div>
                {budgetPct !== null && (
                  <div>
                    <div className="h-2 rounded-full bg-white/10">
                      <div className="h-full rounded-full transition-all"
                        style={{ width: `${budgetPct}%`, background: budgetPct > 90 ? '#ef4444' : project.color ?? '#6366f1' }} />
                    </div>
                    <p className={`text-xs mt-1 ${budgetPct > 90 ? 'text-red-400' : 'text-slate-500'}`}>{budgetPct}% utilizado</p>
                  </div>
                )}
              </>
            )}
          </div>

          <div className="rounded-2xl border border-white/10 bg-white/5 p-5">
            <p className="text-xs font-medium text-slate-400 uppercase tracking-wide mb-3 flex items-center gap-1.5">
              <Calendar size={13} /> Fechas
            </p>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-slate-400">Inicio</span>
                <span className="text-white">{project.startDate ? format(new Date(project.startDate), 'd MMM yyyy', { locale: es }) : '—'}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Límite</span>
                <span className={`${isOverdue ? 'text-red-400 font-semibold' : 'text-white'}`}>
                  {project.dueDate ? format(new Date(project.dueDate), 'd MMM yyyy', { locale: es }) : '—'}
                </span>
              </div>
              {project.completedAt && (
                <div className="flex justify-between">
                  <span className="text-slate-400">Completado</span>
                  <span className="text-green-400">{format(new Date(project.completedAt), 'd MMM yyyy', { locale: es })}</span>
                </div>
              )}
              <div className="flex justify-between">
                <span className="text-slate-400">Creado</span>
                <span className="text-slate-500 text-xs">{format(new Date(project.createdAt), 'd MMM yyyy', { locale: es })}</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Team */}
      <div className="rounded-2xl border border-white/10 bg-white/5 p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-semibold text-white flex items-center gap-2">
            <Users size={16} className="text-indigo-400" />
            Equipo del proyecto
            <span className="rounded-full bg-white/10 px-2 py-0.5 text-xs text-slate-400">{project.members.length}</span>
          </h2>
          {canEdit && (
            <button onClick={() => setShowAddMember(!showAddMember)}
              className="flex items-center gap-1.5 rounded-xl border border-white/10 px-3 py-1.5 text-xs text-slate-300 hover:text-white hover:border-indigo-500">
              <UserPlus size={13} /> Agregar miembro
            </button>
          )}
        </div>

        {showAddMember && availableToAdd.length > 0 && (
          <div className="mb-4 rounded-xl border border-indigo-500/20 bg-indigo-500/5 p-3">
            <p className="text-xs text-indigo-300 mb-2 font-medium">Selecciona un usuario para agregar:</p>
            <div className="space-y-1 max-h-40 overflow-y-auto">
              {availableToAdd.map((u) => (
                <button key={u.id} onClick={() => { addMember.mutate({ userId: u.id }); setShowAddMember(false); }}
                  className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left hover:bg-white/5">
                  <div className="flex h-7 w-7 items-center justify-center rounded-full bg-slate-700 text-xs font-bold text-white">
                    {u.firstName[0]}{u.lastName[0]}
                  </div>
                  <div>
                    <p className="text-sm text-white">{u.firstName} {u.lastName}</p>
                    <p className="text-xs text-slate-500">{u.email}</p>
                  </div>
                </button>
              ))}
            </div>
          </div>
        )}

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {project.members.map((m) => {
            const isProjectManager = m.userId === project.managerId;
            return (
              <div key={m.id} className="flex items-center gap-3 rounded-xl border border-white/5 bg-white/3 px-4 py-3">
                <div className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-full text-sm font-bold text-white"
                  style={{ background: project.color ?? '#6366f1' }}>
                  {m.user.firstName[0]}{m.user.lastName[0]}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium text-white truncate">{m.user.firstName} {m.user.lastName}</p>
                  <p className="text-xs text-slate-500 truncate">{m.user.email}</p>
                  <span className={`text-[10px] font-semibold ${isProjectManager ? 'text-indigo-400' : 'text-slate-500'}`}>
                    {isProjectManager ? 'Jefe de proyecto' : 'Miembro'}
                  </span>
                </div>
                {canEdit && !isProjectManager && (
                  <button onClick={() => removeMember.mutate(m.userId)}
                    className="flex-shrink-0 rounded-lg p-1 text-slate-600 hover:text-red-400 hover:bg-red-400/10">
                    <UserMinus size={14} />
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function ProjectDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const router = useRouter();
  const { user } = useAuth();
  const { data: project, isLoading } = useProject(id);
  const { data: tasks = [] } = useProjectTasks(id);
  const updateProject = useUpdateProject(id);
  const deleteProject = useDeleteProject();
  const addMember = useAddMember(id);
  const removeMember = useRemoveMember(id);

  const [tab, setTab] = useState<Tab>('overview');
  const [editing, setEditing] = useState(false);
  const [showAddMember, setShowAddMember] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [editForm, setEditForm] = useState<Record<string, string>>({});
  const [showCreateTask, setShowCreateTask] = useState(false);

  const { data: tenantUsers = [] } = useQuery<{ id: string; firstName: string; lastName: string; email: string }[]>({
    queryKey: ['tenant-users-simple'],
    queryFn: () => apiGet('/users'),
    enabled: showAddMember || editing || tab === 'kanban',
  });

  if (isLoading) return (
    <ModuleGate moduleSlug="proyectos">
      <div className="text-slate-400">Cargando proyecto...</div>
    </ModuleGate>
  );

  if (!project) return (
    <ModuleGate moduleSlug="proyectos">
      <div className="text-slate-400">Proyecto no encontrado</div>
    </ModuleGate>
  );

  const isManager = project.managerId === user?.sub;
  const isCreator = project.createdById === user?.sub;
  const canEdit = isManager || isCreator || !!user?.isSuperAdmin;

  const startEdit = () => {
    setEditForm({
      title: project.title,
      description: project.description ?? '',
      status: project.status,
      priority: project.priority,
      budget: project.budget?.toString() ?? '',
      budgetSpent: project.budgetSpent?.toString() ?? '',
      startDate: project.startDate ? project.startDate.slice(0, 10) : '',
      dueDate: project.dueDate ? project.dueDate.slice(0, 10) : '',
      notes: project.notes ?? '',
      managerId: project.managerId,
      color: project.color ?? '#6366f1',
    });
    setEditing(true);
  };

  const saveEdit = async () => {
    await updateProject.mutateAsync({
      title: editForm.title,
      description: editForm.description || undefined,
      status: editForm.status,
      priority: editForm.priority,
      budget: editForm.budget ? parseFloat(editForm.budget) : undefined,
      budgetSpent: editForm.budgetSpent ? parseFloat(editForm.budgetSpent) : undefined,
      startDate: editForm.startDate || undefined,
      dueDate: editForm.dueDate || undefined,
      notes: editForm.notes || undefined,
      managerId: editForm.managerId,
      color: editForm.color,
    });
    setEditing(false);
  };

  const handleDelete = async () => {
    await deleteProject.mutateAsync(id);
    router.push('/proyectos');
  };

  // Project members as simple objects for kanban/gantt
  const memberList = project.members.map((m) => ({
    id: m.user.id,
    firstName: m.user.firstName,
    lastName: m.user.lastName,
  }));

  const TABS: { id: Tab; label: string; icon: any }[] = [
    { id: 'overview', label: 'Resumen',    icon: Info },
    { id: 'kanban',   label: 'Tablero',    icon: Columns },
    { id: 'gantt',    label: 'Cronograma', icon: BarChart2 },
    { id: 'tasks',    label: 'Lista',      icon: List },
  ];

  return (
    <ModuleGate moduleSlug="proyectos">
      <div className="space-y-5">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button onClick={() => router.back()} className="flex items-center gap-1.5 text-sm text-slate-400 hover:text-white">
            <ChevronLeft size={16} /> Proyectos
          </button>
          {canEdit && !editing && tab === 'overview' && (
            <div className="flex gap-2">
              <button onClick={startEdit}
                className="flex items-center gap-2 rounded-xl border border-white/10 px-3 py-2 text-sm text-slate-300 hover:text-white">
                <Edit3 size={14} /> Editar
              </button>
              <button onClick={() => setConfirmDelete(true)}
                className="flex items-center gap-2 rounded-xl border border-red-500/30 px-3 py-2 text-sm text-red-400 hover:border-red-500/60">
                <Trash2 size={14} /> Eliminar
              </button>
            </div>
          )}
          {editing && (
            <div className="flex gap-2">
              <button onClick={() => setEditing(false)} className="rounded-xl border border-white/10 px-3 py-2 text-sm text-slate-400">Cancelar</button>
              <button onClick={saveEdit} disabled={updateProject.isPending}
                className="flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60">
                <Save size={14} /> {updateProject.isPending ? 'Guardando...' : 'Guardar'}
              </button>
            </div>
          )}
        </div>

        {/* Project title + color bar */}
        <div className="flex items-center gap-3">
          <div className="h-5 w-5 rounded-full flex-shrink-0" style={{ background: project.color ?? '#6366f1' }} />
          <h1 className="text-xl font-bold text-white truncate">{project.title}</h1>
          <StatusBadge status={project.status} />
        </div>

        {/* Tabs + Nueva Tarea button */}
        <div className="flex items-end justify-between border-b border-white/10">
          <div className="flex gap-1">
          {TABS.map(({ id: tid, label, icon: Icon }) => (
            <button
              key={tid}
              onClick={() => { setTab(tid); setEditing(false); }}
              className={`flex items-center gap-2 px-4 py-2.5 text-sm font-medium transition-colors border-b-2 -mb-px ${
                tab === tid
                  ? 'border-indigo-500 text-indigo-300'
                  : 'border-transparent text-slate-400 hover:text-slate-200'
              }`}
            >
              <Icon size={15} />
              {label}
              {tid === 'tasks' && tasks.length > 0 && (
                <span className="rounded-full bg-white/10 px-1.5 py-0.5 text-[10px] text-slate-400">{tasks.length}</span>
              )}
            </button>
          ))}
          </div>
          {tab !== 'overview' && tab !== 'tasks' && (
            <button
              onClick={() => setShowCreateTask(true)}
              className="mb-1 flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
            >
              <Plus size={15} /> Nueva tarea
            </button>
          )}
        </div>

        {/* Tab content */}
        {tab === 'overview' && (
          <OverviewTab
            project={project}
            canEdit={canEdit}
            editing={editing}
            editForm={editForm}
            setEditForm={setEditForm}
            showAddMember={showAddMember}
            setShowAddMember={setShowAddMember}
            tenantUsers={tenantUsers}
            addMember={addMember}
            removeMember={removeMember}
          />
        )}

        {tab === 'kanban' && (
          <ProjectKanban
            tasks={tasks}
            projectId={id}
            members={memberList}
          />
        )}

        {tab === 'gantt' && (
          <ProjectGantt
            tasks={tasks}
            projectStartDate={project.startDate}
            projectDueDate={project.dueDate}
          />
        )}

        {tab === 'tasks' && (
          <TaskListTab
            tasks={tasks}
            projectId={id}
            members={memberList}
            projectColor={project.color}
          />
        )}

        {/* Global create task modal */}
        {showCreateTask && (
          <CreateTaskModal
            projectId={id}
            members={memberList}
            onClose={() => setShowCreateTask(false)}
          />
        )}

        {/* Confirm delete modal */}
        {confirmDelete && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm">
            <div className="w-full max-w-sm rounded-2xl border border-white/10 bg-slate-900 p-6 shadow-2xl">
              <h3 className="text-lg font-bold text-white mb-2">¿Eliminar proyecto?</h3>
              <p className="text-sm text-slate-400 mb-6">Esta acción no se puede deshacer. Se eliminará el proyecto y todas sus tareas.</p>
              <div className="flex gap-3">
                <button onClick={() => setConfirmDelete(false)} className="flex-1 rounded-xl border border-white/10 py-2.5 text-sm text-slate-400 hover:text-white">Cancelar</button>
                <button onClick={handleDelete} disabled={deleteProject.isPending}
                  className="flex-1 rounded-xl bg-red-600 py-2.5 text-sm font-semibold text-white hover:bg-red-700 disabled:opacity-60">
                  {deleteProject.isPending ? 'Eliminando...' : 'Sí, eliminar'}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </ModuleGate>
  );
}
