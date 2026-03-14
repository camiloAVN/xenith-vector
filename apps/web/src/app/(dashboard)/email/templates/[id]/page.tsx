'use client';

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { ArrowLeft, Save, Eye } from 'lucide-react';
import { ModuleGate } from '@/components/module-gate';
import { useTemplate, useCreateTemplate, useUpdateTemplate } from '@/modules/email/hooks/use-templates';
import { apiGet } from '@/lib/api-client';

const VARIABLES = ['firstName', 'lastName', 'companyName', 'eventTitle', 'eventDate'];

export default function TemplateEditorPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const isNew = id === 'new';
  const { data: template } = useTemplate(id);
  const create = useCreateTemplate();
  const update = useUpdateTemplate(id);

  const [name, setName] = useState('');
  const [subject, setSubject] = useState('');
  const [body, setBody] = useState('');
  const [preview, setPreview] = useState<{ subject: string; body: string } | null>(null);
  const [showPreview, setShowPreview] = useState(false);

  useEffect(() => {
    if (template) {
      setName(template.name);
      setSubject(template.subject);
      setBody(template.body);
    }
  }, [template]);

  async function handlePreview() {
    if (isNew) return;
    const data = await apiGet(`/email/templates/${id}/preview`);
    setPreview(data as { subject: string; body: string });
    setShowPreview(true);
  }

  async function handleSave() {
    if (isNew) {
      const created = await create.mutateAsync({ name, subject, body, variables: VARIABLES, isActive: true });
      router.push(`/email/templates/${(created as any).id}`);
    } else {
      await update.mutateAsync({ name, subject, body });
    }
  }

  function insertVariable(v: string) {
    setBody((b) => b + `{{${v}}}`);
  }

  return (
    <ModuleGate moduleSlug="email">
      <div className="space-y-6">
        <div className="flex items-center gap-3">
          <button onClick={() => router.back()} className="rounded-xl p-1.5 text-slate-400 hover:bg-white/5">
            <ArrowLeft size={18} />
          </button>
          <h1 className="text-2xl font-bold text-white">{isNew ? 'Nuevo Template' : 'Editar Template'}</h1>
          <div className="ml-auto flex gap-2">
            {!isNew && (
              <button onClick={handlePreview} className="flex items-center gap-2 rounded-xl border border-white/10 px-3 py-2 text-sm text-slate-300 hover:bg-white/5">
                <Eye size={14} /> Preview
              </button>
            )}
            <button onClick={handleSave} className="flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-sm text-white hover:bg-indigo-700">
              <Save size={14} /> Guardar
            </button>
          </div>
        </div>

        <div className="grid gap-6 lg:grid-cols-3">
          <div className="space-y-4 lg:col-span-2">
            <div>
              <label className="mb-1 block text-sm text-slate-400">Nombre del template</label>
              <input value={name} onChange={(e) => setName(e.target.value)} className="w-full rounded-xl border border-white/10 bg-slate-800 px-3 py-2 text-sm text-white" placeholder="Ej: Confirmación de Reserva" />
            </div>
            <div>
              <label className="mb-1 block text-sm text-slate-400">Asunto (puede usar variables)</label>
              <input value={subject} onChange={(e) => setSubject(e.target.value)} className="w-full rounded-xl border border-white/10 bg-slate-800 px-3 py-2 text-sm text-white" placeholder="Ej: Hola {{firstName}}, confirmamos tu evento" />
            </div>
            <div>
              <label className="mb-1 block text-sm text-slate-400">Cuerpo (HTML)</label>
              <textarea value={body} onChange={(e) => setBody(e.target.value)} rows={16} className="w-full rounded-xl border border-white/10 bg-slate-800 px-3 py-2 font-mono text-sm text-white" placeholder="<h2>Hola {{firstName}},</h2>..." />
            </div>
          </div>

          <div className="space-y-4">
            <div className="rounded-xl border border-white/10 bg-white/5 p-4">
              <h3 className="mb-3 text-sm font-semibold text-white">Variables disponibles</h3>
              <p className="mb-3 text-xs text-slate-400">Click para insertar en el cuerpo</p>
              <div className="flex flex-wrap gap-2">
                {VARIABLES.map((v) => (
                  <button key={v} onClick={() => insertVariable(v)} className="rounded-lg bg-indigo-500/20 px-2 py-1 text-xs text-indigo-300 hover:bg-indigo-500/30">
                    {`{{${v}}}`}
                  </button>
                ))}
              </div>
            </div>

            {showPreview && preview && (
              <div className="rounded-xl border border-white/10 bg-white/5 p-4">
                <h3 className="mb-2 text-sm font-semibold text-white">Preview</h3>
                <p className="mb-2 text-xs font-medium text-slate-300">{preview.subject}</p>
                <div className="rounded-lg bg-white p-3 text-sm text-gray-800" dangerouslySetInnerHTML={{ __html: preview.body }} />
              </div>
            )}
          </div>
        </div>
      </div>
    </ModuleGate>
  );
}
