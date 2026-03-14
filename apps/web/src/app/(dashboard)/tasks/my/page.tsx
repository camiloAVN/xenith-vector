'use client';

import { useRouter } from 'next/navigation';
import { ModuleGate } from '@/components/module-gate';
import { useMyTasks } from '@/modules/tasks/hooks/use-tasks';
import { format, isPast, isToday, isThisWeek } from 'date-fns';
import { es } from 'date-fns/locale';
import type { Task } from '@xenith/shared-types';

const PRIORITY_STYLES: Record<string, string> = {
  LOW: 'bg-slate-500/20 text-slate-300',
  MEDIUM: 'bg-blue-500/20 text-blue-300',
  HIGH: 'bg-orange-500/20 text-orange-300',
  URGENT: 'bg-red-500/20 text-red-300',
};
const PRIORITY_LABELS: Record<string, string> = { LOW: 'Baja', MEDIUM: 'Media', HIGH: 'Alta', URGENT: 'Urgente' };

function group(tasks: Task[]) {
  const overdue: Task[] = [];
  const todayGroup: Task[] = [];
  const thisWeek: Task[] = [];
  const upcoming: Task[] = [];
  const noDate: Task[] = [];

  for (const t of tasks) {
    if (t.completedAt) continue;
    if (!t.dueDate) { noDate.push(t); continue; }
    const d = new Date(t.dueDate);
    if (isPast(d) && !isToday(d)) { overdue.push(t); }
    else if (isToday(d)) { todayGroup.push(t); }
    else if (isThisWeek(d)) { thisWeek.push(t); }
    else { upcoming.push(t); }
  }
  return { overdue, today: todayGroup, thisWeek, upcoming, noDate };
}

function TaskRow({ task, onClick }: { task: Task; onClick: () => void }) {
  return (
    <div onClick={onClick} className="flex items-center justify-between rounded-xl border border-white/10 bg-white/5 p-3 cursor-pointer hover:bg-white/8">
      <div className="min-w-0">
        <p className="text-sm font-medium text-white truncate">{task.title}</p>
        <p className="text-xs text-slate-400">{(task as any).board?.name}</p>
      </div>
      <div className="flex items-center gap-2 ml-3">
        <span className={`rounded-full px-1.5 py-0.5 text-xs ${PRIORITY_STYLES[task.priority]}`}>{PRIORITY_LABELS[task.priority]}</span>
        {task.dueDate && <span className="text-xs text-slate-400">{format(new Date(task.dueDate), 'd MMM', { locale: es })}</span>}
      </div>
    </div>
  );
}

function Section({ title, tasks, color, router }: { title: string; tasks: Task[]; color: string; router: any }) {
  if (tasks.length === 0) return null;
  return (
    <div className="space-y-2">
      <h2 className={`text-sm font-semibold ${color}`}>{title} ({tasks.length})</h2>
      {tasks.map((t) => <TaskRow key={t.id} task={t} onClick={() => router.push(`/tasks/${(t as any).board?.id}`)} />)}
    </div>
  );
}

export default function MyTasksPage() {
  const router = useRouter();
  const { data: tasks = [], isLoading } = useMyTasks();
  const grouped = group(tasks);

  return (
    <ModuleGate moduleSlug="tasks">
      <div className="space-y-6">
        <h1 className="text-2xl font-bold text-white">Mis Tareas</h1>
        {isLoading ? (
          <div className="text-slate-400">Cargando...</div>
        ) : tasks.length === 0 ? (
          <div className="rounded-xl border border-dashed border-white/10 p-12 text-center text-slate-400">No tienes tareas asignadas.</div>
        ) : (
          <>
            <Section title="Vencidas" tasks={grouped.overdue} color="text-red-400" router={router} />
            <Section title="Hoy" tasks={grouped.today} color="text-orange-400" router={router} />
            <Section title="Esta Semana" tasks={grouped.thisWeek} color="text-yellow-400" router={router} />
            <Section title="Próximamente" tasks={grouped.upcoming} color="text-slate-300" router={router} />
            <Section title="Sin fecha" tasks={grouped.noDate} color="text-slate-400" router={router} />
          </>
        )}
      </div>
    </ModuleGate>
  );
}
