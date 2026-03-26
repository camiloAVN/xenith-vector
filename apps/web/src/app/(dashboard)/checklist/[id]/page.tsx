'use client';

import { use } from 'react';
import Link from 'next/link';
import { ArrowLeft, Download, Trash2, ClipboardList, FolderKanban, FileText } from 'lucide-react';
import { ModuleGate } from '@/components/module-gate';
import { useChecklist, useToggleChecklistItem, useDeleteChecklist } from '@/modules/checklist/hooks/use-checklist';
import { useRouter } from 'next/navigation';
import type { ChecklistItem } from '@xenith/shared-types';

const BASE_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3001';

function formatDate(d: string | null | undefined) {
  if (!d) return null;
  return new Date(d).toLocaleDateString('es-CO', { day: 'numeric', month: 'long', year: 'numeric' });
}

const TYPE_LABELS: Record<string, string> = {
  RENTAL: 'Renta', SERVICE: 'Servicio', SALE: 'Venta', PRODUCT: 'Producto', CUSTOM: 'Personalizado',
};

export default function ChecklistDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const router = useRouter();

  const { data: checklist, isLoading } = useChecklist(id);
  const toggleItem = useToggleChecklistItem(id);
  const deleteChecklist = useDeleteChecklist();

  async function handleDownload() {
    const token = typeof window !== 'undefined' ? localStorage.getItem('access-token') : null;
    const res = await fetch(`${BASE_URL}/api/checklists/${id}/pdf`, {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    });
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `checklist-${checklist?.quote?.number ?? id}.pdf`;
    a.click();
    URL.revokeObjectURL(url);
  }

  async function handleDelete() {
    if (!confirm('¿Eliminar este checklist? Esta acción no se puede deshacer.')) return;
    await deleteChecklist.mutateAsync(id);
    router.push('/checklist');
  }

  if (isLoading) {
    return (
      <div className="space-y-4">
        {[1, 2, 3].map((i) => <div key={i} className="h-20 animate-pulse rounded-xl bg-white/5" />)}
      </div>
    );
  }

  if (!checklist) {
    return <div className="p-8 text-center text-slate-400">Checklist no encontrado</div>;
  }

  const items = checklist.items as ChecklistItem[];
  const checked = items.filter((i) => i.isChecked).length;
  const pct = items.length > 0 ? Math.round((checked / items.length) * 100) : 0;

  return (
    <ModuleGate moduleSlug="checklist">
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-wrap items-start gap-4">
          <Link href="/checklist" className="mt-1 rounded-lg p-2 text-slate-400 hover:bg-white/5 hover:text-white">
            <ArrowLeft size={18} />
          </Link>
          <div className="flex-1">
            <div className="flex flex-wrap items-center gap-3">
              <ClipboardList size={20} className="text-indigo-400" />
              <h1 className="text-xl font-bold text-white">{checklist.title}</h1>
              {checklist.project && (
                <span className="flex items-center gap-1 rounded-full border border-violet-500/30 bg-violet-500/10 px-2 py-0.5 text-xs text-violet-400">
                  <FolderKanban size={11} /> {checklist.project.title}
                </span>
              )}
            </div>
            <div className="mt-1 flex items-center gap-3 text-xs text-slate-400">
              <span className="flex items-center gap-1"><FileText size={11} /> {checklist.quote.number}</span>
              {checklist.eventDate && <span>{formatDate(checklist.eventDate)}</span>}
              {checklist.eventLocation && <span>{checklist.eventLocation}</span>}
            </div>
          </div>
          <div className="flex gap-2">
            <button
              onClick={handleDownload}
              className="flex items-center gap-2 rounded-xl border border-white/10 px-4 py-2 text-sm text-slate-300 hover:bg-white/5"
            >
              <Download size={15} /> Descargar PDF
            </button>
            <button
              onClick={handleDelete}
              disabled={deleteChecklist.isPending}
              className="flex items-center gap-1.5 rounded-xl border border-red-500/20 px-3 py-2 text-sm text-red-400 hover:bg-red-500/10"
            >
              <Trash2 size={14} />
            </button>
          </div>
        </div>

        {/* Progress */}
        <div className="rounded-xl border border-white/10 bg-white/5 p-5">
          <div className="flex items-center justify-between">
            <p className="text-sm text-slate-300">
              Progreso del evento
            </p>
            <span className="text-sm font-semibold text-white">{checked}/{items.length} ítems · {pct}%</span>
          </div>
          <div className="mt-3 h-2 overflow-hidden rounded-full bg-white/10">
            <div
              className="h-full rounded-full bg-emerald-500 transition-all duration-500"
              style={{ width: `${pct}%` }}
            />
          </div>
          {checklist.notes && (
            <p className="mt-3 text-xs text-slate-400">{checklist.notes}</p>
          )}
        </div>

        {/* Checklist table */}
        <div className="rounded-xl border border-white/10 bg-white/5 p-6">
          <h2 className="mb-4 text-sm font-semibold text-slate-300">
            Ítems del checklist
            <span className="ml-2 text-xs font-normal text-slate-500">
              (haz clic en el checkbox para marcar como verificado)
            </span>
          </h2>

          {items.length === 0 ? (
            <p className="py-8 text-center text-sm text-slate-400">No hay ítems en este checklist</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-white/10 text-left text-xs text-slate-500">
                    <th className="pb-2 pr-2 w-8">✓</th>
                    <th className="pb-2 pr-4">#</th>
                    <th className="pb-2 pr-4">Descripción</th>
                    <th className="pb-2 pr-4">Tipo</th>
                    <th className="pb-2 pr-4 text-right">Cant.</th>
                    <th className="pb-2 text-right">Días</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {items.map((item, idx) => (
                    <tr
                      key={item.id}
                      className={`group transition-colors ${item.isChecked ? 'opacity-60' : ''}`}
                    >
                      <td className="py-3 pr-2">
                        <button
                          onClick={() => toggleItem.mutate({ itemId: item.id, isChecked: !item.isChecked })}
                          className={`flex h-5 w-5 items-center justify-center rounded border transition-colors ${
                            item.isChecked
                              ? 'border-emerald-500 bg-emerald-500 text-white'
                              : 'border-white/20 hover:border-indigo-400'
                          }`}
                        >
                          {item.isChecked && (
                            <svg className="h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
                              <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                            </svg>
                          )}
                        </button>
                      </td>
                      <td className="py-3 pr-4 text-slate-500">{idx + 1}</td>
                      <td className={`py-3 pr-4 font-medium ${item.isChecked ? 'line-through text-slate-500' : 'text-white'}`}>
                        {item.description}
                        {item.notes && (
                          <div className="text-xs font-normal text-slate-500">{item.notes}</div>
                        )}
                      </td>
                      <td className="py-3 pr-4 text-slate-400">
                        {TYPE_LABELS[item.type] ?? item.type}
                      </td>
                      <td className="py-3 pr-4 text-right text-slate-300">{item.quantity}</td>
                      <td className="py-3 text-right text-slate-300">{item.days ?? '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Source link */}
        <div className="text-center">
          <Link
            href={`/quotes/${checklist.quoteId}`}
            className="text-xs text-slate-500 hover:text-indigo-400"
          >
            Ver cotización {checklist.quote.number} →
          </Link>
        </div>
      </div>
    </ModuleGate>
  );
}
