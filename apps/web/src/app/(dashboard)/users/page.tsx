'use client';

import { useState, useEffect, type FormEvent } from 'react';
import { Plus, X, UserX, Pencil, Eye, EyeOff, Crown } from 'lucide-react';
import { apiGet, apiPost, apiPatch } from '@/lib/api-client';
import { useAuth } from '@/providers/auth-provider';
import { useToast } from '@/providers/toast-provider';
import { MODULE_CATALOG } from '@xenith/shared-types';

interface TenantUser {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  position: string | null;
  modulePermissions: Record<string, { view: boolean; edit: boolean }>;
  isActive: boolean;
  isOwner: boolean;
  role: { id: string; name: string; slug: string };
  createdAt: string;
}

interface Role {
  id: string;
  name: string;
  slug: string;
}

type ModulePerms = Record<string, { view: boolean; edit: boolean }>;

function initPerms(modules: string[]): ModulePerms {
  return Object.fromEntries(modules.map((s) => [s, { view: true, edit: true }]));
}

function PasswordField({
  id,
  label,
  value,
  onChange,
  required,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (v: string) => void;
  required?: boolean;
}) {
  const [show, setShow] = useState(false);
  return (
    <div>
      <label htmlFor={id} className="mb-1 block text-xs font-medium text-slate-400">
        {label}
        {!required && <span className="ml-1 text-slate-600">(opcional al editar)</span>}
      </label>
      <div className="relative">
        <input
          id={id}
          type={show ? 'text' : 'password'}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          required={required}
          autoComplete="new-password"
          placeholder="••••••••"
          className="w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2 pr-9 text-sm text-slate-200 placeholder-slate-600 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500 [&::-ms-reveal]:hidden [&::-ms-clear]:hidden"
        />
        <button
          type="button"
          tabIndex={-1}
          onClick={() => setShow((v) => !v)}
          className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300"
        >
          {show ? <EyeOff size={14} /> : <Eye size={14} />}
        </button>
      </div>
    </div>
  );
}

function Field({
  id,
  label,
  value,
  onChange,
  type = 'text',
  required,
  placeholder,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (v: string) => void;
  type?: string;
  required?: boolean;
  placeholder?: string;
}) {
  return (
    <div>
      <label htmlFor={id} className="mb-1 block text-xs font-medium text-slate-400">
        {label}
      </label>
      <input
        id={id}
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        required={required}
        placeholder={placeholder}
        className="w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-sm text-slate-200 placeholder-slate-600 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
      />
    </div>
  );
}

export default function UsersPage() {
  const { user: currentUser } = useAuth();
  const { toast } = useToast();
  const canEditUsers = currentUser?.isOwner || currentUser?.isSuperAdmin || currentUser?.modulePermissions?.['users']?.edit;
  const [users, setUsers] = useState<TenantUser[]>([]);
  const [roles, setRoles] = useState<Role[]>([]);
  const [loading, setLoading] = useState(true);
  const [panelOpen, setPanelOpen] = useState(false);
  const [editing, setEditing] = useState<TenantUser | null>(null);

  // Form state
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [position, setPosition] = useState('');
  const [roleId, setRoleId] = useState('');
  const [perms, setPerms] = useState<ModulePerms>({});
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const activeModuleSlugs = currentUser?.modules ?? [];
  const activeModules = MODULE_CATALOG.filter((m) => activeModuleSlugs.includes(m.slug));
  // Roles available for tenant users — never expose the system super_admin role
  const tenantRoles = roles.filter((r) => r.slug !== 'super_admin');

  useEffect(() => {
    Promise.all([
      apiGet<TenantUser[]>('/users'),
      apiGet<Role[]>('/roles'),
    ])
      .then(([u, r]) => {
        setUsers(u);
        setRoles(r);
        if (r.length > 0) setRoleId(r[0].id);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  function openCreate() {
    setEditing(null);
    setEmail('');
    setPassword('');
    setFirstName('');
    setLastName('');
    setPosition('');
    setRoleId(tenantRoles[0]?.id ?? roles[0]?.id ?? '');
    setPerms(initPerms(activeModuleSlugs));
    setError('');
    setPanelOpen(true);
  }

  function openEdit(u: TenantUser) {
    setEditing(u);
    setEmail(u.email);
    setPassword('');
    setFirstName(u.firstName);
    setLastName(u.lastName);
    setPosition(u.position ?? '');
    setRoleId(u.role.id);
    setPerms(
      Object.fromEntries([
        ...activeModuleSlugs.map((s) => [s, u.modulePermissions?.[s] ?? { view: true, edit: true }]),
        ['users', u.modulePermissions?.['users'] ?? { view: false, edit: false }],
      ]),
    );
    setError('');
    setPanelOpen(true);
  }

  function togglePerm(slug: string, key: 'view' | 'edit') {
    setPerms((prev) => ({
      ...prev,
      [slug]: { ...prev[slug], [key]: !prev[slug]?.[key] },
    }));
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError('');
    setSaving(true);
    try {
      const body: Record<string, unknown> = {
        email,
        firstName: firstName || undefined,
        lastName: lastName || undefined,
        position: position || undefined,
        roleId,
        modulePermissions: perms,
      };
      if (password) body.password = password;

      if (editing) {
        const updated = await apiPatch<TenantUser>(`/users/${editing.id}`, body);
        setUsers((prev) => prev.map((u) => (u.id === editing.id ? updated : u)));
        toast.success('Usuario actualizado', { description: `${email} fue guardado correctamente.` });
      } else {
        body.password = password;
        const created = await apiPost<TenantUser>('/users', body);
        setUsers((prev) => [...prev, created]);
        toast.success('Usuario creado', { description: `${email} fue agregado al equipo.` });
      }
      setPanelOpen(false);
    } catch (err) {
      toast.error('Error al guardar', {
        description: err instanceof Error ? err.message : 'Inténtalo de nuevo.',
      });
      setError(err instanceof Error ? err.message : 'Error al guardar');
    } finally {
      setSaving(false);
    }
  }

  async function handleDeactivate(u: TenantUser) {
    if (!confirm(`¿Desactivar a ${u.email}?`)) return;
    try {
      const updated = await apiPost<TenantUser>(`/users/${u.id}/deactivate`, {});
      setUsers((prev) => prev.map((x) => (x.id === u.id ? updated : x)));
      toast.warning('Usuario desactivado', { description: `${u.email} ya no puede iniciar sesión.` });
    } catch {
      toast.error('Error al desactivar el usuario');
    }
  }

  const initials = (u: TenantUser) =>
    u.firstName && u.lastName
      ? `${u.firstName[0]}${u.lastName[0]}`.toUpperCase()
      : u.email[0].toUpperCase();

  const displayName = (u: TenantUser) =>
    u.firstName || u.lastName ? `${u.firstName} ${u.lastName}`.trim() : u.email;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-white">Usuarios</h1>
        {canEditUsers && (
          <button
            onClick={openCreate}
            className="flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-500"
          >
            <Plus size={16} />
            Agregar usuario
          </button>
        )}
      </div>

      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-20 animate-pulse rounded-xl bg-white/5" />
          ))}
        </div>
      ) : users.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-white/10 p-12 text-center">
          <p className="text-slate-400">No hay usuarios todavía.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {users.map((u) => (
            <div
              key={u.id}
              className={`flex items-center gap-4 rounded-2xl border border-white/10 bg-slate-900 px-5 py-4 ${
                !u.isActive ? 'opacity-50' : ''
              }`}
            >
              <div className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-full bg-indigo-500/20 text-sm font-bold text-indigo-300">
                {initials(u)}
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  {u.isOwner && <Crown size={14} className="text-amber-400" aria-label="Administrador general" />}
                  <p className="text-sm font-semibold text-white">{displayName(u)}</p>
                  <span className="rounded-full bg-slate-700 px-2 py-0.5 text-xs text-slate-300">
                    {u.role.name}
                  </span>
                  {u.isOwner && (
                    <span className="rounded-full bg-amber-500/15 px-2 py-0.5 text-xs text-amber-400">
                      Propietario
                    </span>
                  )}
                  {!u.isActive && (
                    <span className="rounded-full bg-red-500/20 px-2 py-0.5 text-xs text-red-400">
                      Inactivo
                    </span>
                  )}
                </div>
                <p className="mt-0.5 text-xs text-slate-400">{u.email}</p>
                {u.position && (
                  <p className="mt-0.5 text-xs text-slate-500">{u.position}</p>
                )}
                {activeModules.length > 0 && (
                  <div className="mt-2 flex flex-wrap gap-1">
                    {activeModules.map((mod) => {
                      const mp = u.modulePermissions?.[mod.slug];
                      if (!mp) return null;
                      return (
                        <span
                          key={mod.slug}
                          className={`rounded-full px-2 py-0.5 text-xs ${
                            mp.view
                              ? 'bg-green-500/15 text-green-400'
                              : 'bg-white/5 text-slate-600 line-through'
                          }`}
                        >
                          {mod.name}
                          {mp.view && mp.edit && ' \u270e'}
                        </span>
                      );
                    })}
                  </div>
                )}
              </div>
              <div className="flex flex-shrink-0 gap-1">
                {canEditUsers && (!u.isOwner || currentUser?.isOwner || currentUser?.isSuperAdmin) && (
                  <button
                    onClick={() => openEdit(u)}
                    className="rounded-xl p-2 text-slate-400 hover:bg-white/5 hover:text-slate-200"
                    title="Editar"
                  >
                    <Pencil size={15} />
                  </button>
                )}
                {canEditUsers && u.isActive && u.id !== currentUser?.sub && (!u.isOwner || currentUser?.isSuperAdmin) && (
                  <button
                    onClick={() => handleDeactivate(u)}
                    className="rounded-xl p-2 text-slate-400 hover:bg-red-500/20 hover:text-red-400"
                    title="Desactivar"
                  >
                    <UserX size={15} />
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Slide panel */}
      {panelOpen && (
        <>
          <div
            className="fixed inset-0 z-40 bg-black/50 backdrop-blur-sm"
            onClick={() => setPanelOpen(false)}
          />
          <div className="fixed inset-y-0 right-0 z-50 flex w-full max-w-md flex-col border-l border-white/10 bg-slate-900 shadow-2xl">
            {/* Panel header */}
            <div className="flex items-center justify-between border-b border-white/10 px-6 py-4">
              <h2 className="text-sm font-semibold text-white">
                {editing ? 'Editar usuario' : 'Nuevo usuario'}
              </h2>
              <button
                onClick={() => setPanelOpen(false)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-white/5 hover:text-slate-200"
              >
                <X size={17} />
              </button>
            </div>

            {/* Panel form */}
            <form
              onSubmit={handleSubmit}
              className="flex flex-1 flex-col overflow-hidden"
            >
              <div className="flex-1 space-y-5 overflow-y-auto px-6 py-5">
                {/* Basic info */}
                <section className="space-y-3">
                  <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                    Informaci&#xf3;n b&#xe1;sica
                  </p>
                  <Field
                    id="user-email"
                    label="Correo electr&#xf3;nico *"
                    value={email}
                    onChange={setEmail}
                    type="email"
                    required
                    placeholder="correo@empresa.com"
                  />
                  <PasswordField
                    id="user-password"
                    label="Contrase&#xf1;a *"
                    value={password}
                    onChange={setPassword}
                    required={!editing}
                  />
                  <div className="grid grid-cols-2 gap-3">
                    <Field
                      id="user-firstname"
                      label="Nombre"
                      value={firstName}
                      onChange={setFirstName}
                      placeholder="Juan"
                    />
                    <Field
                      id="user-lastname"
                      label="Apellido"
                      value={lastName}
                      onChange={setLastName}
                      placeholder="P&#xe9;rez"
                    />
                  </div>
                  <Field
                    id="user-position"
                    label="Cargo"
                    value={position}
                    onChange={setPosition}
                    placeholder="Ej: Coordinador de producci&#xf3;n"
                  />
                </section>

                {/* Role */}
                <section className="space-y-3">
                  <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                    Rol
                  </p>
                  <div className="space-y-1.5">
                    {tenantRoles.map((r) => (
                      <label
                        key={r.id}
                        className={`flex cursor-pointer items-center gap-3 rounded-xl border px-4 py-2.5 transition-colors ${
                          roleId === r.id
                            ? 'border-indigo-500/50 bg-indigo-500/10'
                            : 'border-white/10 bg-white/5 hover:bg-white/10'
                        }`}
                      >
                        <input
                          type="radio"
                          name="role"
                          value={r.id}
                          checked={roleId === r.id}
                          onChange={() => setRoleId(r.id)}
                          className="accent-indigo-500"
                        />
                        <span className="text-sm font-medium text-slate-200">{r.name}</span>
                        <span className="text-xs text-slate-500">{r.slug}</span>
                      </label>
                    ))}
                  </div>
                </section>

                {/* Module permissions */}
                {activeModules.length > 0 && (
                  <section className="space-y-3">
                    <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                      Permisos por m&#xf3;dulo
                    </p>
                    <div className="overflow-hidden rounded-xl border border-white/10">
                      <div className="grid grid-cols-[1fr_auto_auto] items-center gap-0 border-b border-white/10 bg-white/5 px-4 py-2">
                        <span className="text-xs text-slate-500">M&#xf3;dulo</span>
                        <span className="w-14 text-center text-xs text-slate-500">Ver</span>
                        <span className="w-14 text-center text-xs text-slate-500">Editar</span>
                      </div>
                      {activeModules.map((mod, i) => (
                        <div
                          key={mod.slug}
                          className={`grid grid-cols-[1fr_auto_auto] items-center gap-0 px-4 py-3 ${
                            i < activeModules.length - 1 ? 'border-b border-white/5' : ''
                          }`}
                        >
                          <span className="text-sm text-slate-300">{mod.name}</span>
                          <div className="flex w-14 justify-center">
                            <button
                              type="button"
                              onClick={() => togglePerm(mod.slug, 'view')}
                              className={`h-5 w-5 rounded-md border transition-colors ${
                                perms[mod.slug]?.view
                                  ? 'border-indigo-500 bg-indigo-500 text-white'
                                  : 'border-white/20 bg-white/5 text-transparent'
                              }`}
                            >
                              {perms[mod.slug]?.view && (
                                <svg viewBox="0 0 12 12" fill="none" className="h-full w-full p-0.5">
                                  <path d="M2 6l3 3 5-5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                                </svg>
                              )}
                            </button>
                          </div>
                          <div className="flex w-14 justify-center">
                            <button
                              type="button"
                              onClick={() => togglePerm(mod.slug, 'edit')}
                              className={`h-5 w-5 rounded-md border transition-colors ${
                                perms[mod.slug]?.edit
                                  ? 'border-indigo-500 bg-indigo-500 text-white'
                                  : 'border-white/20 bg-white/5 text-transparent'
                              }`}
                            >
                              {perms[mod.slug]?.edit && (
                                <svg viewBox="0 0 12 12" fill="none" className="h-full w-full p-0.5">
                                  <path d="M2 6l3 3 5-5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                                </svg>
                              )}
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </section>
                )}

                {/* Users management access — only the owner can grant this */}
                {currentUser?.isOwner && (
                  <section className="space-y-3">
                    <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                      Gestión de usuarios
                    </p>
                    <div className="overflow-hidden rounded-xl border border-white/10">
                      <div className="grid grid-cols-[1fr_auto_auto] items-center gap-0 border-b border-white/10 bg-white/5 px-4 py-2">
                        <span className="text-xs text-slate-500">Sección</span>
                        <span className="w-14 text-center text-xs text-slate-500">Ver</span>
                        <span className="w-14 text-center text-xs text-slate-500">Editar</span>
                      </div>
                      <div className="grid grid-cols-[1fr_auto_auto] items-center gap-0 px-4 py-3">
                        <span className="text-sm text-slate-300">Usuarios</span>
                        <div className="flex w-14 justify-center">
                          <button
                            type="button"
                            onClick={() => togglePerm('users', 'view')}
                            className={`h-5 w-5 rounded-md border transition-colors ${
                              perms['users']?.view
                                ? 'border-indigo-500 bg-indigo-500 text-white'
                                : 'border-white/20 bg-white/5 text-transparent'
                            }`}
                          >
                            {perms['users']?.view && (
                              <svg viewBox="0 0 12 12" fill="none" className="h-full w-full p-0.5">
                                <path d="M2 6l3 3 5-5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                              </svg>
                            )}
                          </button>
                        </div>
                        <div className="flex w-14 justify-center">
                          <button
                            type="button"
                            onClick={() => togglePerm('users', 'edit')}
                            className={`h-5 w-5 rounded-md border transition-colors ${
                              perms['users']?.edit
                                ? 'border-indigo-500 bg-indigo-500 text-white'
                                : 'border-white/20 bg-white/5 text-transparent'
                            }`}
                          >
                            {perms['users']?.edit && (
                              <svg viewBox="0 0 12 12" fill="none" className="h-full w-full p-0.5">
                                <path d="M2 6l3 3 5-5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                              </svg>
                            )}
                          </button>
                        </div>
                      </div>
                    </div>
                  </section>
                )}

                {error && (
                  <div className="rounded-xl bg-red-500/10 px-4 py-3 text-sm text-red-400">
                    {error}
                  </div>
                )}
              </div>

              {/* Panel footer */}
              <div className="flex gap-3 border-t border-white/10 px-6 py-4">
                <button
                  type="button"
                  onClick={() => setPanelOpen(false)}
                  className="flex-1 rounded-xl border border-white/10 py-2 text-sm font-medium text-slate-300 hover:bg-white/5"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="flex-1 rounded-xl bg-indigo-600 py-2 text-sm font-semibold text-white hover:bg-indigo-500 disabled:opacity-50"
                >
                  {saving ? 'Guardando...' : editing ? 'Guardar cambios' : 'Crear usuario'}
                </button>
              </div>
            </form>
          </div>
        </>
      )}
    </div>
  );
}
