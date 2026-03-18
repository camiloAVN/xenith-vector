'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Plus, ChevronRight, Eye, EyeOff } from 'lucide-react';
import { apiGet, apiPost } from '@/lib/api-client';
import { useToast } from '@/providers/toast-provider';
import type { Tenant } from '@xenith/shared-types';

const STATUS_BADGE: Record<string, string> = {
  ACTIVE: 'bg-green-100 text-green-700',
  SUSPENDED: 'bg-red-100 text-red-700',
  TRIAL: 'bg-amber-100 text-amber-700',
};

const PLAN_LABELS: Record<string, string> = {
  STARTER: 'Starter',
  BUSINESS: 'Business',
  AUDIOVISUAL_PRO: 'Audiovisual Pro',
  WEDDING_SUITE: 'Wedding Suite',
  ENTERPRISE: 'Enterprise',
};

interface CreateTenantForm {
  name: string;
  slug: string;
  plan: string;
  logoUrl: string;
  adminEmail: string;
  adminPassword: string;
  adminFirstName: string;
  adminLastName: string;
}

const EMPTY_FORM: CreateTenantForm = {
  name: '', slug: '', plan: 'STARTER', logoUrl: '',
  adminEmail: '', adminPassword: '', adminFirstName: '', adminLastName: '',
};

export default function TenantsPage() {
  const { toast } = useToast();
  const [tenants, setTenants] = useState<Tenant[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState<CreateTenantForm>(EMPTY_FORM);
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  async function fetchTenants() {
    try {
      const data = await apiGet<Tenant[]>('/tenants');
      setTenants(data);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { fetchTenants(); }, []);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    try {
      await apiPost('/tenants', {
        name: form.name,
        slug: form.slug,
        plan: form.plan,
        ...(form.logoUrl ? { logoUrl: form.logoUrl } : {}),
        ...(form.adminEmail ? { adminEmail: form.adminEmail } : {}),
        ...(form.adminPassword ? { adminPassword: form.adminPassword } : {}),
        ...(form.adminFirstName ? { adminFirstName: form.adminFirstName } : {}),
        ...(form.adminLastName ? { adminLastName: form.adminLastName } : {}),
      });
      setShowModal(false);
      setForm(EMPTY_FORM);
      toast.success('Tenant creado', { description: form.name });
      await fetchTenants();
    } catch (err) {
      toast.error('Error al crear tenant', { description: err instanceof Error ? err.message : undefined });
    } finally {
      setSubmitting(false);
    }
  }

  async function handleSuspend(id: string) {
    try {
      await apiPost(`/tenants/${id}/suspend`);
      toast.success('Tenant suspendido');
      await fetchTenants();
    } catch (err) {
      toast.error('Error al suspender', { description: err instanceof Error ? err.message : undefined });
    }
  }

  async function handleReactivate(id: string) {
    try {
      await apiPost(`/tenants/${id}/reactivate`);
      toast.success('Tenant reactivado');
      await fetchTenants();
    } catch (err) {
      toast.error('Error al reactivar', { description: err instanceof Error ? err.message : undefined });
    }
  }

  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">Tenants</h1>
        <button
          onClick={() => setShowModal(true)}
          className="flex items-center gap-2 rounded-md bg-violet-600 px-4 py-2 text-sm font-semibold text-white hover:bg-violet-700"
        >
          <Plus size={16} />
          Crear Tenant
        </button>
      </div>

      <div className="overflow-hidden rounded-lg border border-gray-200 bg-white shadow-sm">
        {loading ? (
          <p className="p-6 text-sm text-gray-500">Cargando…</p>
        ) : (
          <table className="w-full text-sm">
            <thead className="border-b border-gray-200 bg-gray-50">
              <tr>
                {['Nombre', 'Slug', 'Plan', 'Status', 'Creado', 'Acciones'].map((h) => (
                  <th key={h} className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-500">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {tenants.map((t) => (
                <tr key={t.id} className="hover:bg-gray-50">
                  <td className="px-4 py-3 font-medium text-gray-900">{t.name}</td>
                  <td className="px-4 py-3 font-mono text-gray-500">{t.slug}</td>
                  <td className="px-4 py-3 text-gray-600">{PLAN_LABELS[t.plan] ?? t.plan}</td>
                  <td className="px-4 py-3">
                    <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${STATUS_BADGE[t.status] ?? 'bg-gray-100 text-gray-600'}`}>
                      {t.status}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-gray-500">
                    {new Date(t.createdAt).toLocaleDateString('es-MX')}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2">
                      {t.status !== 'SUSPENDED' ? (
                        <button
                          onClick={() => handleSuspend(t.id)}
                          className="rounded px-2 py-1 text-xs font-medium text-red-600 hover:bg-red-50"
                        >
                          Suspender
                        </button>
                      ) : (
                        <button
                          onClick={() => handleReactivate(t.id)}
                          className="rounded px-2 py-1 text-xs font-medium text-green-600 hover:bg-green-50"
                        >
                          Reactivar
                        </button>
                      )}
                      <Link
                        href={`/admin/tenants/${t.id}`}
                        className="flex items-center gap-1 rounded px-2 py-1 text-xs font-medium text-violet-600 hover:bg-violet-50"
                      >
                        Ver <ChevronRight size={12} />
                      </Link>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 px-4">
          <div className="w-full max-w-lg rounded-lg bg-white shadow-xl">
            <div className="border-b border-gray-200 px-6 py-4">
              <h2 className="text-lg font-semibold text-gray-900">Crear Tenant</h2>
            </div>

            <form onSubmit={handleCreate}>
              <div className="max-h-[70vh] overflow-y-auto px-6 py-4 space-y-4">

                {/* Tenant info */}
                <div>
                  <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-gray-400">Información del tenant</p>
                  <div className="space-y-3">
                    {([
                      { id: 'name', label: 'Nombre *', type: 'text', placeholder: 'Mi Empresa' },
                      { id: 'slug', label: 'Slug *', type: 'text', placeholder: 'mi-empresa' },
                      { id: 'logoUrl', label: 'Logo URL (opcional)', type: 'url', placeholder: 'https://...' },
                    ] as const).map(({ id, label, type, placeholder }) => (
                      <div key={id}>
                        <label className="block text-sm font-medium text-gray-700">{label}</label>
                        <input
                          type={type}
                          required={id !== 'logoUrl'}
                          value={form[id]}
                          onChange={(e) => setForm((f) => ({ ...f, [id]: e.target.value }))}
                          placeholder={placeholder}
                          className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-violet-500 focus:outline-none focus:ring-1 focus:ring-violet-500"
                        />
                      </div>
                    ))}
                    <div>
                      <label className="block text-sm font-medium text-gray-700">Plan *</label>
                      <select
                        value={form.plan}
                        onChange={(e) => setForm((f) => ({ ...f, plan: e.target.value }))}
                        className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-violet-500 focus:outline-none focus:ring-1 focus:ring-violet-500"
                      >
                        {Object.entries(PLAN_LABELS).map(([val, lbl]) => (
                          <option key={val} value={val}>{lbl}</option>
                        ))}
                      </select>
                    </div>
                  </div>
                </div>

                {/* Admin user */}
                <div className="border-t border-gray-100 pt-4">
                  <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-gray-400">Cuenta de administrador <span className="normal-case font-normal text-gray-400">(opcional)</span></p>
                  <div className="space-y-3">
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-sm font-medium text-gray-700">Nombre</label>
                        <input
                          type="text"
                          value={form.adminFirstName}
                          onChange={(e) => setForm((f) => ({ ...f, adminFirstName: e.target.value }))}
                          placeholder="Juan"
                          className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-violet-500 focus:outline-none focus:ring-1 focus:ring-violet-500"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700">Apellido</label>
                        <input
                          type="text"
                          value={form.adminLastName}
                          onChange={(e) => setForm((f) => ({ ...f, adminLastName: e.target.value }))}
                          placeholder="Pérez"
                          className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-violet-500 focus:outline-none focus:ring-1 focus:ring-violet-500"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700">Correo electrónico</label>
                      <input
                        type="email"
                        value={form.adminEmail}
                        onChange={(e) => setForm((f) => ({ ...f, adminEmail: e.target.value }))}
                        placeholder="admin@empresa.com"
                        className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-violet-500 focus:outline-none focus:ring-1 focus:ring-violet-500"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700">
                        Contraseña{form.adminEmail && ' *'}
                      </label>
                      <div className="relative mt-1">
                        <input
                          type={showPassword ? 'text' : 'password'}
                          value={form.adminPassword}
                          onChange={(e) => setForm((f) => ({ ...f, adminPassword: e.target.value }))}
                          required={!!form.adminEmail}
                          placeholder="••••••••"
                          autoComplete="new-password"
                          className="block w-full rounded-md border border-gray-300 px-3 py-2 pr-9 text-sm focus:border-violet-500 focus:outline-none focus:ring-1 focus:ring-violet-500 [&::-ms-reveal]:hidden [&::-ms-clear]:hidden"
                        />
                        <button
                          type="button"
                          tabIndex={-1}
                          onClick={() => setShowPassword((v) => !v)}
                          className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                        >
                          {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              <div className="flex justify-end gap-3 border-t border-gray-200 px-6 py-4">
                <button
                  type="button"
                  onClick={() => { setShowModal(false); setForm(EMPTY_FORM); setShowPassword(false); }}
                  className="rounded-md px-4 py-2 text-sm font-medium text-gray-600 hover:bg-gray-100"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="rounded-md bg-violet-600 px-4 py-2 text-sm font-semibold text-white hover:bg-violet-700 disabled:opacity-60"
                >
                  {submitting ? 'Creando…' : 'Crear Tenant'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
