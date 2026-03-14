'use client';

import React from 'react';
import { format, isPast, isToday } from 'date-fns';
import { es } from 'date-fns/locale';
import type { Task } from '@xenith/shared-types';

const PRIORITY_STYLES: Record<string, string> = {
  LOW: 'bg-slate-500/20 text-slate-300',
  MEDIUM: 'bg-blue-500/20 text-blue-300',
  HIGH: 'bg-orange-500/20 text-orange-300',
  URGENT: 'bg-red-500/20 text-red-300',
};

const PRIORITY_LABELS: Record<string, string> = { LOW: 'Baja', MEDIUM: 'Media', HIGH: 'Alta', URGENT: 'Urgente' };

interface Props {
  task: Task;
  onClick: () => void;
  onDragStart: (e: React.DragEvent) => void;
}

export function TaskCard({ task, onClick, onDragStart }: Props) {
  const checklistItems = task.checklistItems ?? [];
  const completedItems = checklistItems.filter((i) => i.completed).length;
  const totalItems = checklistItems.length;
  const progress = totalItems > 0 ? Math.round((completedItems / totalItems) * 100) : 0;

  const dueDateEl = task.dueDate ? (() => {
    const d = new Date(task.dueDate);
    const overdue = isPast(d) && !task.completedAt;
    const today = isToday(d);
    return (
      <span className={`text-xs ${overdue ? 'text-red-400' : today ? 'text-orange-400' : 'text-slate-500'}`}>
        {format(d, 'd MMM', { locale: es })}
      </span>
    );
  })() : null;

  return (
    <div
      draggable
      onDragStart={onDragStart}
      onClick={onClick}
      className="cursor-pointer rounded-xl border border-white/10 bg-slate-800 p-3 space-y-2 hover:border-white/20 hover:bg-slate-750 transition-colors"
    >
      <p className="text-sm font-medium text-white leading-snug">{task.title}</p>

      <div className="flex flex-wrap items-center gap-1.5">
        <span className={`rounded-full px-1.5 py-0.5 text-xs font-medium ${PRIORITY_STYLES[task.priority]}`}>
          {PRIORITY_LABELS[task.priority]}
        </span>
        {task.tags && (task.tags as string[]).slice(0, 2).map((tag) => (
          <span key={tag} className="rounded-full bg-slate-700 px-1.5 py-0.5 text-xs text-slate-400">{tag}</span>
        ))}
      </div>

      {totalItems > 0 && (
        <div className="space-y-1">
          <div className="flex justify-between text-xs text-slate-400">
            <span>{completedItems}/{totalItems}</span>
            <span>{progress}%</span>
          </div>
          <div className="h-1 rounded-full bg-slate-700">
            <div className="h-1 rounded-full bg-indigo-500 transition-all" style={{ width: `${progress}%` }} />
          </div>
        </div>
      )}

      <div className="flex items-center justify-between">
        {task.assignedTo ? (
          <div className="flex h-6 w-6 items-center justify-center rounded-full bg-indigo-500/30 text-xs font-semibold text-indigo-300">
            {task.assignedTo.firstName[0]}{task.assignedTo.lastName[0]}
          </div>
        ) : <span />}
        {dueDateEl}
      </div>
    </div>
  );
}
