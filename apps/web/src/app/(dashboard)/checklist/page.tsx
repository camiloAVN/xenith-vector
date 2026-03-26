'use client';

import { useState } from 'react';
import Link from 'next/link';
import { ClipboardList, FolderKanban, FileText, ChevronRight } from 'lucide-react';
import { ModuleGate } from '@/components/module-gate';
import { useChecklists } from '@/modules/checklist/hooks/use-checklist';
import { useProjects } from '@/modules/projects/hooks/use-projects';
import { useAuth } from '@/providers/auth-provider';
import { hasModule } from '@/lib/module-loader';
import type { Checklist } from '@xenith/shared-types';

function formatDate(d: string | null) {
  if (!d) return '—';
  return new Date(d).toLocaleDateString('es-CO', { day: 'numeric', month: 'short', year: 'numeric' });
}

export default function ChecklistPage() {
  const { user } = useAuth();
  const hasProyectos = hasModule(user?.modules ?? [], 'proyectos');

  const [projectId, setProjectId] = useState('');
  const [page, setPage] = useState(1);

  const { data, isLoading } = useChecklists({ projectId: projectId || undefined, page });
  const { data: projects } = useProjects();

  const checklists = (data?.data ?? []) as Checklist[];
  const meta = data?.meta;

  return (
    <ModuleGate moduleSlug="checklist">
      <div className="space-y-6">
        {/* Header */}
        <div>
          <h1 className="text-2xl font-bold text-white">Checklist / Rider</h1>
          <p className="mt-1 text-sm text-slate-400">
            Control de ítems por evento — generados desde cotizaciones
          </p>
        </div>

        {/* Filters */}
        {hasProyectos && projects && projects.length > 0 && (
          <div className="flex items-center gap-3">
            <label className="text-sm text-slate-400">Filtrar por proyecto:</label>
            <select
              value={projectId}
              onChange={(e) => { setProjectId(e.target.value); setPage(1); }}
              className="rounded-xl border border-white/10 bg-white/5 px-3 py-1.5 text-sm text-slate-200 focus:border-indigo-500 focus:outline-none"
            >
              <option value="">Todos los proyectos</option>
              {projects.map((p) => (
                <option key={p.id} value={p.id}>{p.title}</option>
              ))}
            </select>
          </div>
        )}

        {/* List */}
        {isLoading ? (
          <div className="space-y-3">
            {[1, 2, 3].map((i) => <div key={i} className="h-20 animate-pulse rounded-xl bg-white/5" />)}
          </div>
        ) : checklists.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-xl border border-white/10 bg-white/5 py-16">
            <ClipboardList size={40} className="text-slate-600" />
            <p className="mt-3 text-slate-400">No hay checklists creados</p>
            <p className="mt-1 text-xs text-slate-500">
              Abre una cotización y usa el botón "Guardar Checklist"
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {checklists.map((cl) => {
              const checked = cl.items.filter((i) => i.isChecked).length;
              const total = cl.items.length;
              const pct = total > 0 ? Math.round((checked / total) * 100) : 0;

              return (
                <Link
                  key={cl.id}
                  href={`/checklist/${cl.id}`}
                  className="flex items-center gap-4 rounded-xl border border-white/10 bg-white/5 p-4 transition-colors hover:border-indigo-500/40 hover:bg-white/8"
                >
                  <div className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-lg bg-indigo-500/20">
                    <ClipboardList size={20} className="text-indigo-400" />
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <p className="truncate font-semibold text-white">{cl.title}</p>
                      {cl.project && (
                        <span className="flex items-center gap-1 rounded-full border border-violet-500/30 bg-violet-500/10 px-2 py-0.5 text-xs text-violet-400">
                          <FolderKanban size={10} /> {cl.project.title}
                        </span>
                      )}
                    </div>
                    <div className="mt-1 flex items-center gap-3 text-xs text-slate-400">
                      <span className="flex items-center gap-1">
                        <FileText size={11} /> {cl.quote.number}
                      </span>
                      {cl.eventDate && <span>{formatDate(cl.eventDate)}</span>}
                      {cl.eventLocation && <span>{cl.eventLocation}</span>}
                    </div>

                    {/* Progress bar */}
                    <div className="mt-2 flex items-center gap-2">
                      <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/10">
                        <div
                          className="h-full rounded-full bg-emerald-500 transition-all"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                      <span className="text-xs text-slate-400">
                        {checked}/{total}
                      </span>
                    </div>
                  </div>

                  <ChevronRight size={16} className="flex-shrink-0 text-slate-600" />
                </Link>
              );
            })}
          </div>
        )}

        {/* Pagination */}
        {meta && meta.totalPages > 1 && (
          <div className="flex items-center justify-center gap-2">
            <button
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={page === 1}
              className="rounded-lg border border-white/10 px-3 py-1.5 text-sm text-slate-400 hover:bg-white/5 disabled:opacity-40"
            >
              Anterior
            </button>
            <span className="text-sm text-slate-400">{page} / {meta.totalPages}</span>
            <button
              onClick={() => setPage((p) => Math.min(meta.totalPages, p + 1))}
              disabled={page === meta.totalPages}
              className="rounded-lg border border-white/10 px-3 py-1.5 text-sm text-slate-400 hover:bg-white/5 disabled:opacity-40"
            >
              Siguiente
            </button>
          </div>
        )}
      </div>
    </ModuleGate>
  );
}
