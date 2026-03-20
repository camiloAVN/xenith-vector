'use client';

import { useState, useEffect, type FormEvent, Suspense } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { ChevronLeft, Star, Eye, EyeOff, Check } from 'lucide-react';
import { apiPost } from '@/lib/api-client';
import { saveTokens } from '@/lib/auth';

const PLAN_LABELS: Record<string, { name: string; color: string }> = {
  STARTER: { name: 'Starter', color: '#6366f1' },
  BUSINESS: { name: 'Business', color: '#0ea5e9' },
  AUDIOVISUAL_PRO: { name: 'Audiovisual Pro', color: '#8b5cf6' },
  WEDDING_SUITE: { name: 'Wedding Suite', color: '#ec4899' },
  ENTERPRISE: { name: 'Enterprise', color: '#f59e0b' },
};

interface SignupResponse {
  accessToken: string;
  refreshToken: string;
  user: {
    id: string;
    email: string;
    firstName: string;
    lastName: string;
    isSuperAdmin: boolean;
    role: string;
    theme: string;
    hasPaid: boolean;
    tenantSlug: string;
  };
}

function slugify(value: string) {
  return value
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function RegisterForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const plan = searchParams.get('plan') ?? 'STARTER';
  const planInfo = PLAN_LABELS[plan] ?? PLAN_LABELS.STARTER;

  const [form, setForm] = useState({
    companyName: '',
    slug: '',
    firstName: '',
    lastName: '',
    email: '',
    password: '',
  });
  const [slugManual, setSlugManual] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Auto-generate slug from companyName unless user has edited it manually
  useEffect(() => {
    if (!slugManual) {
      setForm((f) => ({ ...f, slug: slugify(f.companyName) }));
    }
  }, [form.companyName, slugManual]);

  const set = (field: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) => {
    if (field === 'slug') setSlugManual(true);
    setForm((f) => ({ ...f, [field]: e.target.value }));
  };

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await apiPost<SignupResponse>('/auth/signup', { ...form, plan });
      saveTokens(res.accessToken, res.refreshToken);
      router.push(`/payment?plan=${plan}&slug=${res.user.tenantSlug}`);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Error al crear la cuenta';
      setError(msg);
    } finally {
      setLoading(false);
    }
  }

  const inputClass =
    'w-full rounded-xl border border-[#e2e8f0] bg-[#f8fafc] px-4 py-2.5 text-sm text-[#0f172a] placeholder-[#94a3b8] outline-none transition-colors focus:border-[#6366f1] focus:bg-[#ffffff] focus:ring-2 focus:ring-[#6366f1]/10';
  const labelClass = 'mb-1.5 block text-xs font-semibold uppercase tracking-wide text-[#64748b]';

  return (
    <div className="min-h-screen bg-[#f8fafc]">
      {/* Top bar */}
      <div className="border-b border-[#e2e8f0] bg-[#ffffff]">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-6 py-4">
          <Link href="/plans" className="flex items-center gap-2 text-sm font-medium text-[#475569] hover:text-[#0f172a]">
            <ChevronLeft size={16} />
            Ver planes
          </Link>
          <img src="/logo_xenith_vector.png" alt="Xenith Vector" className="h-10 w-auto object-contain brightness-0" />
          <Link href="/login" className="text-sm font-medium text-[#475569] hover:text-[#0f172a]">
            ¿Ya tienes cuenta? <span className="text-[#6366f1]">Ingresar</span>
          </Link>
        </div>
      </div>

      <div className="mx-auto max-w-5xl px-6 py-12">
        <div className="grid gap-10 lg:grid-cols-5">
          {/* Left: Plan summary */}
          <div className="lg:col-span-2">
            <div className="sticky top-8 rounded-2xl border border-[#e2e8f0] bg-[#ffffff] p-6 shadow-sm">
              {/* Trial badge */}
              <div className="mb-4 flex items-center gap-2 rounded-xl border border-[#fde68a] bg-[#fef9c3] px-4 py-2.5">
                <Star size={14} className="text-[#d97706]" fill="#d97706" />
                <div>
                  <p className="text-xs font-bold text-[#92400e]">7 días de prueba gratis</p>
                  <p className="text-[10px] text-[#a16207]">Sin tarjeta de crédito</p>
                </div>
              </div>

              <h3 className="font-bold text-[#0f172a]">Plan seleccionado</h3>
              <div
                className="mt-2 inline-flex items-center gap-2 rounded-lg px-3 py-1.5 text-sm font-semibold text-white"
                style={{ background: planInfo.color }}
              >
                {planInfo.name}
              </div>

              <div className="mt-4 space-y-2">
                {[
                  'Acceso completo por 7 días',
                  'Sin límite de datos durante el trial',
                  'Soporte incluido desde el día 1',
                  'Cancela antes de que termine el trial',
                ].map((item) => (
                  <div key={item} className="flex items-start gap-2">
                    <Check size={14} className="mt-0.5 flex-shrink-0 text-[#10b981]" strokeWidth={3} />
                    <span className="text-xs text-[#475569]">{item}</span>
                  </div>
                ))}
              </div>

              <div className="mt-6 border-t border-[#f1f5f9] pt-4 text-center">
                <p className="text-xs text-[#64748b]">¿No es el plan correcto?</p>
                <Link href="/plans" className="mt-1 text-xs font-semibold text-[#6366f1] hover:underline">
                  Cambiar plan
                </Link>
              </div>
            </div>
          </div>

          {/* Right: Form */}
          <div className="lg:col-span-3">
            <div className="rounded-2xl border border-[#e2e8f0] bg-[#ffffff] p-8 shadow-sm">
              <h1 className="text-2xl font-black text-[#0f172a]">Crear tu cuenta</h1>
              <p className="mt-1 text-sm text-[#64748b]">
                Comienza tu prueba gratuita de 7 días. Sin compromisos.
              </p>

              {error && (
                <div className="mt-4 rounded-xl bg-[#fef2f2] px-4 py-3 text-sm text-[#dc2626]">
                  {error}
                </div>
              )}

              <form onSubmit={handleSubmit} className="mt-6 space-y-5">
                {/* Company name */}
                <div>
                  <label className={labelClass}>Nombre de tu empresa *</label>
                  <input
                    required
                    type="text"
                    value={form.companyName}
                    onChange={set('companyName')}
                    placeholder="Mi Empresa S.A."
                    className={inputClass}
                  />
                </div>

                {/* Slug */}
                <div>
                  <label className={labelClass}>
                    Identificador único *
                    <span className="ml-1 font-normal normal-case text-[#94a3b8]">(URL de tu workspace)</span>
                  </label>
                  <div className="flex items-center gap-0">
                    <span className="flex items-center rounded-l-xl border border-r-0 border-[#e2e8f0] bg-[#f1f5f9] px-3 py-2.5 text-xs text-[#94a3b8]">
                      app.xenith/
                    </span>
                    <input
                      required
                      type="text"
                      value={form.slug}
                      onChange={set('slug')}
                      placeholder="mi-empresa"
                      pattern="[a-z0-9-]+"
                      title="Solo letras minúsculas, números y guiones"
                      className="flex-1 rounded-r-xl border border-[#e2e8f0] bg-[#f8fafc] px-4 py-2.5 text-sm text-[#0f172a] placeholder-[#94a3b8] outline-none transition-colors focus:border-[#6366f1] focus:bg-[#ffffff] focus:ring-2 focus:ring-[#6366f1]/10"
                    />
                  </div>
                  <p className="mt-1 text-[10px] text-[#94a3b8]">Solo letras minúsculas, números y guiones.</p>
                </div>

                {/* Name fields */}
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className={labelClass}>Nombre *</label>
                    <input
                      required
                      type="text"
                      value={form.firstName}
                      onChange={set('firstName')}
                      placeholder="Juan"
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label className={labelClass}>Apellido *</label>
                    <input
                      required
                      type="text"
                      value={form.lastName}
                      onChange={set('lastName')}
                      placeholder="García"
                      className={inputClass}
                    />
                  </div>
                </div>

                {/* Email */}
                <div>
                  <label className={labelClass}>Correo electrónico *</label>
                  <input
                    required
                    type="email"
                    value={form.email}
                    onChange={set('email')}
                    placeholder="juan@miempresa.com"
                    className={inputClass}
                  />
                </div>

                {/* Password */}
                <div>
                  <label className={labelClass}>Contraseña *</label>
                  <div className="relative">
                    <input
                      required
                      type={showPassword ? 'text' : 'password'}
                      value={form.password}
                      onChange={set('password')}
                      placeholder="Mínimo 8 caracteres"
                      minLength={8}
                      className={`${inputClass} pr-10`}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((v) => !v)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-[#94a3b8] hover:text-[#475569]"
                    >
                      {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="flex w-full items-center justify-center gap-2 rounded-xl py-3.5 text-sm font-semibold text-white shadow-lg transition-all hover:-translate-y-0.5 hover:opacity-90 disabled:opacity-60"
                  style={{ background: planInfo.color }}
                >
                  {loading ? 'Creando cuenta...' : 'Crear cuenta y comenzar prueba'}
                </button>

                <p className="text-center text-xs text-[#94a3b8]">
                  Al registrarte aceptas nuestros{' '}
                  <span className="cursor-pointer text-[#6366f1] hover:underline">Términos de Uso</span>
                  {' '}y{' '}
                  <span className="cursor-pointer text-[#6366f1] hover:underline">Política de Privacidad</span>
                </p>
              </form>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function RegisterPage() {
  return (
    <Suspense>
      <RegisterForm />
    </Suspense>
  );
}
