'use client';

import { useState } from 'react';
import { Plus } from 'lucide-react';
import { TaskCard } from './task-card';
import { TaskDetailPanel } from './task-detail-panel';
import { useCreateTask, useMoveTask } from '../hooks/use-tasks';
import type { Board, Task } from '@xenith/shared-types';

interface Props {
  board: Board;
}

export function KanbanBoard({ board }: Props) {
  const [selectedTaskId, setSelectedTaskId] = useState<string | null>(null);
  const [dragTask, setDragTask] = useState<{ id: string; columnId: string } | null>(null);
  const [quickCreate, setQuickCreate] = useState<string | null>(null);
  const [quickTitle, setQuickTitle] = useState('');
  const createTask = useCreateTask();
  const moveTask = useMoveTask();

  const columns = board.columns ?? [];

  function handleDragStart(e: React.DragEvent, task: Task) {
    setDragTask({ id: task.id, columnId: task.columnId });
    e.dataTransfer.effectAllowed = 'move';
  }

  async function handleDrop(e: React.DragEvent, targetColumnId: string) {
    e.preventDefault();
    if (!dragTask || dragTask.columnId === targetColumnId) return;
    const column = columns.find((c) => c.id === targetColumnId);
    const tasks = column?.tasks ?? [];
    await moveTask.mutateAsync({ id: dragTask.id, columnId: targetColumnId, sortOrder: tasks.length });
    setDragTask(null);
  }

  async function handleQuickCreate(columnId: string) {
    if (!quickTitle.trim()) { setQuickCreate(null); return; }
    await createTask.mutateAsync({ boardId: board.id, columnId, title: quickTitle, priority: 'MEDIUM' });
    setQuickTitle('');
    setQuickCreate(null);
  }

  return (
    <>
      <div className="flex gap-4 overflow-x-auto pb-4">
        {columns.map((col) => {
          const tasks = col.tasks ?? [];
          const completedCount = tasks.filter((t) => t.completedAt).length;
          return (
            <div
              key={col.id}
              className="flex-shrink-0 w-72 flex flex-col rounded-xl border border-white/10 bg-slate-900"
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => handleDrop(e, col.id)}
            >
              <div className="flex items-center justify-between px-3 py-2.5 border-b border-white/10">
                <div className="flex items-center gap-2">
                  {col.color && <div className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: col.color }} />}
                  <span className="text-sm font-semibold text-white">{col.name}</span>
                  <span className="text-xs text-slate-500">{tasks.length}</span>
                </div>
                <button
                  onClick={() => { setQuickCreate(col.id); setQuickTitle(''); }}
                  className="rounded-lg p-1 text-slate-500 hover:bg-white/5 hover:text-slate-300"
                >
                  <Plus size={14} />
                </button>
              </div>

              <div className="flex-1 space-y-2 overflow-y-auto p-2">
                {tasks.map((task) => (
                  <TaskCard
                    key={task.id}
                    task={task}
                    onClick={() => setSelectedTaskId(task.id)}
                    onDragStart={(e) => handleDragStart(e, task)}
                  />
                ))}

                {quickCreate === col.id && (
                  <div className="space-y-2 rounded-xl border border-indigo-500/30 bg-slate-800 p-2">
                    <input
                      autoFocus
                      value={quickTitle}
                      onChange={(e) => setQuickTitle(e.target.value)}
                      onKeyDown={(e) => { if (e.key === 'Enter') handleQuickCreate(col.id); if (e.key === 'Escape') setQuickCreate(null); }}
                      className="w-full rounded-lg bg-transparent text-sm text-white placeholder-slate-500 focus:outline-none"
                      placeholder="Título de la tarea..."
                    />
                    <div className="flex gap-1">
                      <button onClick={() => handleQuickCreate(col.id)} className="rounded-lg bg-indigo-600 px-2 py-1 text-xs text-white hover:bg-indigo-700">Agregar</button>
                      <button onClick={() => setQuickCreate(null)} className="rounded-lg px-2 py-1 text-xs text-slate-400 hover:bg-white/5">Cancelar</button>
                    </div>
                  </div>
                )}
              </div>

              {completedCount > 0 && (
                <div className="border-t border-white/10 px-3 py-1.5 text-xs text-slate-500">
                  {completedCount} completada{completedCount !== 1 ? 's' : ''}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {selectedTaskId && (
        <TaskDetailPanel taskId={selectedTaskId} onClose={() => setSelectedTaskId(null)} />
      )}
    </>
  );
}
