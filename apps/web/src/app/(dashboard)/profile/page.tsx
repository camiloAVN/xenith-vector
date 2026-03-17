'use client';

import { useState, useEffect, type FormEvent } from 'react';
import { Eye, EyeOff, User, Mail, Shield, Layers, KeyRound } from 'lucide-react';
import { apiGet, apiPatch } from '@/lib/api-client';
import { useAuth } from '@/providers/auth-provider';

interface UserProfile {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  avatarUrl: string | null;
  role: { name: string; slug: string };
  tenant: { plan: string } | null;
}

const PLAN_LABELS: Record<string, string> = {
  STARTER: 'Starter',
  BUSINESS: 'Business',
  AUDIOVISUAL_PRO: 'Audiovisual Pro',
  WEDDING_SUITE: 'Wedding Suite',
  ENTERPRISE: 'Enterprise',
};

function PasswordField({
  id,
  label,
  value,
  onChange,
  show,
  onToggle,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (v: string) => void;
  show: boolean;
  onToggle: () => void;
}) {
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-sm font-medium text-slate-400">
        {label}
      </label>
      <div className="relative">
        <input
          id={id}
          type={show ? 'text' : 'password'}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          required
          autoComplete="off"
          className="w-full rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 pr-10 text-sm text-slate-200 placeholder-slate-600 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500 [&::-ms-reveal]:hidden [&::-ms-clear]:hidden"
          placeholder="••••••••"
        />
        <button
          type="button"
          tabIndex={-1}
          onClick={onToggle}
          className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300"
        >
          {show ? <EyeOff size={16} /> : <Eye size={16} />}
        </button>
      </div>
    </div>
  );
}

export default function ProfilePage() {
  const { user } = useAuth();
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [passwordError, setPasswordError] = useState('');
  const [passwordSuccess, setPasswordSuccess] = useState('');
  const [saving, setSaving] = useState(false);

  const showPlan = user?.role === 'admin' || user?.isSuperAdmin;

  useEffect(() => {
    apiGet<UserProfile>('/users/me')
      .then(setProfile)
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  async function handlePasswordChange(e: FormEvent) {
    e.preventDefault();
    setPasswordError('');
    setPasswordSuccess('');

    if (newPassword !== confirmPassword) {
      setPasswordError('Las contraseñas nuevas no coinciden');
      return;
    }
    if (newPassword.length < 8) {
      setPasswordError('La contraseña debe tener al menos 8 caracteres');
      return;
    }

    setSaving(true);
    try {
      await apiPatch('/users/me/password', { currentPassword, newPassword });
      setPasswordSuccess('Contraseña actualizada correctamente');
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
    } catch (err) {
      setPasswordError(
        err instanceof Error ? err.message : 'Error al cambiar la contraseña',
      );
    } finally {
      setSaving(false);
    }
  }

  const initials = profile
    ? `${profile.firstName.charAt(0)}${profile.lastName.charAt(0)}`.toUpperCase()
    : (user?.email?.charAt(0) ?? 'U').toUpperCase();

  const fullName = profile ? `${profile.firstName} ${profile.lastName}` : null;

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-white">Mi Perfil</h1>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* ── Profile info card ── */}
        <div className="rounded-2xl border border-white/10 bg-slate-900 p-6">
          <h2 className="mb-5 text-sm font-semibold text-white">Información personal</h2>

          {/* Avatar */}
          <div className="mb-6 flex items-center gap-4">
            {profile?.avatarUrl ? (
              <img
                src={profile.avatarUrl}
                alt="Avatar"
                className="h-16 w-16 rounded-full object-cover ring-2 ring-indigo-500/30"
              />
            ) : (
              <div className="flex h-16 w-16 flex-shrink-0 items-center justify-center rounded-full bg-indigo-500/20 text-xl font-bold text-indigo-300 ring-2 ring-indigo-500/20">
                {loading ? '·' : initials}
              </div>
            )}
            <div>
              {loading ? (
                <>
                  <div className="h-5 w-36 animate-pulse rounded bg-white/10" />
                  <div className="mt-1.5 h-3.5 w-48 animate-pulse rounded bg-white/10" />
                </>
              ) : (
                <>
                  <p className="text-base font-semibold text-white">{fullName}</p>
                  <p className="text-sm text-slate-400">{user?.email}</p>
                </>
              )}
            </div>
          </div>

          {/* Info rows */}
          <div className="space-y-3">
            <InfoRow
              icon={<User size={15} className="text-slate-500" />}
              label="Nombre completo"
              value={fullName ?? '—'}
              loading={loading}
            />
            <InfoRow
              icon={<Mail size={15} className="text-slate-500" />}
              label="Correo electrónico"
              value={user?.email ?? '—'}
            />
            <InfoRow
              icon={<Shield size={15} className="text-slate-500" />}
              label="Rol"
              value={profile?.role.name ?? user?.role ?? '—'}
              loading={loading}
            />
            {showPlan && (
              <InfoRow
                icon={<Layers size={15} className="text-slate-500" />}
                label="Plan"
                value={
                  profile?.tenant
                    ? (PLAN_LABELS[profile.tenant.plan] ?? profile.tenant.plan)
                    : '—'
                }
                loading={loading}
                badge
              />
            )}
          </div>
        </div>

        {/* ── Change password card ── */}
        <div className="rounded-2xl border border-white/10 bg-slate-900 p-6">
          <div className="mb-5 flex items-center gap-2">
            <KeyRound size={16} className="text-indigo-400" />
            <h2 className="text-sm font-semibold text-white">Cambiar contraseña</h2>
          </div>

          <form onSubmit={handlePasswordChange} className="space-y-4">
            <PasswordField
              id="current-password"
              label="Contraseña actual"
              value={currentPassword}
              onChange={setCurrentPassword}
              show={showCurrent}
              onToggle={() => setShowCurrent((v) => !v)}
            />
            <PasswordField
              id="new-password"
              label="Nueva contraseña"
              value={newPassword}
              onChange={setNewPassword}
              show={showNew}
              onToggle={() => setShowNew((v) => !v)}
            />
            <PasswordField
              id="confirm-password"
              label="Confirmar nueva contraseña"
              value={confirmPassword}
              onChange={setConfirmPassword}
              show={showConfirm}
              onToggle={() => setShowConfirm((v) => !v)}
            />

            {passwordError && (
              <div className="rounded-xl bg-red-500/10 px-4 py-3 text-sm text-red-400">
                {passwordError}
              </div>
            )}
            {passwordSuccess && (
              <div className="rounded-xl bg-green-500/10 px-4 py-3 text-sm text-green-400">
                {passwordSuccess}
              </div>
            )}

            <button
              type="submit"
              disabled={saving || !currentPassword || !newPassword || !confirmPassword}
              className="w-full rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-indigo-500 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {saving ? 'Guardando...' : 'Actualizar contraseña'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}

function InfoRow({
  icon,
  label,
  value,
  loading,
  badge,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  loading?: boolean;
  badge?: boolean;
}) {
  return (
    <div className="flex items-center gap-3 rounded-xl border border-white/5 bg-white/5 px-4 py-3">
      {icon}
      <div className="min-w-0 flex-1">
        <p className="text-xs text-slate-500">{label}</p>
        {loading ? (
          <div className="mt-0.5 h-4 w-32 animate-pulse rounded bg-white/10" />
        ) : badge ? (
          <span className="mt-0.5 inline-block rounded-full bg-indigo-500/20 px-2 py-0.5 text-xs font-semibold text-indigo-300">
            {value}
          </span>
        ) : (
          <p className="mt-0.5 text-sm font-medium text-slate-200">{value}</p>
        )}
      </div>
    </div>
  );
}
