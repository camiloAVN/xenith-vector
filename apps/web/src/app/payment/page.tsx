'use client';

import { Suspense } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import {
  Shield,
  Star,
  Check,
  CreditCard,
  Lock,
  Zap,
  ChevronLeft,
  Clock,
  LogOut,
} from 'lucide-react';
import { clearTokens } from '@/lib/auth';

const PLAN_LABELS: Record<string, { name: string; color: string; bg: string }> = {
  STARTER: { name: 'Starter', color: '#6366f1', bg: '#eef2ff' },
  BUSINESS: { name: 'Business', color: '#0ea5e9', bg: '#f0f9ff' },
  AUDIOVISUAL_PRO: { name: 'Audiovisual Pro', color: '#8b5cf6', bg: '#f5f3ff' },
  WEDDING_SUITE: { name: 'Wedding Suite', color: '#ec4899', bg: '#fdf2f8' },
  ENTERPRISE: { name: 'Enterprise', color: '#f59e0b', bg: '#fffbeb' },
};

function PaymentContent() {
  const searchParams = useSearchParams();
  const plan = searchParams.get('plan') ?? 'STARTER';
  const planInfo = PLAN_LABELS[plan] ?? PLAN_LABELS.STARTER;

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
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-1.5 text-xs text-[#10b981]">
              <Lock size={13} />
              <span className="font-medium">Pago seguro</span>
            </div>
            <button
              onClick={() => { clearTokens(); window.location.href = '/login'; }}
              className="flex items-center gap-1.5 text-xs text-[#94a3b8] hover:text-[#475569]"
            >
              <LogOut size={13} />
              Cerrar sesión
            </button>
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-5xl px-6 py-12">
        {/* Trial reminder banner */}
        <div className="mb-8 flex items-center gap-3 rounded-2xl border border-[#fde68a] bg-[#fef9c3] px-6 py-4">
          <Star size={20} className="flex-shrink-0 text-[#d97706]" fill="#d97706" />
          <div>
            <p className="text-sm font-bold text-[#92400e]">Tu prueba gratuita de 7 días está activa</p>
            <p className="text-xs text-[#a16207]">
              No se realizará ningún cobro hasta que finalice tu período de prueba. Puedes cancelar en cualquier momento.
            </p>
          </div>
        </div>

        <div className="grid gap-10 lg:grid-cols-5">
          {/* Left: Order summary */}
          <div className="lg:col-span-2">
            <div className="sticky top-8 space-y-4">
              {/* Plan card */}
              <div className="rounded-2xl border border-[#e2e8f0] bg-[#ffffff] p-6 shadow-sm">
                <h3 className="text-sm font-bold uppercase tracking-wide text-[#94a3b8]">Resumen</h3>

                <div className="mt-3 flex items-center gap-3">
                  <div
                    className="flex h-10 w-10 items-center justify-center rounded-xl text-sm font-black text-white"
                    style={{ background: planInfo.color }}
                  >
                    {planInfo.name[0]}
                  </div>
                  <div>
                    <p className="font-bold text-[#0f172a]">Plan {planInfo.name}</p>
                    <p className="text-xs text-[#64748b]">Facturación mensual</p>
                  </div>
                </div>

                <div className="mt-4 space-y-2 border-t border-[#f1f5f9] pt-4">
                  <div className="flex justify-between text-sm">
                    <span className="text-[#475569]">Prueba gratuita</span>
                    <span className="font-semibold text-[#10b981]">7 días · $0</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-[#475569]">Plan mensual</span>
                    <span className="font-semibold text-[#94a3b8]">Por definir</span>
                  </div>
                </div>

                <div className="mt-4 rounded-xl border border-[#e0e7ff] bg-[#eef2ff] px-4 py-3 text-xs text-[#4338ca]">
                  <strong>Primer cobro:</strong> Al finalizar los 7 días de prueba gratuita.
                </div>
              </div>

              {/* Security badges */}
              <div className="rounded-2xl border border-[#e2e8f0] bg-[#ffffff] p-4 shadow-sm">
                <div className="space-y-2">
                  {[
                    { icon: Shield, text: 'Pago 100% seguro y encriptado' },
                    { icon: Zap, text: 'Activación instantánea' },
                    { icon: Clock, text: 'Cancela antes de los 7 días sin costo' },
                  ].map(({ icon: Icon, text }) => (
                    <div key={text} className="flex items-center gap-2.5">
                      <Icon size={14} className="flex-shrink-0 text-[#10b981]" />
                      <span className="text-xs text-[#475569]">{text}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Right: Payment form (mockup) */}
          <div className="lg:col-span-3">
            <div className="rounded-2xl border border-[#e2e8f0] bg-[#ffffff] p-8 shadow-sm">
              <h1 className="text-xl font-black text-[#0f172a]">Información de pago</h1>
              <p className="mt-1 text-sm text-[#64748b]">
                Agrega tu método de pago. No se realizará ningún cobro durante los 7 días de prueba.
              </p>

              {/* Coming soon notice */}
              <div className="mt-6 rounded-2xl border-2 border-dashed border-[#e2e8f0] bg-[#f8fafc] p-8 text-center">
                <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-[#eef2ff]">
                  <CreditCard size={22} className="text-[#6366f1]" />
                </div>
                <h3 className="font-bold text-[#0f172a]">Pasarela de pagos en configuración</h3>
                <p className="mt-2 text-sm text-[#64748b]">
                  Estamos configurando nuestro sistema de pagos seguro. Muy pronto podrás
                  ingresar tu tarjeta o método de pago favorito.
                </p>
                <div className="mt-4 inline-flex items-center gap-2 rounded-full border border-[#fde68a] bg-[#fef9c3] px-4 py-2">
                  <Star size={12} className="text-[#d97706]" fill="#d97706" />
                  <span className="text-xs font-semibold text-[#92400e]">
                    Mientras tanto, tu prueba de 7 días está activa
                  </span>
                </div>
              </div>

              {/* Form mockup (disabled) */}
              <div className="mt-6 space-y-4 opacity-40 pointer-events-none select-none">
                <div>
                  <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-[#64748b]">
                    Número de tarjeta
                  </label>
                  <div className="flex items-center gap-2 rounded-xl border border-[#e2e8f0] bg-[#f8fafc] px-4 py-2.5">
                    <CreditCard size={16} className="text-[#94a3b8]" />
                    <span className="text-sm text-[#94a3b8]">•••• •••• •••• ••••</span>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-[#64748b]">
                      Vencimiento
                    </label>
                    <div className="rounded-xl border border-[#e2e8f0] bg-[#f8fafc] px-4 py-2.5 text-sm text-[#94a3b8]">
                      MM / AA
                    </div>
                  </div>
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-[#64748b]">
                      CVV
                    </label>
                    <div className="rounded-xl border border-[#e2e8f0] bg-[#f8fafc] px-4 py-2.5 text-sm text-[#94a3b8]">
                      •••
                    </div>
                  </div>
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-[#64748b]">
                    Nombre en la tarjeta
                  </label>
                  <div className="rounded-xl border border-[#e2e8f0] bg-[#f8fafc] px-4 py-2.5 text-sm text-[#94a3b8]">
                    Juan García
                  </div>
                </div>
              </div>

              {/* CTA */}
              <div className="mt-6">
                <button
                  disabled
                  className="flex w-full cursor-not-allowed items-center justify-center gap-2 rounded-xl py-3.5 text-sm font-semibold text-white opacity-50"
                  style={{ background: planInfo.color }}
                >
                  <Lock size={14} />
                  Activar prueba gratuita de 7 días
                </button>
                <p className="mt-2 text-center text-xs text-[#94a3b8]">
                  Sistema de pagos próximamente disponible
                </p>
              </div>

              {/* What's included */}
              <div className="mt-6 rounded-xl border border-[#e2e8f0] bg-[#f8fafc] p-4">
                <p className="text-xs font-bold text-[#0f172a]">Durante tu prueba de 7 días tendrás:</p>
                <ul className="mt-2 space-y-1.5">
                  {[
                    'Acceso completo a todos los módulos de tu plan',
                    'Migración y configuración inicial asistida',
                    'Soporte por chat y email incluido',
                    'Sin cargos hasta el día 8',
                  ].map((item) => (
                    <li key={item} className="flex items-start gap-2">
                      <Check size={12} className="mt-0.5 flex-shrink-0 text-[#10b981]" strokeWidth={3} />
                      <span className="text-xs text-[#475569]">{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            <p className="mt-4 text-center text-xs text-[#94a3b8]">
              ¿Tienes preguntas?{' '}
              <Link href="/#contacto" className="text-[#6366f1] hover:underline">
                Contáctanos
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function PaymentPage() {
  return (
    <Suspense>
      <PaymentContent />
    </Suspense>
  );
}
