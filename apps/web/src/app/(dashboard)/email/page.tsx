'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Plus, Mail, Send, Eye, Trash2 } from 'lucide-react';
import { ModuleGate } from '@/components/module-gate';
import { useTemplates, useDeleteTemplate } from '@/modules/email/hooks/use-templates';
import { useCampaigns, useSendCampaign } from '@/modules/email/hooks/use-campaigns';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';

const STATUS_COLORS: Record<string, string> = {
  DRAFT: 'bg-slate-500/20 text-slate-300',
  SCHEDULED: 'bg-blue-500/20 text-blue-300',
  SENDING: 'bg-yellow-500/20 text-yellow-300',
  SENT: 'bg-green-500/20 text-green-300',
  CANCELLED: 'bg-red-500/20 text-red-300',
};

export default function EmailPage() {
  const router = useRouter();
  const [tab, setTab] = useState<'templates' | 'campaigns'>('templates');
  const { data: templates = [], isLoading: tLoading } = useTemplates();
  const { data: campaigns = [], isLoading: cLoading } = useCampaigns();
  const deleteTemplate = useDeleteTemplate();
  const sendCampaign = useSendCampaign();

  return (
    <ModuleGate moduleSlug="email">
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-bold text-white">Correos</h1>
          <button
            onClick={() => router.push(tab === 'templates' ? '/email/templates/new' : '/email/campaigns/new')}
            className="flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700"
          >
            <Plus size={15} />
            {tab === 'templates' ? 'Nuevo Template' : 'Nueva Campaña'}
          </button>
        </div>

        <div className="flex gap-1 rounded-xl bg-white/5 p-1 w-fit">
          {(['templates', 'campaigns'] as const).map((t) => (
            <button
              key={t}
              onClick={() => setTab(t)}
              className={`rounded-lg px-4 py-1.5 text-sm font-medium transition-colors ${
                tab === t ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              {t === 'templates' ? 'Templates' : 'Campañas'}
            </button>
          ))}
        </div>

        {tab === 'templates' && (
          <div className="space-y-3">
            {tLoading ? (
              <div className="text-slate-400">Cargando...</div>
            ) : templates.length === 0 ? (
              <div className="rounded-xl border border-dashed border-white/10 p-12 text-center text-slate-400">
                No hay templates. Crea uno para empezar.
              </div>
            ) : (
              templates.map((t) => (
                <div
                  key={t.id}
                  className="flex items-center justify-between rounded-xl border border-white/10 bg-white/5 p-4"
                >
                  <div className="flex items-center gap-3">
                    <Mail size={18} className="text-indigo-400" />
                    <div>
                      <p className="font-medium text-white">{t.name}</p>
                      <p className="text-sm text-slate-400">{t.subject}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-slate-500">{format(new Date(t.createdAt), 'd MMM yyyy', { locale: es })}</span>
                    <button
                      onClick={() => router.push(`/email/templates/${t.id}`)}
                      className="rounded-lg p-1.5 text-slate-400 hover:bg-white/5 hover:text-slate-200"
                    >
                      <Eye size={14} />
                    </button>
                    <button
                      onClick={() => deleteTemplate.mutate(t.id)}
                      className="rounded-lg p-1.5 text-slate-400 hover:bg-white/5 hover:text-red-400"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {tab === 'campaigns' && (
          <div className="space-y-3">
            {cLoading ? (
              <div className="text-slate-400">Cargando...</div>
            ) : campaigns.length === 0 ? (
              <div className="rounded-xl border border-dashed border-white/10 p-12 text-center text-slate-400">
                No hay campañas.
              </div>
            ) : (
              campaigns.map((c) => (
                <div
                  key={c.id}
                  className="flex items-center justify-between rounded-xl border border-white/10 bg-white/5 p-4 cursor-pointer hover:bg-white/8"
                  onClick={() => router.push(`/email/campaigns/${c.id}`)}
                >
                  <div>
                    <p className="font-medium text-white">{c.name}</p>
                    <p className="text-sm text-slate-400">{c.template?.name ?? '—'}</p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${STATUS_COLORS[c.status] ?? 'bg-slate-500/20 text-slate-300'}`}>
                      {c.status}
                    </span>
                    <div className="text-right text-xs text-slate-400">
                      <p>{c.sentCount} enviados</p>
                      <p>{c.openedCount} abiertos</p>
                    </div>
                    {c.status === 'DRAFT' && (
                      <button
                        onClick={(e) => { e.stopPropagation(); sendCampaign.mutate(c.id); }}
                        className="flex items-center gap-1 rounded-lg bg-indigo-600 px-2 py-1 text-xs text-white hover:bg-indigo-700"
                      >
                        <Send size={11} />
                        Enviar
                      </button>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        )}
      </div>
    </ModuleGate>
  );
}
