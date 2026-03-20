'use client';

import { useRouter } from 'next/navigation';
import { CheckSquare, AlertTriangle, Calendar, FolderKanban } from 'lucide-react';
import { format, isToday, isThisWeek, isPast } from 'date-fns';
import { es } from 'date-fns/locale';
import { ModuleGate } from '@/components/module-gate';
import { useMyProjectTasks } from '@/modules/projects/hooks/use-project-tasks';
import type { ProjectTask } from '@xenith/shared-types';

// ─── Config ──────────────────────────────────────────────────────────────────

const PRIORITY_CONFIG = {
  LOW:      { label: 'Baja',    dot: 'bg-slate-400', badge: 'bg-slate-400/15 text-slate-300' },
  MEDIUM:   { label: 'Media',   dot: 'bg-blue-400',  badge: 'bg-blue-400/15 text-blue-300' },
  HIGH:     { label: 'Alta',    dot: 'bg-amber-400', badge: 'bg-amber-400/15 text-amber-300' },
  CRITICAL: { label: 'Crítica', dot: 'bg-red-400',   badge: 'bg-red-400/15 text-red-300' },
};

const STATUS_LABEL: Record<string, string> = {
  BACKLOG: 'Pendiente', TODO: 'Por hacer', IN_PROGRESS: 'En progreso',
  IN_REVIEW: 'En revisión', DONE: 'Completado',
};

const STATUS_COLOR: Record<string, string> = {
  BACKLOG: 'text-slate-400', TODO: 'text-blue-400', IN_PROGRESS: 'text-amber-400',
  IN_REVIEW: 'text-purple-400', DONE: 'text-green-400',
};

// ─── Task Row ─────────────────────────────────────────────────────────────────

function TaskRow({ task }: { task: ProjectTask }) {
  const router = useRouter();
  const isOverdue = task.dueDate && isPast(new Date(task.dueDate)) && task.status !== 'DONE';
  const prio = PRIORITY_CONFIG[task.priority as keyof typeof PRIORITY_CONFIG];

  return (
    <div
      onClick={() => router.push(`/proyectos/${task.projectId}`)}
      className="flex cursor-pointer items-center gap-4 rounded-xl border border-white/8 bg-white/3 px-5 py-4 hover:bg-white/6 hover:border-white/15 transition-all"
    >
      <span className={`h-2.5 w-2.5 flex-shrink-0 rounded-full ${prio?.dot}`} />
      <div className="min-w-0 flex-1">
        <p className="text-sm font-medium text-white truncate">{task.title}</p>
        {task.project && (
          <p className="flex items-center gap-1 text-xs text-slate-500 mt-0.5 truncate">
            <FolderKanban size={10} />
            {task.project.title}
          </p>
        )}
      </div>

      <span className={`hidden sm:inline text-xs font-medium ${STATUS_COLOR[task.status]}`}>
        {STATUS_LABEL[task.status]}
      </span>

      <span className={`hidden md:inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-medium ${prio?.badge}`}>
        {prio?.label}
      </span>

      {task.dueDate && (
        <div className={`hidden lg:flex items-center gap-1 text-xs ${isOverdue ? 'text-red-400' : 'text-slate-500'}`}>
          {isOverdue && <AlertTriangle size={11} />}
          <Calendar size={11} />
          {format(new Date(task.dueDate), 'd MMM yyyy', { locale: es })}
        </div>
      )}
    </div>
  );
}

// ─── Group ────────────────────────────────────────────────────────────────────

function Group({ title, tasks, accent }: { title: string; tasks: ProjectTask[]; accent?: string }) {
  if (tasks.length === 0) return null;
  return (
    <div className="space-y-2">
      <h2 className={`text-xs font-semibold uppercase tracking-wider ${accent ?? 'text-slate-400'}`}>
        {title} <span className="ml-1 font-normal opacity-60">({tasks.length})</span>
      </h2>
      {tasks.map((t) => <TaskRow key={t.id} task={t} />)}
    </div>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function MisTareasPage() {
  const { data: tasks = [], isLoading } = useMyProjectTasks();

  const overdue = tasks.filter(
    (t) => t.dueDate && isPast(new Date(t.dueDate)) && !isToday(new Date(t.dueDate)) && t.status !== 'DONE',
  );
  const today = tasks.filter((t) => t.dueDate && isToday(new Date(t.dueDate)));
  const thisWeek = tasks.filter(
    (t) => t.dueDate && !isToday(new Date(t.dueDate)) && isThisWeek(new Date(t.dueDate), { weekStartsOn: 1 }) && !isPast(new Date(t.dueDate)),
  );
  const upcoming = tasks.filter(
    (t) => t.dueDate && !isThisWeek(new Date(t.dueDate), { weekStartsOn: 1 }) && !isPast(new Date(t.dueDate)),
  );
  const noDate = tasks.filter((t) => !t.dueDate);

  return (
    <ModuleGate moduleSlug="proyectos">
      <div className="space-y-7">
        <div className="flex items-center gap-3">
          <CheckSquare size={24} className="text-indigo-400" />
          <div>
            <h1 className="text-2xl font-bold text-white">Mis tareas</h1>
            <p className="text-sm text-slate-400">Tareas asignadas a ti en todos los proyectos</p>
          </div>
        </div>

        {isLoading ? (
          <div className="text-slate-400 text-sm">Cargando tareas...</div>
        ) : tasks.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-white/10 py-20 text-center">
            <CheckSquare size={40} className="mx-auto mb-3 text-slate-600" />
            <p className="text-slate-400">No tienes tareas asignadas</p>
            <p className="text-sm text-slate-600 mt-1">El jefe de proyecto puede asignarte tareas desde el Tablero</p>
          </div>
        ) : (
          <>
            <Group title="Vencidas" tasks={overdue} accent="text-red-400" />
            <Group title="Hoy" tasks={today} accent="text-amber-400" />
            <Group title="Esta semana" tasks={thisWeek} accent="text-blue-400" />
            <Group title="Próximas" tasks={upcoming} />
            <Group title="Sin fecha" tasks={noDate} />
          </>
        )}
      </div>
    </ModuleGate>
  );
}
