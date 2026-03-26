'use client';
import { useState, useEffect } from 'react';
import { useAuth } from '@/providers/auth-provider';
import { apiGet, apiPatch } from '@/lib/api-client';
import { ThemeSelector } from '@/components/theme-selector';
import { Camera, ImageIcon, X, Check } from 'lucide-react';

type Tab = 'general' | 'apariencia' | 'plantillas' | 'users' | 'roles' | 'billing';

interface TenantUser {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  isActive: boolean;
  role?: { name: string };
  roleId?: string;
}

interface Role {
  id: string;
  name: string;
  slug: string;
  description?: string;
}

interface PdfTemplate {
  logoBase64?: string | null;
  primaryColor?: string | null;
  companyName?: string | null;
  tagline?: string | null;
}

const PRESET_COLORS = [
  { label: 'Índigo', value: '#4F46E5' },
  { label: 'Azul', value: '#2563EB' },
  { label: 'Cielo', value: '#0284C7' },
  { label: 'Violeta', value: '#7C3AED' },
  { label: 'Fucsia', value: '#A21CAF' },
  { label: 'Rosa', value: '#DB2777' },
  { label: 'Rojo', value: '#DC2626' },
  { label: 'Naranja', value: '#EA580C' },
  { label: 'Ámbar', value: '#D97706' },
  { label: 'Esmeralda', value: '#059669' },
  { label: 'Verde', value: '#16A34A' },
  { label: 'Pizarra', value: '#475569' },
  { label: 'Negro', value: '#1E293B' },
];

function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => resolve(e.target?.result as string);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

function TemplatesTab() {
  const [template, setTemplate] = useState<PdfTemplate>({
    logoBase64: null,
    primaryColor: '#4F46E5',
    companyName: '',
    tagline: '',
  });
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [customColor, setCustomColor] = useState('');

  useEffect(() => {
    apiGet<PdfTemplate | null>('/pdf-template')
      .then((data) => {
        if (data) {
          setTemplate(data);
          if (data.primaryColor && !PRESET_COLORS.find((c) => c.value === data.primaryColor)) {
            setCustomColor(data.primaryColor);
          }
        }
      })
      .catch(() => null);
  }, []);

  async function handleLogoChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const base64 = await fileToBase64(file);
    setTemplate((t) => ({ ...t, logoBase64: base64 }));
  }

  function handleColorSelect(color: string) {
    setTemplate((t) => ({ ...t, primaryColor: color }));
    setCustomColor('');
  }

  function handleCustomColor(value: string) {
    setCustomColor(value);
    if (/^#[0-9A-Fa-f]{6}$/.test(value)) {
      setTemplate((t) => ({ ...t, primaryColor: value }));
    }
  }

  async function handleSave() {
    setSaving(true);
    try {
      await apiPatch('/pdf-template', {
        logoBase64: template.logoBase64 || undefined,
        primaryColor: template.primaryColor || undefined,
        companyName: template.companyName || undefined,
        tagline: template.tagline || undefined,
      });
      setSaved(true);
      setTimeout(() => setSaved(false), 2500);
    } finally {
      setSaving(false);
    }
  }

  const activeColor = template.primaryColor ?? '#4F46E5';

  return (
    <div className="max-w-2xl space-y-8">
      <div>
        <h2 className="text-sm font-semibold text-white">Plantillas de PDF</h2>
        <p className="mt-1 text-sm text-slate-400">
          Personaliza el encabezado y colores de tus cotizaciones, facturas y checklists.
        </p>
      </div>

      {/* Logo */}
      <div className="space-y-3">
        <label className="text-sm font-medium text-slate-300">Logo de la empresa</label>
        <div className="flex items-center gap-4">
          <div
            className="flex h-20 w-48 items-center justify-center overflow-hidden rounded-xl border border-white/10 bg-white/5"
            style={{ background: activeColor + '22' }}
          >
            {template.logoBase64 ? (
              <img src={template.logoBase64} alt="Logo" className="max-h-full max-w-full object-contain p-2" />
            ) : (
              <div className="flex flex-col items-center gap-1 text-center">
                <ImageIcon size={24} className="text-slate-600" />
                <span className="text-xs text-slate-600">Sin logo</span>
              </div>
            )}
          </div>
          <div className="space-y-2">
            <label className="flex cursor-pointer items-center gap-2 rounded-xl border border-white/10 px-3 py-2 text-sm text-slate-400 transition-colors hover:bg-white/5 hover:text-slate-200">
              <Camera size={14} />
              {template.logoBase64 ? 'Cambiar logo' : 'Subir logo'}
              <input type="file" accept="image/*" className="hidden" onChange={handleLogoChange} />
            </label>
            {template.logoBase64 && (
              <button
                onClick={() => setTemplate((t) => ({ ...t, logoBase64: null }))}
                className="flex items-center gap-1.5 text-xs text-red-400 hover:text-red-300"
              >
                <X size={12} /> Eliminar logo
              </button>
            )}
            <p className="text-xs text-slate-500">PNG o SVG transparente recomendado. Máx. 2 MB.</p>
          </div>
        </div>
      </div>

      {/* Color primario */}
      <div className="space-y-3">
        <label className="text-sm font-medium text-slate-300">Color principal del PDF</label>
        <p className="text-xs text-slate-500">Se usa en el encabezado, tabla y botón de totales.</p>

        {/* Preset swatches */}
        <div className="flex flex-wrap gap-2">
          {PRESET_COLORS.map((c) => (
            <button
              key={c.value}
              onClick={() => handleColorSelect(c.value)}
              title={c.label}
              className="relative h-8 w-8 rounded-full border-2 transition-transform hover:scale-110"
              style={{
                backgroundColor: c.value,
                borderColor: template.primaryColor === c.value ? 'white' : 'transparent',
              }}
            >
              {template.primaryColor === c.value && (
                <span className="absolute inset-0 flex items-center justify-center">
                  <Check size={14} className="text-white drop-shadow" />
                </span>
              )}
            </button>
          ))}
        </div>

        {/* Custom color input */}
        <div className="flex items-center gap-3">
          <input
            type="color"
            value={activeColor}
            onChange={(e) => handleCustomColor(e.target.value)}
            className="h-8 w-8 cursor-pointer rounded-lg border-0 bg-transparent p-0"
            title="Color personalizado"
          />
          <input
            type="text"
            value={customColor || activeColor}
            onChange={(e) => handleCustomColor(e.target.value)}
            placeholder="#4F46E5"
            maxLength={7}
            className="w-28 rounded-xl border border-white/10 bg-white/5 px-3 py-1.5 text-sm font-mono text-slate-200 focus:border-indigo-500 focus:outline-none"
          />
          <span className="text-xs text-slate-500">Color personalizado</span>
        </div>

        {/* Preview bar */}
        <div className="overflow-hidden rounded-xl" style={{ background: activeColor }}>
          <div className="flex items-center justify-between px-5 py-4">
            <div>
              <p className="text-base font-bold text-white">
                {template.companyName || 'Nombre de tu empresa'}
              </p>
              <p className="text-xs" style={{ color: 'rgba(255,255,255,0.75)' }}>
                {template.tagline || 'Sistema de Gestión'}
              </p>
            </div>
            <div className="text-right">
              <p className="text-lg font-bold text-white">COTIZACIÓN</p>
              <p className="text-xs" style={{ color: 'rgba(255,255,255,0.85)' }}>COT-0001</p>
            </div>
          </div>
        </div>
      </div>

      {/* Texto del encabezado */}
      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="mb-1.5 block text-sm font-medium text-slate-300">
            Nombre de la empresa <span className="font-normal text-slate-500">(opcional)</span>
          </label>
          <input
            type="text"
            value={template.companyName ?? ''}
            onChange={(e) => setTemplate((t) => ({ ...t, companyName: e.target.value }))}
            placeholder="Mi Empresa S.A.S."
            className="w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-sm text-slate-200 placeholder-slate-600 focus:border-indigo-500 focus:outline-none"
          />
          <p className="mt-1 text-xs text-slate-500">Deja vacío para usar el nombre del tenant.</p>
        </div>
        <div>
          <label className="mb-1.5 block text-sm font-medium text-slate-300">
            Subtítulo / Tagline <span className="font-normal text-slate-500">(opcional)</span>
          </label>
          <input
            type="text"
            value={template.tagline ?? ''}
            onChange={(e) => setTemplate((t) => ({ ...t, tagline: e.target.value }))}
            placeholder="Audio · Video · Iluminación"
            className="w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-sm text-slate-200 placeholder-slate-600 focus:border-indigo-500 focus:outline-none"
          />
        </div>
      </div>

      {/* Save */}
      <div className="flex items-center gap-3 border-t border-white/10 pt-4">
        <button
          onClick={handleSave}
          disabled={saving}
          className="flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-60"
        >
          {saving ? 'Guardando...' : saved ? <><Check size={15} /> Guardado</> : 'Guardar plantilla'}
        </button>
        {saved && <span className="text-sm text-emerald-400">Los cambios se aplicarán al próximo PDF.</span>}
      </div>
    </div>
  );
}

export default function SettingsPage() {
  const { user } = useAuth();
  const [tab, setTab] = useState<Tab>('general');
  const [users, setUsers] = useState<TenantUser[]>([]);
  const [roles, setRoles] = useState<Role[]>([]);

  useEffect(() => {
    if (tab === 'users' && !users.length) {
      apiGet<TenantUser[]>('/users')
        .then((d) => setUsers(d as TenantUser[]))
        .catch(() => null);
    }
    if (tab === 'roles' && !roles.length) {
      apiGet<Role[]>('/roles')
        .then((d) => setRoles(d as Role[]))
        .catch(() => null);
    }
  }, [tab]);

  const tabs: { key: Tab; label: string }[] = [
    { key: 'general', label: 'General' },
    { key: 'apariencia', label: 'Apariencia' },
    { key: 'plantillas', label: 'Plantillas' },
    { key: 'users', label: 'Usuarios' },
    { key: 'roles', label: 'Roles' },
    { key: 'billing', label: 'Facturación' },
  ];

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-white">Configuración</h1>

      <div className="flex gap-1 border-b border-white/10">
        {tabs.map((t) => (
          <button
            key={t.key}
            onClick={() => setTab(t.key)}
            className={`border-b-2 px-4 py-2 text-sm font-medium transition-colors ${
              tab === t.key
                ? 'border-indigo-500 text-indigo-400'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'general' && (
        <div className="max-w-md space-y-4">
          <div className="rounded-xl border border-white/10 bg-white/5 p-4">
            <h2 className="mb-3 text-sm font-semibold text-white">Información de la Organización</h2>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-slate-400">Plan</span>
                <span className="font-medium text-white">{user?.role ?? '—'}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Usuario</span>
                <span className="font-medium text-white">{user?.email ?? '—'}</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {tab === 'apariencia' && (
        <div className="max-w-2xl space-y-4">
          <div>
            <h2 className="text-sm font-semibold text-white">Personalización del Panel</h2>
            <p className="mt-1 text-sm text-slate-400">
              Elige el tema que mejor se adapte a ti. Tu preferencia se guarda en este dispositivo.
            </p>
          </div>
          <ThemeSelector />
        </div>
      )}

      {tab === 'plantillas' && <TemplatesTab />}

      {tab === 'users' && (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-white">Usuarios del Tenant</h2>
          </div>
          {users.length === 0 ? (
            <p className="text-sm text-slate-500">Cargando usuarios...</p>
          ) : (
            <div className="space-y-2">
              {users.map((u) => (
                <div
                  key={u.id}
                  className="flex items-center justify-between rounded-xl border border-white/10 bg-white/5 px-4 py-3"
                >
                  <div>
                    <p className="text-sm font-medium text-white">
                      {u.firstName} {u.lastName}
                    </p>
                    <p className="text-xs text-slate-400">
                      {u.email} · {u.role?.name ?? u.roleId}
                    </p>
                  </div>
                  <span
                    className={`rounded-full px-2 py-0.5 text-xs ${
                      u.isActive ? 'bg-green-500/20 text-green-400' : 'bg-red-500/20 text-red-400'
                    }`}
                  >
                    {u.isActive ? 'Activo' : 'Inactivo'}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {tab === 'roles' && (
        <div className="space-y-3">
          <h2 className="text-sm font-semibold text-white">Roles</h2>
          {roles.length === 0 ? (
            <p className="text-sm text-slate-500">Cargando roles...</p>
          ) : (
            <div className="space-y-2">
              {roles.map((r) => (
                <div key={r.id} className="rounded-xl border border-white/10 bg-white/5 px-4 py-3">
                  <p className="text-sm font-medium text-white">{r.name}</p>
                  <p className="text-xs text-slate-400">{r.description ?? r.slug}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {tab === 'billing' && (
        <div className="rounded-xl border border-dashed border-white/10 p-12 text-center">
          <p className="text-slate-400">Próximamente — gestión de plan y facturación.</p>
        </div>
      )}
    </div>
  );
}
