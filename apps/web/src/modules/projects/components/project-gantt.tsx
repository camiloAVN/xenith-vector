'use client';

import { useMemo } from 'react';
import { format, addDays, differenceInDays, startOfDay, eachWeekOfInterval } from 'date-fns';
import { es } from 'date-fns/locale';
import type { ProjectTask } from '@xenith/shared-types';

// ─── Config ──────────────────────────────────────────────────────────────────

const STATUS_COLOR: Record<string, string> = {
  BACKLOG:     'bg-slate-500',
  TODO:        'bg-blue-500',
  IN_PROGRESS: 'bg-amber-500',
  IN_REVIEW:   'bg-purple-500',
  DONE:        'bg-green-500',
};

const STATUS_LABEL: Record<string, string> = {
  BACKLOG: 'Pendiente', TODO: 'Por hacer', IN_PROGRESS: 'En progreso',
  IN_REVIEW: 'En revisión', DONE: 'Completado',
};

const PRIORITY_DOT: Record<string, string> = {
  LOW: 'bg-slate-400', MEDIUM: 'bg-blue-400', HIGH: 'bg-amber-400', CRITICAL: 'bg-red-400',
};

// ─── Component ───────────────────────────────────────────────────────────────

export function ProjectGantt({
  tasks,
  projectStartDate,
  projectDueDate,
}: {
  tasks: ProjectTask[];
  projectStartDate: string | null;
  projectDueDate: string | null;
}) {
  const { rangeStart, totalDays, weeks, tasksWithDates, tasksWithoutDates } = useMemo(() => {
    const now = startOfDay(new Date());

    // Determine timeline range
    const dates: Date[] = [];
    if (projectStartDate) dates.push(startOfDay(new Date(projectStartDate)));
    if (projectDueDate) dates.push(startOfDay(new Date(projectDueDate)));
    tasks.forEach((t) => {
      if (t.startDate) dates.push(startOfDay(new Date(t.startDate)));
      if (t.dueDate) dates.push(startOfDay(new Date(t.dueDate)));
    });

    const rangeStart = dates.length > 0
      ? addDays(dates.reduce((a, b) => (a < b ? a : b)), -3)
      : addDays(now, -7);
    const rangeEnd = dates.length > 0
      ? addDays(dates.reduce((a, b) => (a > b ? a : b)), 5)
      : addDays(now, 30);

    const totalDays = Math.max(differenceInDays(rangeEnd, rangeStart), 1);

    const weeks = eachWeekOfInterval({ start: rangeStart, end: rangeEnd }, { weekStartsOn: 1 });

    const tasksWithDates = tasks.filter((t) => t.startDate || t.dueDate);
    const tasksWithoutDates = tasks.filter((t) => !t.startDate && !t.dueDate);

    return { rangeStart, rangeEnd, totalDays, weeks, tasksWithDates, tasksWithoutDates };
  }, [tasks, projectStartDate, projectDueDate]);

  const toPercent = (date: Date) => {
    const days = differenceInDays(startOfDay(date), rangeStart);
    return Math.max(0, Math.min(100, (days / totalDays) * 100));
  };

  const toWidth = (start: Date, end: Date) => {
    const days = Math.max(1, differenceInDays(startOfDay(end), startOfDay(start)));
    return Math.min(100, (days / totalDays) * 100);
  };

  const todayPct = toPercent(new Date());
  const ROW_H = 48;

  if (tasks.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-slate-500">
        <p className="text-sm">No hay tareas en este proyecto todavía.</p>
        <p className="text-xs mt-1">Crea tareas desde el Tablero Kanban.</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Legend */}
      <div className="flex flex-wrap gap-3">
        {Object.entries(STATUS_COLOR).map(([k, v]) => (
          <span key={k} className="flex items-center gap-1.5 text-xs text-slate-400">
            <span className={`h-2.5 w-2.5 rounded-sm ${v}`} />
            {STATUS_LABEL[k]}
          </span>
        ))}
      </div>

      {/* Chart */}
      <div className="overflow-x-auto rounded-2xl border border-white/10">
        <div style={{ minWidth: `${Math.max(900, totalDays * 22)}px` }}>

          {/* Week headers */}
          <div className="flex border-b border-white/10 bg-slate-800/60">
            <div className="w-52 flex-shrink-0 border-r border-white/10 px-3 py-2 text-xs font-semibold text-slate-400 uppercase tracking-wide">
              Tarea
            </div>
            <div className="relative flex-1 h-8">
              {weeks.map((w, i) => {
                const pct = toPercent(w);
                return (
                  <div
                    key={i}
                    className="absolute top-0 h-full border-l border-white/10 px-2 flex items-center text-[10px] text-slate-500"
                    style={{ left: `${pct}%` }}
                  >
                    {format(w, 'd MMM', { locale: es })}
                  </div>
                );
              })}
              {/* Today line */}
              <div
                className="absolute top-0 h-full w-px bg-indigo-500/60 z-10"
                style={{ left: `${todayPct}%` }}
              />
            </div>
          </div>

          {/* Task rows */}
          {tasksWithDates.map((task) => {
            const start = task.startDate
              ? startOfDay(new Date(task.startDate))
              : startOfDay(new Date(task.dueDate!));
            const end = task.dueDate
              ? startOfDay(new Date(task.dueDate))
              : startOfDay(new Date(task.startDate!));
            const left = toPercent(start);
            const width = toWidth(start, end);
            const isOverdue = task.dueDate && new Date(task.dueDate) < new Date() && task.status !== 'DONE';

            return (
              <div
                key={task.id}
                className="flex border-b border-white/5 hover:bg-white/3 transition-colors"
                style={{ height: ROW_H }}
              >
                {/* Left label */}
                <div className="w-52 flex-shrink-0 border-r border-white/10 px-3 flex items-center gap-2">
                  <span className={`h-1.5 w-1.5 rounded-full flex-shrink-0 ${PRIORITY_DOT[task.priority]}`} />
                  <div className="min-w-0">
                    <p className="text-xs font-medium text-white truncate">{task.title}</p>
                    {task.assignee && (
                      <p className="text-[10px] text-slate-500 truncate">
                        {task.assignee.firstName} {task.assignee.lastName}
                      </p>
                    )}
                  </div>
                </div>

                {/* Timeline */}
                <div className="relative flex-1">
                  {/* Today line */}
                  <div
                    className="absolute top-0 h-full w-px bg-indigo-500/30"
                    style={{ left: `${todayPct}%` }}
                  />

                  {/* Task bar */}
                  <div
                    className={`absolute top-1/2 -translate-y-1/2 h-7 rounded-lg ${STATUS_COLOR[task.status]} ${isOverdue ? 'ring-1 ring-red-500' : ''} opacity-85 hover:opacity-100 transition-opacity flex items-center px-2`}
                    style={{ left: `${left}%`, width: `${Math.max(width, 2)}%` }}
                    title={`${task.title} — ${STATUS_LABEL[task.status]}`}
                  >
                    <span className="text-[10px] font-medium text-white truncate">{task.title}</span>
                  </div>
                </div>
              </div>
            );
          })}

          {/* No-date tasks */}
          {tasksWithoutDates.length > 0 && (
            <>
              <div className="flex border-b border-white/10 bg-slate-800/30">
                <div className="w-52 flex-shrink-0 border-r border-white/10 px-3 py-1.5">
                  <span className="text-[10px] font-semibold uppercase tracking-wide text-slate-500">Sin fechas</span>
                </div>
                <div className="flex-1" />
              </div>
              {tasksWithoutDates.map((task) => (
                <div key={task.id} className="flex border-b border-white/5 hover:bg-white/3" style={{ height: ROW_H }}>
                  <div className="w-52 flex-shrink-0 border-r border-white/10 px-3 flex items-center gap-2">
                    <span className={`h-1.5 w-1.5 rounded-full flex-shrink-0 ${PRIORITY_DOT[task.priority]}`} />
                    <div className="min-w-0">
                      <p className="text-xs font-medium text-white truncate">{task.title}</p>
                      {task.assignee && (
                        <p className="text-[10px] text-slate-500 truncate">
                          {task.assignee.firstName} {task.assignee.lastName}
                        </p>
                      )}
                    </div>
                  </div>
                  <div className="flex-1 flex items-center px-4">
                    <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[10px] font-medium ${STATUS_COLOR[task.status]} bg-opacity-20 text-white`}>
                      {STATUS_LABEL[task.status]}
                    </span>
                  </div>
                </div>
              ))}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
