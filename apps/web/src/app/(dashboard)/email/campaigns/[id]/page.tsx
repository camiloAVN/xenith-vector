'use client';

import { useParams, useRouter } from 'next/navigation';
import { ArrowLeft, Send } from 'lucide-react';
import { ModuleGate } from '@/components/module-gate';
import { useCampaign, useCampaignStats, useSendCampaign } from '@/modules/email/hooks/use-campaigns';
export default function CampaignDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { data: campaign } = useCampaign(id);
  const { data: stats } = useCampaignStats(id);
  const sendCampaign = useSendCampaign();

  if (!campaign) return <div className="text-slate-400">Cargando...</div>;

  return (
    <ModuleGate moduleSlug="email">
      <div className="space-y-6">
        <div className="flex items-center gap-3">
          <button onClick={() => router.back()} className="rounded-xl p-1.5 text-slate-400 hover:bg-white/5"><ArrowLeft size={18} /></button>
          <div>
            <h1 className="text-2xl font-bold text-white">{campaign.name}</h1>
            <p className="text-sm text-slate-400">Template: {campaign.template?.name}</p>
          </div>
          {campaign.status === 'DRAFT' && (
            <button
              onClick={() => sendCampaign.mutate(id)}
              className="ml-auto flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-sm text-white hover:bg-indigo-700"
            >
              <Send size={14} /> Enviar Campaña
            </button>
          )}
        </div>

        {campaign.status === 'SENT' && stats && (
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
            {[
              { label: 'Total Destinatarios', value: stats.totalRecipients },
              { label: 'Enviados', value: stats.sentCount },
              { label: 'Tasa de Envío', value: `${stats.sentRate}%` },
              { label: 'Tasa de Apertura', value: `${stats.openRate}%` },
            ].map(({ label, value }) => (
              <div key={label} className="rounded-xl border border-white/10 bg-white/5 p-4">
                <p className="text-xs text-slate-400">{label}</p>
                <p className="mt-1 text-2xl font-bold text-white">{value}</p>
              </div>
            ))}
          </div>
        )}

        <div className="rounded-xl border border-white/10 bg-white/5 p-4">
          <h3 className="mb-3 text-sm font-semibold text-white">Detalles</h3>
          <dl className="space-y-2">
            <div className="flex justify-between text-sm">
              <dt className="text-slate-400">Estado</dt>
              <dd className="text-white">{campaign.status}</dd>
            </div>
            <div className="flex justify-between text-sm">
              <dt className="text-slate-400">Template</dt>
              <dd className="text-white">{campaign.template?.name}</dd>
            </div>
            {campaign.sentAt && (
              <div className="flex justify-between text-sm">
                <dt className="text-slate-400">Enviado</dt>
                <dd className="text-white">{new Date(campaign.sentAt).toLocaleString('es-CO')}</dd>
              </div>
            )}
          </dl>
        </div>
      </div>
    </ModuleGate>
  );
}
