'use client';

import { Suspense, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
import { ModuleGate } from '@/components/module-gate';
import { useCreateBoard } from '@/modules/tasks/hooks/use-boards';

export default function NewBoardPage() {
  return (
    <Suspense>
      <NewBoardForm />
    </Suspense>
  );
}

function NewBoardForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const eventId = searchParams.get('eventId') ?? undefined;
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const createBoard = useCreateBoard();

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const board = await createBoard.mutateAsync({ name, description, eventId });
    router.push(`/tasks/${(board as any).id}`);
  }

  return (
    <ModuleGate moduleSlug="tasks">
      <form onSubmit={handleSubmit} className="space-y-6 max-w-md">
        <div className="flex items-center gap-3">
          <button type="button" onClick={() => router.back()} className="rounded-xl p-1.5 text-slate-400 hover:bg-white/5"><ArrowLeft size={18} /></button>
          <h1 className="text-2xl font-bold text-white">Nuevo Tablero</h1>
        </div>
        <div>
          <label className="mb-1 block text-sm text-slate-400">Nombre *</label>
          <input required value={name} onChange={(e) => setName(e.target.value)} className="w-full rounded-xl border border-white/10 bg-slate-800 px-3 py-2 text-sm text-white" placeholder="Ej: Boda Rodríguez - Logística" />
        </div>
        <div>
          <label className="mb-1 block text-sm text-slate-400">Descripción</label>
          <textarea value={description} onChange={(e) => setDescription(e.target.value)} rows={3} className="w-full rounded-xl border border-white/10 bg-slate-800 px-3 py-2 text-sm text-white" />
        </div>
        {eventId && <p className="text-sm text-slate-400">Vinculado al evento: {eventId}</p>}
        <button type="submit" disabled={createBoard.isPending} className="w-full rounded-xl bg-indigo-600 py-2 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-50">
          {createBoard.isPending ? 'Creando...' : 'Crear Tablero'}
        </button>
      </form>
    </ModuleGate>
  );
}
