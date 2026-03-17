'use client';
import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { ArrowLeft, AlertTriangle, Pencil, Trash2, X, Check, Crown } from 'lucide-react';
import { apiGet, apiPost, apiPatch, apiDelete } from '@/lib/api-client';
import { MODULE_CATALOG, type Tenant, type TenantModuleInfo } from '@xenith/shared-types';
import { canActivateModule } from '@/lib/module-loader';

type Tab = 'info' | 'modules' | 'users' | 'activity' | 'usage';

interface AdminUser {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  role: { name: string; slug: string };
}

interface TenantUser {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  isActive: boolean;
  isOwner: boolean;
  role?: { name: string };
}

interface ActivityItem {
  id: string;
  action: string;
  createdAt: string;
  user?: { firstName: string; lastName: string };
}

const PLAN_LABELS: Record<string, string> = {
  STARTER: 'Starter',
  BUSINESS: 'Business',
  AUDIOVISUAL_PRO: 'Audiovisual Pro',
  WEDDING_SUITE: 'Wedding Suite',
  ENTERPRISE: 'Enterprise',
};

const STATUS_LABELS: Record<string, string> = {
  ACTIVE: 'Activo',
  SUSPENDED: 'Suspendido',
  TRIAL: 'Trial',
};

function Field({
  label,
  value,
  editing,
  onChange,
  type = 'text',
}: {
  label: string;
  value: string;
  editing: boolean;
  onChange: (v: string) => void;
  type?: string;
}) {
  return (
    <div>
      <label className="block text-xs font-medium text-gray-500">{label}</label>
      {editing ? (
        <input
          type={type}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-1.5 text-sm focus:border-violet-500 focus:outline-none focus:ring-1 focus:ring-violet-500"
        />
      ) : (
        <p className="mt-1 text-sm text-gray-900">{value || '—'}</p>
      )}
    </div>
  );
}

export default function TenantDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const [tab, setTab] = useState<Tab>('info');
  const [tenant, setTenant] = useState<Tenant | null>(null);
  const [adminUser, setAdminUser] = useState<AdminUser | null>(null);
  const [modules, setModules] = useState<TenantModuleInfo[]>([]);
  const [users, setUsers] = useState<TenantUser[]>([]);
  const [activity, setActivity] = useState<ActivityItem[]>([]);
  const [usage, setUsage] = useState<Record<string, number> | null>(null);
  const [loading, setLoading] = useState(true);
  const [toggling, setToggling] = useState<string | null>(null);
  const [toastMsg, setToastMsg] = useState('');
  const [toastType, setToastType] = useState<'error' | 'success'>('error');

  // Tenant edit state
  const [editingTenant, setEditingTenant] = useState(false);
  const [tenantForm, setTenantForm] = useState({ name: '', plan: '', status: '', logoUrl: '' });
  const [savingTenant, setSavingTenant] = useState(false);

  // Admin user edit state
  const [editingAdmin, setEditingAdmin] = useState(false);
  const [adminForm, setAdminForm] = useState({ firstName: '', lastName: '', email: '' });
  const [savingAdmin, setSavingAdmin] = useState(false);

  // Delete state
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [deleting, setDeleting] = useState(false);

  function showToast(msg: string, type: 'error' | 'success' = 'error') {
    setToastMsg(msg);
    setToastType(type);
    setTimeout(() => setToastMsg(''), 3500);
  }

  async function fetchData() {
    const [t, m, a] = await Promise.all([
      apiGet<Tenant>(`/tenants/${id}`),
      apiGet<TenantModuleInfo[]>(`/tenants/${id}/modules`),
      apiGet<AdminUser | null>(`/tenants/${id}/admin-user`).catch(() => null),
    ]);
    setTenant(t);
    setModules(m);
    setAdminUser(a as AdminUser | null);
    setTenantForm({ name: t.name, plan: t.plan, status: t.status, logoUrl: t.logoUrl ?? '' });
    if (a) setAdminForm({ firstName: (a as AdminUser).firstName, lastName: (a as AdminUser).lastName, email: (a as AdminUser).email });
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

  useEffect(() => { fetchData(); }, [id]);
  useEffect(() => { if (tab === 'users' && !users.length) fetchUsers(); }, [tab]);
  useEffect(() => { if (tab === 'activity' && !activity.length) fetchActivity(); }, [tab]);
  useEffect(() => { if (tab === 'usage' && !usage) fetchUsage(); }, [tab]);

  const activeSet = new Set(modules.filter((m) => m.isActive).map((m) => m.moduleSlug));

  async function handleToggle(slug: string) {
    setToggling(slug);
    const isActive = activeSet.has(slug);
    try {
      await apiPost(`/tenants/${id}/modules/${slug}/${isActive ? 'deactivate' : 'activate'}`);
      await fetchData();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Error');
    } finally {
      setToggling(null);
    }
  }

  async function handleSaveTenant() {
    setSavingTenant(true);
    try {
      const updated = await apiPatch<Tenant>(`/tenants/${id}`, {
        name: tenantForm.name,
        plan: tenantForm.plan,
        status: tenantForm.status,
        ...(tenantForm.logoUrl ? { logoUrl: tenantForm.logoUrl } : {}),
      });
      setTenant(updated);
      setEditingTenant(false);
      showToast('Tenant actualizado', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Error al guardar');
    } finally {
      setSavingTenant(false);
    }
  }

  async function handleSaveAdmin() {
    if (!adminUser) return;
    setSavingAdmin(true);
    try {
      const updated = await apiPatch<AdminUser>(`/tenants/${id}/admin-user/${adminUser.id}`, adminForm);
      setAdminUser(updated);
      setEditingAdmin(false);
      showToast('Usuario actualizado', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Error al guardar');
    } finally {
      setSavingAdmin(false);
    }
  }

  async function handleDelete() {
    setDeleting(true);
    try {
      await apiDelete(`/tenants/${id}`);
      router.push('/admin/tenants');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Error al eliminar');
      setDeleting(false);
      setShowDeleteConfirm(false);
    }
  }

  if (loading) return <p className="text-sm text-gray-500">Cargando…</p>;
  if (!tenant) return <p className="text-sm text-red-500">Tenant no encontrado.</p>;

  const tabs: { key: Tab; label: string }[] = [
    { key: 'info', label: 'Información' },
    { key: 'modules', label: 'Módulos' },
    { key: 'users', label: 'Usuarios' },
    { key: 'activity', label: 'Actividad' },
    { key: 'usage', label: 'Uso' },
  ];

  return (
    <div className="max-w-3xl">
      <div className="mb-6 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Link href="/admin/tenants" className="text-violet-600 hover:text-violet-800">
            <ArrowLeft size={20} />
          </Link>
          <div>
            <h1 className="text-2xl font-bold text-gray-900">{tenant.name}</h1>
            <p className="text-sm text-gray-500">
              {tenant.slug} · {PLAN_LABELS[tenant.plan] ?? tenant.plan} · {STATUS_LABELS[tenant.status] ?? tenant.status}
            </p>
          </div>
        </div>
        <button
          onClick={() => setShowDeleteConfirm(true)}
          className="flex items-center gap-1.5 rounded-md border border-red-200 px-3 py-1.5 text-sm font-medium text-red-600 hover:bg-red-50"
        >
          <Trash2 size={15} />
          Eliminar
        </button>
      </div>

      {toastMsg && (
        <div className={`mb-4 rounded-md px-4 py-3 text-sm ${toastType === 'success' ? 'bg-green-50 text-green-700' : 'bg-red-50 text-red-700'}`}>
          {toastMsg}
        </div>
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

      {/* INFO TAB */}
      {tab === 'info' && (
        <div className="space-y-5">
          {/* Tenant info card */}
          <div className="rounded-lg border border-gray-200 bg-white p-5">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-sm font-semibold text-gray-700">Datos del tenant</h2>
              {editingTenant ? (
                <div className="flex gap-2">
                  <button
                    onClick={() => { setEditingTenant(false); setTenantForm({ name: tenant.name, plan: tenant.plan, status: tenant.status, logoUrl: tenant.logoUrl ?? '' }); }}
                    className="flex items-center gap-1 rounded-md px-3 py-1.5 text-xs font-medium text-gray-500 hover:bg-gray-100"
                  >
                    <X size={13} /> Cancelar
                  </button>
                  <button
                    onClick={handleSaveTenant}
                    disabled={savingTenant}
                    className="flex items-center gap-1 rounded-md bg-violet-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-violet-700 disabled:opacity-60"
                  >
                    <Check size={13} /> {savingTenant ? 'Guardando…' : 'Guardar'}
                  </button>
                </div>
              ) : (
                <button
                  onClick={() => setEditingTenant(true)}
                  className="flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium text-violet-600 hover:bg-violet-50"
                >
                  <Pencil size={13} /> Editar
                </button>
              )}
            </div>
            <div className="grid grid-cols-2 gap-4">
              <Field label="Nombre" value={tenantForm.name} editing={editingTenant} onChange={(v) => setTenantForm((f) => ({ ...f, name: v }))} />
              <div>
                <label className="block text-xs font-medium text-gray-500">Slug</label>
                <p className="mt-1 font-mono text-sm text-gray-500">{tenant.slug}</p>
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-500">Plan</label>
                {editingTenant ? (
                  <select
                    value={tenantForm.plan}
                    onChange={(e) => setTenantForm((f) => ({ ...f, plan: e.target.value }))}
                    className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-1.5 text-sm focus:border-violet-500 focus:outline-none focus:ring-1 focus:ring-violet-500"
                  >
                    {Object.entries(PLAN_LABELS).map(([val, lbl]) => (
                      <option key={val} value={val}>{lbl}</option>
                    ))}
                  </select>
                ) : (
                  <p className="mt-1 text-sm text-gray-900">{PLAN_LABELS[tenant.plan] ?? tenant.plan}</p>
                )}
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-500">Estado</label>
                {editingTenant ? (
                  <select
                    value={tenantForm.status}
                    onChange={(e) => setTenantForm((f) => ({ ...f, status: e.target.value }))}
                    className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-1.5 text-sm focus:border-violet-500 focus:outline-none focus:ring-1 focus:ring-violet-500"
                  >
                    <option value="ACTIVE">Activo</option>
                    <option value="SUSPENDED">Suspendido</option>
                    <option value="TRIAL">Trial</option>
                  </select>
                ) : (
                  <p className="mt-1 text-sm text-gray-900">{STATUS_LABELS[tenant.status] ?? tenant.status}</p>
                )}
              </div>
              <div className="col-span-2">
                <Field label="Logo URL" value={tenantForm.logoUrl} editing={editingTenant} onChange={(v) => setTenantForm((f) => ({ ...f, logoUrl: v }))} />
              </div>
            </div>
          </div>

          {/* Admin user card */}
          <div className="rounded-lg border border-gray-200 bg-white p-5">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-sm font-semibold text-gray-700">Administrador</h2>
              {adminUser && (
                editingAdmin ? (
                  <div className="flex gap-2">
                    <button
                      onClick={() => { setEditingAdmin(false); setAdminForm({ firstName: adminUser.firstName, lastName: adminUser.lastName, email: adminUser.email }); }}
                      className="flex items-center gap-1 rounded-md px-3 py-1.5 text-xs font-medium text-gray-500 hover:bg-gray-100"
                    >
                      <X size={13} /> Cancelar
                    </button>
                    <button
                      onClick={handleSaveAdmin}
                      disabled={savingAdmin}
                      className="flex items-center gap-1 rounded-md bg-violet-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-violet-700 disabled:opacity-60"
                    >
                      <Check size={13} /> {savingAdmin ? 'Guardando…' : 'Guardar'}
                    </button>
                  </div>
                ) : (
                  <button
                    onClick={() => setEditingAdmin(true)}
                    className="flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium text-violet-600 hover:bg-violet-50"
                  >
                    <Pencil size={13} /> Editar
                  </button>
                )
              )}
            </div>
            {adminUser ? (
              <div className="grid grid-cols-2 gap-4">
                <Field label="Nombre" value={adminForm.firstName} editing={editingAdmin} onChange={(v) => setAdminForm((f) => ({ ...f, firstName: v }))} />
                <Field label="Apellido" value={adminForm.lastName} editing={editingAdmin} onChange={(v) => setAdminForm((f) => ({ ...f, lastName: v }))} />
                <div className="col-span-2">
                  <Field label="Correo electrónico" value={adminForm.email} editing={editingAdmin} onChange={(v) => setAdminForm((f) => ({ ...f, email: v }))} type="email" />
                </div>
                {!editingAdmin && (
                  <div className="col-span-2">
                    <label className="block text-xs font-medium text-gray-500">Contraseña</label>
                    <p className="mt-1 text-sm text-gray-400 italic">Gestionada por el tenant — no editable desde aquí</p>
                  </div>
                )}
              </div>
            ) : (
              <p className="text-sm text-gray-400">No hay usuario administrador registrado para este tenant.</p>
            )}
          </div>

          {/* Danger zone */}
          <div className="rounded-lg border border-red-200 bg-red-50 p-5">
            <h2 className="mb-1 text-sm font-semibold text-red-700">Zona de peligro</h2>
            <p className="mb-4 text-xs text-red-600">
              Eliminar el tenant borrará permanentemente todos sus datos: usuarios, contactos, inventario, cotizaciones y todo lo demás. Esta acción no se puede deshacer.
            </p>
            <button
              onClick={() => setShowDeleteConfirm(true)}
              className="flex items-center gap-1.5 rounded-md bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-700"
            >
              <Trash2 size={15} />
              Eliminar tenant
            </button>
          </div>
        </div>
      )}

      {/* MODULES TAB */}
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

      {/* USERS TAB */}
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
                  <div className="flex items-center gap-2">
                    {u.isOwner && <Crown size={13} className="text-amber-500" />}
                    <p className="text-sm font-medium text-gray-900">
                      {u.firstName} {u.lastName}
                    </p>
                    {u.isOwner && (
                      <span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs text-amber-700">Propietario</span>
                    )}
                  </div>
                  <p className="text-xs text-gray-500">
                    {u.email} · {u.role?.name}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <span className={`rounded-full px-2 py-0.5 text-xs ${u.isActive ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                    {u.isActive ? 'Activo' : 'Inactivo'}
                  </span>
                  {!u.isOwner && (
                    <button
                      onClick={async () => {
                        try {
                          await apiPost(`/tenants/${id}/set-owner/${u.id}`);
                          await fetchUsers();
                          showToast('Propietario actualizado', 'success');
                        } catch {
                          showToast('Error al cambiar propietario');
                        }
                      }}
                      className="rounded px-2 py-1 text-xs font-medium text-violet-600 hover:bg-violet-50"
                      title="Designar como propietario"
                    >
                      <Crown size={13} />
                    </button>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* ACTIVITY TAB */}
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

      {/* USAGE TAB */}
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

      {/* Delete confirmation modal */}
      {showDeleteConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 px-4">
          <div className="w-full max-w-sm rounded-lg bg-white p-6 shadow-xl">
            <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-red-100">
              <Trash2 size={22} className="text-red-600" />
            </div>
            <h2 className="mb-2 text-base font-semibold text-gray-900">¿Eliminar "{tenant.name}"?</h2>
            <p className="mb-5 text-sm text-gray-500">
              Se eliminarán todos los datos del tenant de forma permanente. Esta acción no se puede deshacer.
            </p>
            <div className="flex gap-3">
              <button
                onClick={() => setShowDeleteConfirm(false)}
                className="flex-1 rounded-md border border-gray-200 py-2 text-sm font-medium text-gray-600 hover:bg-gray-50"
              >
                Cancelar
              </button>
              <button
                onClick={handleDelete}
                disabled={deleting}
                className="flex-1 rounded-md bg-red-600 py-2 text-sm font-semibold text-white hover:bg-red-700 disabled:opacity-60"
              >
                {deleting ? 'Eliminando…' : 'Sí, eliminar'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
