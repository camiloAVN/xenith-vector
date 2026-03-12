'use client';

import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { ArrowLeft, AlertTriangle } from 'lucide-react';
import { apiGet, apiPost } from '@/lib/api-client';
import { MODULE_CATALOG, type Tenant, type TenantModuleInfo } from '@xenith/shared-types';
import { canActivateModule } from '@/lib/module-loader';

export default function TenantDetailPage() {
  const { id } = useParams<{ id: string }>();
  const [tenant, setTenant] = useState<Tenant | null>(null);
  const [modules, setModules] = useState<TenantModuleInfo[]>([]);
  const [loading, setLoading] = useState(true);
  const [toggling, setToggling] = useState<string | null>(null);
  const [toastMsg, setToastMsg] = useState('');

  function showToast(msg: string) {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(''), 3500);
  }

  async function fetchData() {
    const [t, m] = await Promise.all([
      apiGet<Tenant>(`/api/tenants/${id}`),
      apiGet<TenantModuleInfo[]>(`/api/tenants/${id}/modules`),
    ]);
    setTenant(t);
    setModules(m);
    setLoading(false);
  }

  useEffect(() => { fetchData(); }, [id]);

  const activeSet = new Set(modules.filter((m) => m.isActive).map((m) => m.moduleSlug));

  async function handleToggle(slug: string) {
    setToggling(slug);
    const isActive = activeSet.has(slug);
    const endpoint = `/api/tenants/${id}/modules/${slug}/${isActive ? 'deactivate' : 'activate'}`;
    try {
      await apiPost(endpoint);
      await fetchData();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Error al cambiar módulo');
    } finally {
      setToggling(null);
    }
  }

  if (loading) return <p className="text-sm text-gray-500">Cargando…</p>;
  if (!tenant) return <p className="text-sm text-red-500">Tenant no encontrado.</p>;

  return (
    <div className="max-w-2xl">
      <div className="mb-6 flex items-center gap-3">
        <Link href="/admin/tenants" className="text-violet-600 hover:text-violet-800">
          <ArrowLeft size={20} />
        </Link>
        <div>
          <h1 className="text-2xl font-bold text-gray-900">{tenant.name}</h1>
          <p className="text-sm text-gray-500">{tenant.slug} · {tenant.plan} · {tenant.status}</p>
        </div>
      </div>

      {toastMsg && (
        <div className="mb-4 rounded-md bg-red-50 px-4 py-3 text-sm text-red-700">{toastMsg}</div>
      )}

      <section>
        <h2 className="mb-3 text-base font-semibold text-gray-800">Módulos</h2>
        <div className="space-y-2">
          {MODULE_CATALOG.map((mod) => {
            const isActive = activeSet.has(mod.slug);
            const activeSlugs = [...activeSet];
            const canActivate = canActivateModule(activeSlugs, mod.slug);
            const isToggling = toggling === mod.slug;
            const missingDeps = mod.dependencies.filter((d) => !activeSet.has(d));

            return (
              <div
                key={mod.slug}
                className="flex items-center justify-between rounded-lg border border-gray-200 bg-white px-4 py-3"
              >
                <div className="min-w-0">
                  <p className="text-sm font-medium text-gray-900">{mod.name}</p>
                  <p className="text-xs text-gray-500">{mod.description}</p>
                  {!isActive && missingDeps.length > 0 && (
                    <p className="mt-0.5 flex items-center gap-1 text-xs text-amber-600">
                      <AlertTriangle size={11} />
                      Requiere: {missingDeps.join(', ')}
                    </p>
                  )}
                </div>

                <button
                  onClick={() => handleToggle(mod.slug)}
                  disabled={isToggling || (!isActive && !canActivate)}
                  title={!isActive && !canActivate ? `Activa primero: ${missingDeps.join(', ')}` : undefined}
                  className={`relative ml-4 h-6 w-11 flex-shrink-0 rounded-full transition-colors focus:outline-none disabled:opacity-50 ${
                    isActive ? 'bg-violet-600' : 'bg-gray-200'
                  }`}
                >
                  <span
                    className={`absolute top-0.5 left-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform ${
                      isActive ? 'translate-x-5' : 'translate-x-0'
                    }`}
                  />
                </button>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
