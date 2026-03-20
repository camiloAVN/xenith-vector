'use client';

import { useState, useRef } from 'react';
import { Plus, X, Calendar, AlertTriangle, User } from 'lucide-react';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import type { ProjectTask, ProjectTaskStatus } from '@xenith/shared-types';
import {
  useCreateProjectTask,
  useMoveProjectTask,
  useUpdateProjectTask,
  useDeleteProjectTask,
} from '../hooks/use-project-tasks';

// ─── Config ──────────────────────────────────────────────────────────────────

const COLUMNS: { id: ProjectTaskStatus; label: string; accent: string; border: string }[] = [
  { id: 'BACKLOG',     label: 'Pendiente',   accent: 'text-slate-400', border: 'border-slate-600' },
  { id: 'TODO',        label: 'Por hacer',   accent: 'text-blue-400',  border: 'border-blue-600' },
  { id: 'IN_PROGRESS', label: 'En progreso', accent: 'text-amber-400', border: 'border-amber-500' },
  { id: 'IN_REVIEW',   label: 'En revisión', accent: 'text-purple-400',border: 'border-purple-500' },
  { id: 'DONE',        label: 'Completado',  accent: 'text-green-400', border: 'border-green-500' },
];

const PRIORITY_DOT: Record<string, string> = {
  LOW:      'bg-slate-400',
  MEDIUM:   'bg-blue-400',
  HIGH:     'bg-amber-400',
  CRITICAL: 'bg-red-400',
};

const PRIORITY_LABEL: Record<string, string> = {
  LOW: 'Baja', MEDIUM: 'Media', HIGH: 'Alta', CRITICAL: 'Crítica',
};

// ─── Task Card ────────────────────────────────────────────────────────────────

function TaskCard({
  task,
  onEdit,
  onDragStart,
}: {
  task: ProjectTask;
  projectId: string;
  members: { id: string; firstName: string; lastName: string }[];
  onEdit: (t: ProjectTask) => void;
  onDragStart: (e: React.DragEvent, taskId: string) => void;
}) {
  const now = new Date();
  const isOverdue = task.dueDate && new Date(task.dueDate) < now && task.status !== 'DONE';

  return (
    <div
      draggable
      onDragStart={(e) => onDragStart(e, task.id)}
      onClick={() => onEdit(task)}
      className="cursor-pointer rounded-xl border border-white/8 bg-slate-800/70 p-3.5 hover:border-white/15 hover:bg-slate-800 transition-all active:opacity-70 select-none"
    >
      <div className="flex items-start justify-between gap-2 mb-2">
        <p className="text-sm font-medium text-white leading-snug">{task.title}</p>
        <span className={`mt-0.5 h-2 w-2 flex-shrink-0 rounded-full ${PRIORITY_DOT[task.priority]}`} />
      </div>

      {task.description && (
        <p className="text-xs text-slate-500 mb-2 line-clamp-2">{task.description}</p>
      )}

      {task.tags.length > 0 && (
        <div className="flex flex-wrap gap-1 mb-2">
          {task.tags.slice(0, 3).map((t) => (
            <span key={t} className="rounded-full bg-white/5 px-2 py-0.5 text-[10px] text-slate-400">{t}</span>
          ))}
        </div>
      )}

      <div className="flex items-center justify-between mt-2">
        {task.dueDate ? (
          <span className={`flex items-center gap-1 text-[11px] ${isOverdue ? 'text-red-400' : 'text-slate-500'}`}>
            {isOverdue && <AlertTriangle size={10} />}
            <Calendar size={10} />
            {format(new Date(task.dueDate), 'd MMM', { locale: es })}
          </span>
        ) : <span />}

        {task.assignee ? (
          <div
            className="flex h-6 w-6 items-center justify-center rounded-full bg-indigo-500/30 text-[10px] font-bold text-indigo-300"
            title={`${task.assignee.firstName} ${task.assignee.lastName}`}
          >
            {task.assignee.firstName[0]}{task.assignee.lastName[0]}
          </div>
        ) : (
          <div className="flex h-6 w-6 items-center justify-center rounded-full border border-dashed border-slate-600">
            <User size={10} className="text-slate-600" />
          </div>
        )}
      </div>
    </div>
  );
}

// ─── Edit Modal ───────────────────────────────────────────────────────────────

export function TaskEditModal({
  task,
  projectId,
  members,
  onClose,
}: {
  task: ProjectTask;
  projectId: string;
  members: { id: string; firstName: string; lastName: string }[];
  onClose: () => void;
}) {
  const update = useUpdateProjectTask(projectId);
  const del = useDeleteProjectTask(projectId);
  const [form, setForm] = useState({
    title: task.title,
    description: task.description ?? '',
    status: task.status,
    priority: task.priority,
    assigneeId: task.assigneeId ?? '',
    startDate: task.startDate ? task.startDate.slice(0, 10) : '',
    dueDate: task.dueDate ? task.dueDate.slice(0, 10) : '',
    tags: task.tags.join(', '),
    notes: task.notes ?? '',
  });

  const save = async () => {
    await update.mutateAsync({
      id: task.id,
      title: form.title,
      description: form.description || undefined,
      status: form.status as any,
      priority: form.priority as any,
      assigneeId: form.assigneeId || undefined,
      startDate: form.startDate || undefined,
      dueDate: form.dueDate || undefined,
      tags: form.tags ? form.tags.split(',').map((t) => t.trim()).filter(Boolean) : [],
      notes: form.notes || undefined,
    });
    onClose();
  };

  const handleDelete = async () => {
    await del.mutateAsync(task.id);
    onClose();
  };

  const inp = 'w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-sm text-white placeholder-slate-500 outline-none focus:border-indigo-500';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm" onClick={onClose}>
      <div className="w-full max-w-lg rounded-2xl border border-white/10 bg-slate-900 p-6 shadow-2xl" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between mb-5">
          <h3 className="text-base font-semibold text-white">Editar tarea</h3>
          <button onClick={onClose} className="rounded-lg p-1.5 text-slate-500 hover:text-white"><X size={16} /></button>
        </div>

        <div className="space-y-3 max-h-[65vh] overflow-y-auto pr-1">
          <div>
            <label className="mb-1 block text-xs text-slate-400 uppercase tracking-wide">Título *</label>
            <input value={form.title} onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))} className={inp} />
          </div>
          <div>
            <label className="mb-1 block text-xs text-slate-400 uppercase tracking-wide">Descripción</label>
            <textarea value={form.description} onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))} rows={2} className={`${inp} resize-none`} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs text-slate-400 uppercase tracking-wide">Estado</label>
              <select value={form.status} onChange={(e) => setForm((f) => ({ ...f, status: e.target.value as any }))} className={inp}>
                {COLUMNS.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs text-slate-400 uppercase tracking-wide">Prioridad</label>
              <select value={form.priority} onChange={(e) => setForm((f) => ({ ...f, priority: e.target.value as any }))} className={inp}>
                {Object.entries(PRIORITY_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
              </select>
            </div>
          </div>
          <div>
            <label className="mb-1 block text-xs text-slate-400 uppercase tracking-wide">Responsable</label>
            <select value={form.assigneeId} onChange={(e) => setForm((f) => ({ ...f, assigneeId: e.target.value }))} className={inp}>
              <option value="">Sin asignar</option>
              {members.map((m) => <option key={m.id} value={m.id}>{m.firstName} {m.lastName}</option>)}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs text-slate-400 uppercase tracking-wide">Inicio</label>
              <input type="date" value={form.startDate} onChange={(e) => setForm((f) => ({ ...f, startDate: e.target.value }))} className={inp} />
            </div>
            <div>
              <label className="mb-1 block text-xs text-slate-400 uppercase tracking-wide">Fecha límite</label>
              <input type="date" value={form.dueDate} onChange={(e) => setForm((f) => ({ ...f, dueDate: e.target.value }))} className={inp} />
            </div>
          </div>
          <div>
            <label className="mb-1 block text-xs text-slate-400 uppercase tracking-wide">Tags (separados por coma)</label>
            <input value={form.tags} onChange={(e) => setForm((f) => ({ ...f, tags: e.target.value }))} className={inp} placeholder="diseño, backend, urgente" />
          </div>
          <div>
            <label className="mb-1 block text-xs text-slate-400 uppercase tracking-wide">Notas</label>
            <textarea value={form.notes} onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))} rows={2} className={`${inp} resize-none`} />
          </div>
        </div>

        <div className="flex gap-2 mt-5">
          <button onClick={handleDelete} disabled={del.isPending} className="rounded-xl border border-red-500/30 px-3 py-2 text-xs text-red-400 hover:border-red-500/60 disabled:opacity-60">
            {del.isPending ? '...' : 'Eliminar'}
          </button>
          <div className="flex-1" />
          <button onClick={onClose} className="rounded-xl border border-white/10 px-4 py-2 text-sm text-slate-400">Cancelar</button>
          <button onClick={save} disabled={!form.title || update.isPending}
            className="rounded-xl bg-indigo-600 px-5 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60">
            {update.isPending ? 'Guardando...' : 'Guardar'}
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── Create Task Modal (exported) ────────────────────────────────────────────

export function CreateTaskModal({
  projectId,
  members,
  defaultStatus = 'BACKLOG',
  onClose,
}: {
  projectId: string;
  members: { id: string; firstName: string; lastName: string }[];
  defaultStatus?: ProjectTaskStatus;
  onClose: () => void;
}) {
  const create = useCreateProjectTask(projectId);
  const [form, setForm] = useState<{
    title: string; description: string; status: string; priority: string;
    assigneeId: string; startDate: string; dueDate: string; tags: string; notes: string;
  }>({
    title: '',
    description: '',
    status: defaultStatus,
    priority: 'MEDIUM',
    assigneeId: '',
    startDate: '',
    dueDate: '',
    tags: '',
    notes: '',
  });

  const submit = async () => {
    if (!form.title.trim()) return;
    await create.mutateAsync({
      title: form.title.trim(),
      description: form.description || undefined,
      status: form.status,
      priority: form.priority,
      assigneeId: form.assigneeId || undefined,
      startDate: form.startDate || undefined,
      dueDate: form.dueDate || undefined,
      tags: form.tags ? form.tags.split(',').map((t) => t.trim()).filter(Boolean) : [],
      notes: form.notes || undefined,
    });
    onClose();
  };

  const inp = 'w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-sm text-white placeholder-slate-500 outline-none focus:border-indigo-500';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm" onClick={onClose}>
      <div className="w-full max-w-lg rounded-2xl border border-white/10 bg-slate-900 p-6 shadow-2xl" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between mb-5">
          <h3 className="text-base font-semibold text-white">Nueva tarea</h3>
          <button onClick={onClose} className="rounded-lg p-1.5 text-slate-500 hover:text-white"><X size={16} /></button>
        </div>

        <div className="space-y-3 max-h-[65vh] overflow-y-auto pr-1">
          <div>
            <label className="mb-1 block text-xs text-slate-400 uppercase tracking-wide">Título *</label>
            <input
              autoFocus
              value={form.title}
              onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
              onKeyDown={(e) => e.key === 'Enter' && submit()}
              placeholder="¿Qué hay que hacer?"
              className={inp}
            />
          </div>
          <div>
            <label className="mb-1 block text-xs text-slate-400 uppercase tracking-wide">Descripción</label>
            <textarea value={form.description} onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))} rows={2} className={`${inp} resize-none`} placeholder="Detalles opcionales..." />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs text-slate-400 uppercase tracking-wide">Estado</label>
              <select value={form.status} onChange={(e) => setForm((f) => ({ ...f, status: e.target.value }))} className={inp}>
                {COLUMNS.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs text-slate-400 uppercase tracking-wide">Prioridad</label>
              <select value={form.priority} onChange={(e) => setForm((f) => ({ ...f, priority: e.target.value }))} className={inp}>
                {Object.entries(PRIORITY_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
              </select>
            </div>
          </div>
          <div>
            <label className="mb-1 block text-xs text-slate-400 uppercase tracking-wide">Responsable</label>
            <select value={form.assigneeId} onChange={(e) => setForm((f) => ({ ...f, assigneeId: e.target.value }))} className={inp}>
              <option value="">Sin asignar</option>
              {members.map((m) => <option key={m.id} value={m.id}>{m.firstName} {m.lastName}</option>)}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs text-slate-400 uppercase tracking-wide">Inicio</label>
              <input type="date" value={form.startDate} onChange={(e) => setForm((f) => ({ ...f, startDate: e.target.value }))} className={inp} />
            </div>
            <div>
              <label className="mb-1 block text-xs text-slate-400 uppercase tracking-wide">Fecha límite</label>
              <input type="date" value={form.dueDate} onChange={(e) => setForm((f) => ({ ...f, dueDate: e.target.value }))} className={inp} />
            </div>
          </div>
          <div>
            <label className="mb-1 block text-xs text-slate-400 uppercase tracking-wide">Tags (separados por coma)</label>
            <input value={form.tags} onChange={(e) => setForm((f) => ({ ...f, tags: e.target.value }))} className={inp} placeholder="diseño, backend, urgente" />
          </div>
          <div>
            <label className="mb-1 block text-xs text-slate-400 uppercase tracking-wide">Notas</label>
            <textarea value={form.notes} onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))} rows={2} className={`${inp} resize-none`} />
          </div>
        </div>

        <div className="flex gap-2 mt-5">
          <button onClick={onClose} className="flex-1 rounded-xl border border-white/10 py-2.5 text-sm text-slate-400 hover:text-white">Cancelar</button>
          <button
            onClick={submit}
            disabled={!form.title.trim() || create.isPending}
            className="flex-1 rounded-xl bg-indigo-600 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60"
          >
            {create.isPending ? 'Creando...' : 'Crear tarea'}
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── Add Task Form ────────────────────────────────────────────────────────────

function AddTaskForm({
  status,
  projectId,
  members,
  onDone,
}: {
  status: ProjectTaskStatus;
  projectId: string;
  members: { id: string; firstName: string; lastName: string }[];
  onDone: () => void;
}) {
  const create = useCreateProjectTask(projectId);
  const [title, setTitle] = useState('');
  const [assigneeId, setAssigneeId] = useState('');
  const ref = useRef<HTMLInputElement>(null);

  const submit = async () => {
    if (!title.trim()) return;
    await create.mutateAsync({ title: title.trim(), status, assigneeId: assigneeId || undefined });
    setTitle('');
    onDone();
  };

  return (
    <div className="rounded-xl border border-indigo-500/30 bg-indigo-500/5 p-3 space-y-2">
      <input
        ref={ref}
        autoFocus
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        onKeyDown={(e) => { if (e.key === 'Enter') submit(); if (e.key === 'Escape') onDone(); }}
        placeholder="Título de la tarea..."
        className="w-full rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-sm text-white placeholder-slate-500 outline-none focus:border-indigo-500"
      />
      <select
        value={assigneeId}
        onChange={(e) => setAssigneeId(e.target.value)}
        className="w-full rounded-lg border border-white/10 bg-slate-800 px-2 py-1.5 text-xs text-slate-300 outline-none"
      >
        <option value="">Sin asignar</option>
        {members.map((m) => <option key={m.id} value={m.id}>{m.firstName} {m.lastName}</option>)}
      </select>
      <div className="flex gap-2">
        <button onClick={onDone} className="flex-1 rounded-lg border border-white/10 py-1.5 text-xs text-slate-400 hover:text-white">Cancelar</button>
        <button onClick={submit} disabled={!title.trim() || create.isPending}
          className="flex-1 rounded-lg bg-indigo-600 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-60">
          {create.isPending ? '...' : 'Agregar'}
        </button>
      </div>
    </div>
  );
}

// ─── Main Kanban ──────────────────────────────────────────────────────────────

export function ProjectKanban({
  tasks,
  projectId,
  members,
}: {
  tasks: ProjectTask[];
  projectId: string;
  members: { id: string; firstName: string; lastName: string }[];
}) {
  const moveTask = useMoveProjectTask(projectId);
  const [addingIn, setAddingIn] = useState<ProjectTaskStatus | null>(null);
  const [editingTask, setEditingTask] = useState<ProjectTask | null>(null);
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [overColumn, setOverColumn] = useState<ProjectTaskStatus | null>(null);

  const byStatus = (status: ProjectTaskStatus) =>
    tasks.filter((t) => t.status === status).sort((a, b) => a.position - b.position);

  const handleDragStart = (e: React.DragEvent, taskId: string) => {
    setDraggingId(taskId);
    e.dataTransfer.effectAllowed = 'move';
  };

  const handleDragOver = (e: React.DragEvent, status: ProjectTaskStatus) => {
    e.preventDefault();
    setOverColumn(status);
  };

  const handleDrop = async (e: React.DragEvent, status: ProjectTaskStatus) => {
    e.preventDefault();
    if (draggingId) {
      const task = tasks.find((t) => t.id === draggingId);
      if (task && task.status !== status) {
        const colTasks = byStatus(status);
        await moveTask.mutateAsync({ id: draggingId, status, position: colTasks.length });
      }
    }
    setDraggingId(null);
    setOverColumn(null);
  };

  return (
    <div className="flex gap-4 overflow-x-auto pb-4 min-h-[500px]" onDragEnd={() => { setDraggingId(null); setOverColumn(null); }}>
      {COLUMNS.map((col) => {
        const colTasks = byStatus(col.id);
        const isDragTarget = overColumn === col.id;
        return (
          <div
            key={col.id}
            className="flex-shrink-0 w-72"
            onDragOver={(e) => handleDragOver(e, col.id)}
            onDrop={(e) => handleDrop(e, col.id)}
            onDragLeave={() => setOverColumn(null)}
          >
            {/* Column header */}
            <div className={`mb-3 flex items-center justify-between rounded-xl border-t-2 ${col.border} bg-slate-800/50 px-3 py-2.5 transition-colors ${isDragTarget ? 'bg-slate-700/60' : ''}`}>
              <div className="flex items-center gap-2">
                <span className={`text-xs font-semibold uppercase tracking-wider ${col.accent}`}>{col.label}</span>
                <span className="rounded-full bg-white/10 px-1.5 py-0.5 text-[10px] text-slate-400">{colTasks.length}</span>
              </div>
              <button
                onClick={() => setAddingIn(col.id)}
                className="rounded-lg p-1 text-slate-500 hover:text-slate-200 hover:bg-white/5"
              >
                <Plus size={13} />
              </button>
            </div>

            {/* Cards */}
            <div className={`space-y-2 min-h-[80px] rounded-xl transition-all ${isDragTarget ? 'ring-1 ring-indigo-500/30 bg-indigo-500/3' : ''}`}>
              {colTasks.map((task) => (
                <TaskCard
                  key={task.id}
                  task={task}
                  projectId={projectId}
                  members={members}
                  onEdit={setEditingTask}
                  onDragStart={handleDragStart}
                />
              ))}

              {/* Add form */}
              {addingIn === col.id && (
                <AddTaskForm
                  status={col.id}
                  projectId={projectId}
                  members={members}
                  onDone={() => setAddingIn(null)}
                />
              )}
            </div>
          </div>
        );
      })}

      {/* Edit modal */}
      {editingTask && (
        <TaskEditModal
          task={editingTask}
          projectId={projectId}
          members={members}
          onClose={() => setEditingTask(null)}
        />
      )}
    </div>
  );
}
