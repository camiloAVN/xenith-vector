'use client';
import { useState, useEffect } from 'react';
import { useAuth } from '@/providers/auth-provider';
import { apiGet } from '@/lib/api-client';
import { ThemeSelector } from '@/components/theme-selector';

type Tab = 'general' | 'apariencia' | 'users' | 'roles' | 'billing';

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
