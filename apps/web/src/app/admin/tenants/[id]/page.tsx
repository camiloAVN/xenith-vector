'use client';
import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { ArrowLeft, AlertTriangle } from 'lucide-react';
import { apiGet, apiPost } from '@/lib/api-client';
import { MODULE_CATALOG, type Tenant, type TenantModuleInfo } from '@xenith/shared-types';
import { canActivateModule } from '@/lib/module-loader';

type Tab = 'modules' | 'users' | 'activity' | 'usage';

interface TenantUser {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  isActive: boolean;
  role?: { name: string };
}

interface ActivityItem {
  id: string;
  action: string;
  createdAt: string;
  user?: { firstName: string; lastName: string };
}

export default function TenantDetailPage() {
  const { id } = useParams<{ id: string }>();
  const [tab, setTab] = useState<Tab>('modules');
  const [tenant, setTenant] = useState<Tenant | null>(null);
  const [modules, setModules] = useState<TenantModuleInfo[]>([]);
  const [users, setUsers] = useState<TenantUser[]>([]);
  const [activity, setActivity] = useState<ActivityItem[]>([]);
  const [usage, setUsage] = useState<Record<string, number> | null>(null);
  const [loading, setLoading] = useState(true);
  const [toggling, setToggling] = useState<string | null>(null);
  const [toastMsg, setToastMsg] = useState('');

  function showToast(msg: string) {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(''), 3500);
  }

  async function fetchData() {
    const [t, m] = await Promise.all([
      apiGet<Tenant>(`/tenants/${id}`),
      apiGet<TenantModuleInfo[]>(`/tenants/${id}/modules`),
    ]);
    setTenant(t);
    setModules(m);
    setLoading(false);
  }

  async function fetchUsers() {
    const u = await apiGet<TenantUser[]>(`/super-admin/tenants/${id}/users`).catch(() => []);
    setUsers(u as TenantUser[]);
  }

  async function fetchActivity() {
    const a = await apiGet<ActivityItem[]>(`/super-admin/tenants/${id}/activity`).catch(() => []);
    setActivity(a as ActivityItem[]);
  }

  async function fetchUsage() {
    const u = await apiGet<Record<string, number>>(`/super-admin/tenants/${id}/usage`).catch(() => null);
    setUsage(u as Record<string, number> | null);
  }

  useEffect(() => {
    fetchData();
  }, [id]);

  useEffect(() => {
    if (tab === 'users' && !users.length) fetchUsers();
  }, [tab]);

  useEffect(() => {
    if (tab === 'activity' && !activity.length) fetchActivity();
  }, [tab]);

  useEffect(() => {
    if (tab === 'usage' && !usage) fetchUsage();
  }, [tab]);

  const activeSet = new Set(modules.filter((m) => m.isActive).map((m) => m.moduleSlug));

  async function handleToggle(slug: string) {
    setToggling(slug);
    const isActive = activeSet.has(slug);
    const endpoint = `/tenants/${id}/modules/${slug}/${isActive ? 'deactivate' : 'activate'}`;
    try {
      await apiPost(endpoint);
      await fetchData();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Error');
    } finally {
      setToggling(null);
    }
  }

  if (loading) return <p className="text-sm text-gray-500">Cargando…</p>;
  if (!tenant) return <p className="text-sm text-red-500">Tenant no encontrado.</p>;

  const tabs: { key: Tab; label: string }[] = [
    { key: 'modules', label: 'Módulos' },
    { key: 'users', label: 'Usuarios' },
    { key: 'activity', label: 'Actividad' },
    { key: 'usage', label: 'Uso' },
  ];

  return (
    <div className="max-w-3xl">
      <div className="mb-6 flex items-center gap-3">
        <Link href="/admin/tenants" className="text-violet-600 hover:text-violet-800">
          <ArrowLeft size={20} />
        </Link>
        <div>
          <h1 className="text-2xl font-bold text-gray-900">{tenant.name}</h1>
          <p className="text-sm text-gray-500">
            {tenant.slug} · {tenant.plan} · {tenant.status}
          </p>
        </div>
      </div>

      {toastMsg && (
        <div className="mb-4 rounded-md bg-red-50 px-4 py-3 text-sm text-red-700">{toastMsg}</div>
      )}

      <div className="mb-6 flex gap-1 border-b border-gray-200">
        {tabs.map((t) => (
          <button
            key={t.key}
            onClick={() => setTab(t.key)}
            className={`border-b-2 px-4 py-2 text-sm font-medium transition-colors ${
              tab === t.key
                ? 'border-violet-600 text-violet-600'
                : 'border-transparent text-gray-500 hover:text-gray-700'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'modules' && (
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
                      <AlertTriangle size={11} /> Requiere: {missingDeps.join(', ')}
                    </p>
                  )}
                </div>
                <button
                  onClick={() => handleToggle(mod.slug)}
                  disabled={isToggling || (!isActive && !canActivate)}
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
      )}

      {tab === 'users' && (
        <div className="space-y-2">
          {users.length === 0 ? (
            <p className="text-sm text-gray-500">Sin usuarios.</p>
          ) : (
            users.map((u) => (
              <div
                key={u.id}
                className="flex items-center justify-between rounded-lg border border-gray-200 bg-white px-4 py-3"
              >
                <div>
                  <p className="text-sm font-medium text-gray-900">
                    {u.firstName} {u.lastName}
                  </p>
                  <p className="text-xs text-gray-500">
                    {u.email} · {u.role?.name}
                  </p>
                </div>
                <span
                  className={`rounded-full px-2 py-0.5 text-xs ${
                    u.isActive ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'
                  }`}
                >
                  {u.isActive ? 'Activo' : 'Inactivo'}
                </span>
              </div>
            ))
          )}
        </div>
      )}

      {tab === 'activity' && (
        <div className="space-y-1">
          {activity.length === 0 ? (
            <p className="text-sm text-gray-500">Sin actividad registrada.</p>
          ) : (
            activity.map((a) => (
              <div key={a.id} className="flex items-center justify-between border-b border-gray-100 py-2 text-sm">
                <div>
                  <span className="font-medium text-gray-900">
                    {a.user?.firstName} {a.user?.lastName}
                  </span>
                  <span className="ml-2 text-gray-500">{a.action}</span>
                </div>
                <span className="text-xs text-gray-400">{new Date(a.createdAt).toLocaleString('es-CO')}</span>
              </div>
            ))
          )}
        </div>
      )}

      {tab === 'usage' && usage && (
        <div className="grid grid-cols-3 gap-4">
          {Object.entries(usage).map(([key, val]) => (
            <div key={key} className="rounded-lg border border-gray-200 bg-white p-4 text-center">
              <p className="text-2xl font-bold text-gray-900">{val}</p>
              <p className="text-xs capitalize text-gray-500">{key}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
