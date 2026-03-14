'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Plus, Archive } from 'lucide-react';
import { ModuleGate } from '@/components/module-gate';
import { useBoards, useArchiveBoard } from '@/modules/tasks/hooks/use-boards';
import { EventTypeBadge } from '@/modules/calendar/components/event-type-badge';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';

export default function TasksPage() {
  const router = useRouter();
  const [showArchived, setShowArchived] = useState(false);
  const { data: boards = [], isLoading } = useBoards({ archived: showArchived });
  const archiveBoard = useArchiveBoard();

  return (
    <ModuleGate moduleSlug="tasks">
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-bold text-white">Tareas</h1>
          <div className="flex gap-2">
            <button
              onClick={() => setShowArchived((v) => !v)}
              className={`flex items-center gap-2 rounded-xl border px-3 py-2 text-sm ${showArchived ? 'border-indigo-500 text-indigo-300' : 'border-white/10 text-slate-400'}`}
            >
              <Archive size={14} /> {showArchived ? 'Ver activos' : 'Ver archivados'}
            </button>
            <button
              onClick={() => router.push('/tasks/new')}
              className="flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700"
            >
              <Plus size={15} /> Nuevo Tablero
            </button>
          </div>
        </div>

        {isLoading ? (
          <div className="text-slate-400">Cargando...</div>
        ) : boards.length === 0 ? (
          <div className="rounded-xl border border-dashed border-white/10 p-12 text-center">
            <p className="text-slate-400">No hay tableros. ¡Crea uno para empezar!</p>
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {boards.map((b) => {
              const totalTasks = b._count?.tasks ?? 0;
              return (
                <div
                  key={b.id}
                  className="cursor-pointer rounded-xl border border-white/10 bg-white/5 p-5 hover:bg-white/8 transition-colors"
                  onClick={() => router.push(`/tasks/${b.id}`)}
                >
                  <div className="flex items-start justify-between mb-3">
                    <div className="flex-1 min-w-0">
                      <p className="font-semibold text-white truncate">{b.name}</p>
                      {b.description && <p className="text-xs text-slate-400 mt-0.5 truncate">{b.description}</p>}
                    </div>
                    {!b.isArchived && (
                      <button
                        onClick={(e) => { e.stopPropagation(); archiveBoard.mutate(b.id); }}
                        className="ml-2 rounded-lg p-1 text-slate-600 hover:bg-white/5 hover:text-slate-400"
                        title="Archivar"
                      >
                        <Archive size={14} />
                      </button>
                    )}
                  </div>

                  {b.event && (
                    <div className="mb-3"><EventTypeBadge type={(b.event as any).type} /></div>
                  )}

                  <div className="flex items-center justify-between text-xs text-slate-400">
                    <span>{totalTasks} tareas</span>
                    <span>{format(new Date(b.createdAt), 'd MMM yyyy', { locale: es })}</span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </ModuleGate>
  );
}
