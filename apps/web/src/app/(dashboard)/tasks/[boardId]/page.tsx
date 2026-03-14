'use client';

import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { ArrowLeft, Archive, Plus } from 'lucide-react';
import { ModuleGate } from '@/components/module-gate';
import { KanbanBoard } from '@/modules/tasks/components/kanban-board';
import { useBoard, useArchiveBoard, useAddColumn } from '@/modules/tasks/hooks/use-boards';
import { useState } from 'react';

export default function BoardPage() {
  const { boardId } = useParams<{ boardId: string }>();
  const router = useRouter();
  const { data: board } = useBoard(boardId);
  const archiveBoard = useArchiveBoard();
  const addColumn = useAddColumn(boardId);
  const [addingColumn, setAddingColumn] = useState(false);
  const [newColName, setNewColName] = useState('');

  if (!board) return <div className="text-slate-400">Cargando tablero...</div>;

  async function handleArchive() {
    await archiveBoard.mutateAsync(boardId);
    router.push('/tasks');
  }

  async function handleAddColumn() {
    if (!newColName.trim()) return;
    await addColumn.mutateAsync({ name: newColName });
    setNewColName('');
    setAddingColumn(false);
  }

  return (
    <ModuleGate moduleSlug="tasks">
      <div className="space-y-4">
        <div className="flex flex-wrap items-center gap-3">
          <button onClick={() => router.back()} className="rounded-xl p-1.5 text-slate-400 hover:bg-white/5"><ArrowLeft size={18} /></button>
          <div>
            <h1 className="text-xl font-bold text-white">{board.name}</h1>
            {board.event && (
              <Link href={`/calendar/${board.eventId}`} className="text-xs text-indigo-400 hover:text-indigo-300">
                → Evento: {(board.event as any).title}
              </Link>
            )}
          </div>
          <div className="ml-auto flex gap-2">
            {!addingColumn ? (
              <button onClick={() => setAddingColumn(true)} className="flex items-center gap-1 rounded-xl border border-white/10 px-3 py-1.5 text-sm text-slate-300 hover:bg-white/5">
                <Plus size={14} /> Columna
              </button>
            ) : (
              <div className="flex gap-2">
                <input autoFocus value={newColName} onChange={(e) => setNewColName(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') handleAddColumn(); if (e.key === 'Escape') setAddingColumn(false); }} className="rounded-xl border border-white/10 bg-slate-800 px-3 py-1.5 text-sm text-white" placeholder="Nombre columna..." />
                <button onClick={handleAddColumn} className="rounded-xl bg-indigo-600 px-3 py-1.5 text-sm text-white">Agregar</button>
                <button onClick={() => setAddingColumn(false)} className="rounded-xl border border-white/10 px-3 py-1.5 text-sm text-slate-400">Cancelar</button>
              </div>
            )}
            <button onClick={handleArchive} className="flex items-center gap-1 rounded-xl border border-white/10 px-3 py-1.5 text-sm text-slate-400 hover:bg-white/5">
              <Archive size={14} /> Archivar
            </button>
          </div>
        </div>

        <KanbanBoard board={board} />
      </div>
    </ModuleGate>
  );
}
