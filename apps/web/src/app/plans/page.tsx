'use client';

import Link from 'next/link';
import {
  Check,
  ArrowRight,
  Star,
  Shield,
  Clock,
  Zap,
  ChevronLeft,
} from 'lucide-react';

const PLANS = [
  {
    slug: 'STARTER',
    name: 'Starter',
    tagline: 'Perfecto para comenzar',
    price: null,
    color: '#6366f1',
    bg: '#eef2ff',
    textColor: '#4338ca',
    badge: null,
    features: [
      'Hasta 2 usuarios',
      'CRM básico (contactos y leads)',
      'Inventario esencial',
      'Cotizaciones ilimitadas',
      'Soporte por email',
      '7 días de prueba gratis',
    ],
    notIncluded: ['RFID tracking', 'Facturación', 'Calendario de eventos', 'Reportes avanzados'],
  },
  {
    slug: 'BUSINESS',
    name: 'Business',
    tagline: 'Para equipos en crecimiento',
    price: null,
    color: '#0ea5e9',
    bg: '#f0f9ff',
    textColor: '#0369a1',
    badge: 'Más popular',
    features: [
      'Hasta 10 usuarios',
      'CRM completo + pipeline de ventas',
      'Inventario + RFID tracking',
      'Cotizaciones e Invoices',
      'Calendario y Gestión de tareas',
      'Reportes y analytics',
      'Soporte prioritario',
      '7 días de prueba gratis',
    ],
    notIncluded: ['Integraciones enterprise', 'SLA dedicado'],
  },
  {
    slug: 'AUDIOVISUAL_PRO',
    name: 'Audiovisual Pro',
    tagline: 'Diseñado para producción AV',
    price: null,
    color: '#8b5cf6',
    bg: '#f5f3ff',
    textColor: '#7c3aed',
    badge: null,
    features: [
      'Usuarios ilimitados',
      'Todo lo de Business',
      'Gestión avanzada de equipos AV',
      'Checkout RFID en tiempo real',
      'Reportes de producción y eventos',
      'Gestión de proveedores de servicios',
      'Módulo de servicios propios',
      '7 días de prueba gratis',
    ],
    notIncluded: [],
  },
  {
    slug: 'WEDDING_SUITE',
    name: 'Wedding Suite',
    tagline: 'Eventos sociales y bodas',
    price: null,
    color: '#ec4899',
    bg: '#fdf2f8',
    textColor: '#be185d',
    badge: null,
    features: [
      'Usuarios ilimitados',
      'Todo lo de Business',
      'CRM especializado para clientes de boda',
      'Timeline y planning de eventos',
      'Cotizaciones personalizadas por evento',
      'Gestión de proveedores y aliados',
      'Seguimiento de pagos por evento',
      '7 días de prueba gratis',
    ],
    notIncluded: [],
  },
  {
    slug: 'ENTERPRISE',
    name: 'Enterprise',
    tagline: 'Solución a la medida de tu empresa',
    price: 'A medida',
    color: '#f59e0b',
    bg: '#fffbeb',
    textColor: '#b45309',
    badge: 'Personalizado',
    features: [
      'Usuarios ilimitados',
      'Todos los módulos incluidos',
      'SLA de disponibilidad garantizado',
      'Onboarding y capacitación dedicada',
      'Integración con sistemas existentes',
      'Módulos personalizados a tu operación',
      'Gestor de cuenta asignado',
      'Soporte 24/7',
    ],
    notIncluded: [],
  },
];

export default function PlansPage() {
  return (
    <div className="min-h-screen bg-[#f8fafc]">
      {/* Top bar */}
      <div className="border-b border-[#e2e8f0] bg-[#ffffff]">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-4 lg:px-8">
          <Link href="/" className="flex items-center gap-2 text-sm font-medium text-[#475569] hover:text-[#0f172a]">
            <ChevronLeft size={16} />
            Volver al inicio
          </Link>
          <img src="/logo_xenith_vector.png" alt="Xenith Vector" className="h-10 w-auto object-contain brightness-0" />
          <Link
            href="/login"
            className="rounded-xl border border-[#e2e8f0] px-4 py-2 text-sm font-medium text-[#475569] hover:border-[#6366f1] hover:text-[#6366f1]"
          >
            Ingresar
          </Link>
        </div>
      </div>

      {/* Hero */}
      <div className="bg-[#ffffff] py-16 text-center">
        <div className="mx-auto max-w-3xl px-6">
          {/* Trial badge */}
          <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-[#fde68a] bg-[#fef9c3] px-5 py-2">
            <Star size={14} className="text-[#d97706]" fill="#d97706" />
            <span className="text-sm font-semibold text-[#92400e]">
              7 días de prueba gratuita · Sin tarjeta de crédito
            </span>
          </div>

          <h1 className="text-4xl font-black tracking-tight text-[#0f172a] lg:text-5xl">
            Elige el plan perfecto
            <br />
            <span className="bg-gradient-to-r from-[#6366f1] to-[#8b5cf6] bg-clip-text text-transparent">
              para tu negocio
            </span>
          </h1>
          <p className="mt-5 text-lg text-[#475569]">
            Todos los planes incluyen <strong>7 días gratis</strong> con acceso completo.
            Sin compromisos. Cancela cuando quieras.
          </p>

          {/* Trust signals */}
          <div className="mt-8 flex flex-wrap items-center justify-center gap-6">
            {[
              { icon: Shield, text: 'Sin contrato de permanencia' },
              { icon: Zap, text: 'Activación inmediata' },
              { icon: Clock, text: 'Soporte incluido' },
            ].map(({ icon: Icon, text }) => (
              <div key={text} className="flex items-center gap-2">
                <Icon size={15} className="text-[#6366f1]" />
                <span className="text-sm font-medium text-[#64748b]">{text}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Plans grid */}
      <div className="mx-auto max-w-7xl px-6 py-16 lg:px-8">
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
          {PLANS.map((plan) => (
            <div
              key={plan.slug}
              className="relative flex flex-col rounded-2xl border border-[#e2e8f0] bg-[#ffffff] p-6 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-xl"
            >
              {plan.badge && (
                <div
                  className="absolute -top-3.5 left-1/2 -translate-x-1/2 rounded-full px-4 py-1 text-xs font-bold text-white shadow"
                  style={{ background: plan.color }}
                >
                  {plan.badge}
                </div>
              )}

              {/* Color accent bar */}
              <div className="absolute inset-x-0 top-0 h-1 rounded-t-2xl" style={{ background: plan.color }} />

              <div className="mt-3">
                <div
                  className="mb-3 inline-flex h-10 w-10 items-center justify-center rounded-xl text-sm font-black"
                  style={{ background: plan.bg, color: plan.color }}
                >
                  {plan.name[0]}
                </div>
                <h3 className="text-lg font-bold text-[#0f172a]">{plan.name}</h3>
                <p className="mt-0.5 text-xs text-[#64748b]">{plan.tagline}</p>
              </div>

              <div className="my-5 border-t border-[#f1f5f9]" />

              {/* Price placeholder */}
              <div className="mb-1">
                {plan.price === 'A medida' ? (
                  <p className="text-xl font-black" style={{ color: plan.color }}>A medida</p>
                ) : (
                  <p className="text-xl font-black text-[#94a3b8]">Por definir</p>
                )}
                <p className="mt-0.5 text-[10px] text-[#94a3b8]">· precios próximamente ·</p>
              </div>

              {/* Features */}
              <ul className="mt-4 flex-1 space-y-2.5">
                {plan.features.map((f) => (
                  <li key={f} className="flex items-start gap-2">
                    <div
                      className="mt-0.5 flex h-4 w-4 flex-shrink-0 items-center justify-center rounded-full"
                      style={{ background: plan.bg }}
                    >
                      <Check size={9} style={{ color: plan.color }} strokeWidth={3} />
                    </div>
                    <span className="text-xs leading-relaxed text-[#475569]">{f}</span>
                  </li>
                ))}
              </ul>

              <Link
                href={`/register?plan=${plan.slug}`}
                className="mt-6 flex items-center justify-center gap-1.5 rounded-xl py-3 text-sm font-semibold text-white transition-all hover:-translate-y-0.5 hover:opacity-90"
                style={{ background: plan.color }}
              >
                Comenzar 7 días gratis
                <ArrowRight size={14} />
              </Link>
              <p className="mt-2 text-center text-[10px] text-[#94a3b8]">
                Sin tarjeta · Activa en segundos
              </p>
            </div>
          ))}
        </div>

        {/* FAQ / Bottom note */}
        <div className="mt-16 grid gap-6 sm:grid-cols-3">
          {[
            {
              title: '¿Qué incluye la prueba gratuita?',
              text: 'Acceso completo a todos los módulos de tu plan durante 7 días. Sin restricciones ni funciones bloqueadas.',
            },
            {
              title: '¿Necesito tarjeta de crédito?',
              text: 'No. Creas tu cuenta, pruebas la plataforma y solo ingresas tu método de pago al finalizar los 7 días.',
            },
            {
              title: '¿Puedo cambiar de plan después?',
              text: 'Sí. Puedes hacer upgrade o downgrade en cualquier momento desde la configuración de tu cuenta.',
            },
          ].map(({ title, text }) => (
            <div key={title} className="rounded-2xl border border-[#e2e8f0] bg-[#ffffff] p-6">
              <h4 className="font-bold text-[#0f172a]">{title}</h4>
              <p className="mt-2 text-sm leading-relaxed text-[#64748b]">{text}</p>
            </div>
          ))}
        </div>

        <p className="mt-10 text-center text-sm text-[#94a3b8]">
          ¿Tienes dudas?{' '}
          <Link href="/#contacto" className="text-[#6366f1] hover:underline">
            Contáctanos
          </Link>{' '}
          y te ayudamos a elegir el plan ideal.
        </p>
      </div>
    </div>
  );
}
