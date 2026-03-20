'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import {
  Users,
  Package,
  Radio,
  FileText,
  BarChart3,
  CheckSquare,
  Menu,
  X,
  ArrowRight,
  ChevronRight,
  Mail,
  Phone,
  MapPin,
  Linkedin,
  Twitter,
  Github,
  Zap,
  Shield,
  TrendingUp,
  Clock,
  Building2,
  Star,
  Check,
  Globe,
  Layers,
} from 'lucide-react';
import { isAuthenticated } from '@/lib/auth';
import { useToast } from '@/providers/toast-provider';

// ─── Navbar ───────────────────────────────────────────────────────────────────

function Navbar() {
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [activeSection, setActiveSection] = useState('inicio');

  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 20);
      const sections = ['contacto', 'planes', 'servicios', 'inicio'];
      for (const id of sections) {
        const el = document.getElementById(id);
        if (el && window.scrollY >= el.offsetTop - 100) {
          setActiveSection(id);
          break;
        }
      }
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const scrollTo = (id: string) => {
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
    setMenuOpen(false);
  };

  const navLinks = [
    { id: 'inicio', label: 'Inicio' },
    { id: 'servicios', label: 'Servicios' },
    { id: 'planes', label: 'Planes' },
    { id: 'contacto', label: 'Contacto' },
  ];

  return (
    <header
      className={`fixed top-0 z-50 w-full transition-all duration-300 ${
        scrolled
          ? 'border-b border-[#e2e8f0] bg-[#ffffff]/95 shadow-sm backdrop-blur-md'
          : 'bg-transparent'
      }`}
    >
      <div className="mx-auto flex h-18 max-w-7xl items-center justify-between px-6 py-4 lg:px-8">
        {/* Logo */}
        <button onClick={() => scrollTo('inicio')} className="flex items-center">
          <img src="/logo_xenith_vector.png" alt="Xenith Vector" className="h-18 w-auto object-contain brightness-0" />
        </button>

        {/* Desktop nav */}
        <nav className="hidden items-center gap-1 md:flex">
          {navLinks.map((link) => (
            <button
              key={link.id}
              onClick={() => scrollTo(link.id)}
              className={`relative px-4 py-2 text-sm font-medium transition-colors ${
                activeSection === link.id
                  ? 'text-[#6366f1]'
                  : 'text-[#475569] hover:text-[#0f172a]'
              }`}
            >
              {link.label}
              {activeSection === link.id && (
                <span className="absolute bottom-0 left-4 right-4 h-0.5 rounded-full bg-[#6366f1]" />
              )}
            </button>
          ))}
        </nav>

        {/* Desktop CTA */}
        <div className="hidden items-center gap-3 md:flex">
          <Link
            href="/login"
            className="flex items-center gap-1.5 rounded-xl border border-[#e2e8f0] bg-[#ffffff] px-4 py-2 text-sm font-medium text-[#475569] transition-all hover:border-[#6366f1] hover:text-[#6366f1]"
          >
            Ingresar
          </Link>
          <Link
            href="/plans"
            className="flex items-center gap-1.5 rounded-xl bg-[#6366f1] px-5 py-2 text-sm font-semibold text-white transition-all hover:bg-[#4f46e5] hover:shadow-lg hover:shadow-[#6366f1]/25"
          >
            Comenzar gratis
            <ArrowRight size={14} />
          </Link>
        </div>

        {/* Mobile hamburger */}
        <button
          onClick={() => setMenuOpen((v) => !v)}
          className="rounded-xl p-2 text-[#475569] transition-colors hover:bg-[#f1f5f9] md:hidden"
        >
          {menuOpen ? <X size={22} /> : <Menu size={22} />}
        </button>
      </div>

      {/* Mobile menu */}
      {menuOpen && (
        <div className="border-t border-[#e2e8f0] bg-[#ffffff] px-6 pb-6 md:hidden">
          <div className="mt-4 flex flex-col gap-1">
            {navLinks.map((link) => (
              <button
                key={link.id}
                onClick={() => scrollTo(link.id)}
                className={`rounded-xl px-4 py-3 text-left text-sm font-medium transition-colors ${
                  activeSection === link.id
                    ? 'bg-[#eef2ff] text-[#6366f1]'
                    : 'text-[#475569] hover:bg-[#f8fafc] hover:text-[#0f172a]'
                }`}
              >
                {link.label}
              </button>
            ))}
            <div className="mt-3 flex flex-col gap-2">
              <Link
                href="/login"
                className="rounded-xl border border-[#e2e8f0] px-4 py-2.5 text-center text-sm font-medium text-[#475569]"
              >
                Ingresar
              </Link>
              <Link
                href="/plans"
                className="flex items-center justify-center gap-1.5 rounded-xl bg-[#6366f1] px-4 py-2.5 text-sm font-semibold text-white"
              >
                Comenzar gratis <ArrowRight size={14} />
              </Link>
            </div>
          </div>
        </div>
      )}
    </header>
  );
}

// ─── Hero ─────────────────────────────────────────────────────────────────────

function DashboardMockup() {
  return (
    <div className="relative w-full overflow-hidden rounded-2xl border border-[#e2e8f0] bg-[#0f172a] shadow-2xl shadow-[#6366f1]/10">
      {/* Header bar */}
      <div className="flex h-10 items-center justify-between border-b border-white/10 bg-[#1e293b] px-4">
        <div className="flex items-center gap-2">
          <div className="h-2.5 w-2.5 rounded-full bg-[#ef4444]" />
          <div className="h-2.5 w-2.5 rounded-full bg-[#f59e0b]" />
          <div className="h-2.5 w-2.5 rounded-full bg-[#22c55e]" />
        </div>
        <div className="flex items-center gap-1.5 rounded-lg bg-white/5 px-3 py-1">
          <Globe size={10} className="text-[#94a3b8]" />
          <span className="text-[10px] text-[#64748b]">app.xenithvector.com</span>
        </div>
        <div className="h-5 w-16 rounded-md bg-white/5" />
      </div>

      {/* Body */}
      <div className="flex" style={{ minHeight: 280 }}>
        {/* Sidebar */}
        <div className="flex w-12 flex-col items-center gap-3 border-r border-white/10 py-4">
          {[Home, Users, Package, BarChart3, CheckSquare, FileText].map((Icon, i) => (
            <div
              key={i}
              className={`flex h-8 w-8 items-center justify-center rounded-lg ${
                i === 0 ? 'bg-[#6366f1]/20 text-[#818cf8]' : 'text-[#475569] hover:text-[#64748b]'
              }`}
            >
              <Icon size={14} />
            </div>
          ))}
        </div>

        {/* Content */}
        <div className="flex-1 p-4 space-y-3">
          {/* Top stats */}
          <div className="grid grid-cols-3 gap-2">
            {[
              { label: 'Contactos', value: '1,284', color: '#6366f1' },
              { label: 'Inventario', value: '4,502', color: '#06b6d4' },
              { label: 'Cotizaciones', value: '$98k', color: '#10b981' },
            ].map((s) => (
              <div key={s.label} className="rounded-xl border border-white/5 bg-white/5 p-2.5">
                <p className="text-[9px] text-[#64748b]">{s.label}</p>
                <p className="text-sm font-bold" style={{ color: s.color }}>{s.value}</p>
              </div>
            ))}
          </div>

          {/* Chart placeholder */}
          <div className="rounded-xl border border-white/5 bg-white/5 p-3">
            <div className="mb-2 flex items-center justify-between">
              <span className="text-[9px] font-medium text-[#94a3b8]">Ventas — últimos 7 días</span>
              <span className="text-[9px] text-[#22c55e]">+12.4%</span>
            </div>
            <div className="flex h-12 items-end gap-1">
              {[35, 55, 40, 70, 50, 85, 65].map((h, i) => (
                <div
                  key={i}
                  className="flex-1 rounded-sm"
                  style={{
                    height: `${h}%`,
                    background: i === 5 ? '#6366f1' : 'rgba(99,102,241,0.25)',
                  }}
                />
              ))}
            </div>
          </div>

          {/* Table rows */}
          <div className="space-y-1.5">
            {['Empresa Alfa S.A.', 'Distribuciones Beta', 'Gamma Corp'].map((name, i) => (
              <div key={i} className="flex items-center gap-2 rounded-lg bg-white/5 px-3 py-1.5">
                <div className="h-5 w-5 rounded-full bg-[#6366f1]/20 text-[8px] flex items-center justify-center text-[#818cf8] font-bold">
                  {name[0]}
                </div>
                <span className="flex-1 text-[10px] text-[#94a3b8]">{name}</span>
                <span className="text-[9px] text-[#22c55e]">Activo</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Glow effect */}
      <div className="pointer-events-none absolute inset-0 rounded-2xl ring-1 ring-inset ring-white/10" />
    </div>
  );
}

// Helper for inside DashboardMockup
function Home({ size, className }: { size?: number; className?: string }) {
  return (
    <svg width={size ?? 14} height={size ?? 14} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" className={className}>
      <path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" /><polyline points="9 22 9 12 15 12 15 22" />
    </svg>
  );
}

function HeroSection() {
  return (
    <section
      id="inicio"
      className="relative overflow-hidden bg-[#ffffff] pt-32 pb-20 lg:pt-40 lg:pb-32"
    >
      {/* Background gradient blobs */}
      <div className="pointer-events-none absolute inset-0">
        <div className="absolute -top-40 -right-40 h-[600px] w-[600px] rounded-full bg-[#eef2ff] opacity-60 blur-3xl" />
        <div className="absolute top-20 -left-20 h-[400px] w-[400px] rounded-full bg-[#f0fdf4] opacity-40 blur-3xl" />
      </div>

      <div className="relative mx-auto max-w-7xl px-6 lg:px-8">
        <div className="grid items-center gap-12 lg:grid-cols-2 lg:gap-16">
          {/* Left: Copy */}
          <div>
            <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-[#e0e7ff] bg-[#eef2ff] px-4 py-1.5">
              <Star size={13} className="text-[#6366f1]" fill="#6366f1" />
              <span className="text-xs font-semibold text-[#6366f1]">
                Plataforma líder en gestión empresarial
              </span>
            </div>

            <h1 className="text-5xl font-black leading-[1.05] tracking-tight text-[#0f172a] lg:text-6xl xl:text-7xl">
              Gestiona tu
              <br />
              empresa con{' '}
              <span className="bg-gradient-to-r from-[#6366f1] to-[#818cf8] bg-clip-text text-transparent">
                inteligencia
              </span>
            </h1>

            <p className="mt-6 text-lg leading-relaxed text-[#475569] lg:text-xl">
              CRM, inventario, rastreo RFID, cotizaciones, tareas y reportes.
              Centraliza toda tu operación en una sola plataforma diseñada
              para empresas que quieren crecer.
            </p>

            <div className="mt-8 flex flex-wrap gap-3">
              <Link
                href="/plans"
                className="flex items-center gap-2 rounded-xl bg-[#6366f1] px-6 py-3.5 text-base font-semibold text-white shadow-lg shadow-[#6366f1]/30 transition-all hover:bg-[#4f46e5] hover:shadow-xl hover:shadow-[#6366f1]/40 hover:-translate-y-0.5"
              >
                Comenzar gratis
                <ArrowRight size={16} />
              </Link>
              <button
                onClick={() => document.getElementById('servicios')?.scrollIntoView({ behavior: 'smooth' })}
                className="flex items-center gap-2 rounded-xl border border-[#e2e8f0] bg-[#ffffff] px-6 py-3.5 text-base font-semibold text-[#0f172a] transition-all hover:border-[#6366f1] hover:text-[#6366f1]"
              >
                Ver servicios
                <ChevronRight size={16} />
              </button>
            </div>

            {/* Trust indicators */}
            <div className="mt-10 flex flex-wrap items-center gap-6">
              {[
                { icon: Shield, text: 'Datos seguros' },
                { icon: Zap, text: 'Sin contratos' },
                { icon: Clock, text: 'Soporte 24/7' },
              ].map(({ icon: Icon, text }) => (
                <div key={text} className="flex items-center gap-2">
                  <Icon size={15} className="text-[#6366f1]" />
                  <span className="text-sm font-medium text-[#64748b]">{text}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Right: Dashboard mockup */}
          <div className="relative">
            <div className="absolute -inset-4 rounded-3xl bg-gradient-to-br from-[#eef2ff] to-[#f0fdf4] blur-2xl opacity-50" />
            <div className="relative">
              <DashboardMockup />
              {/* Floating badge */}
              <div className="absolute -bottom-4 -left-4 flex items-center gap-2 rounded-2xl border border-[#e0e7ff] bg-[#ffffff] px-4 py-2.5 shadow-xl">
                <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#dcfce7]">
                  <TrendingUp size={15} className="text-[#16a34a]" />
                </div>
                <div>
                  <p className="text-xs font-bold text-[#0f172a]">+32% eficiencia</p>
                  <p className="text-[10px] text-[#64748b]">vs. gestión manual</p>
                </div>
              </div>
              <div className="absolute -top-4 -right-2 flex items-center gap-2 rounded-2xl border border-[#e0e7ff] bg-[#ffffff] px-4 py-2.5 shadow-xl">
                <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#eef2ff]">
                  <Users size={15} className="text-[#6366f1]" />
                </div>
                <div>
                  <p className="text-xs font-bold text-[#0f172a]">500+ empresas</p>
                  <p className="text-[10px] text-[#64748b]">confían en Xenith</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

// ─── Stats bar ────────────────────────────────────────────────────────────────

function StatsBar() {
  const stats = [
    { value: '500+', label: 'Empresas activas', icon: Building2 },
    { value: '99.9%', label: 'Disponibilidad SLA', icon: Zap },
    { value: '6', label: 'Módulos integrados', icon: Layers },
    { value: '24/7', label: 'Soporte técnico', icon: Clock },
  ];

  return (
    <div className="bg-[#0f172a]">
      <div className="mx-auto max-w-7xl px-6 py-12 lg:px-8">
        <div className="grid grid-cols-2 gap-8 lg:grid-cols-4">
          {stats.map(({ value, label, icon: Icon }) => (
            <div key={label} className="flex flex-col items-center gap-3 text-center">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white/5 ring-1 ring-white/10">
                <Icon size={22} className="text-[#818cf8]" />
              </div>
              <div>
                <p className="text-3xl font-black text-white">{value}</p>
                <p className="mt-0.5 text-sm text-[#64748b]">{label}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// ─── Services ─────────────────────────────────────────────────────────────────

const SERVICES = [
  {
    icon: Users,
    name: 'CRM Inteligente',
    desc: 'Gestiona contactos, empresas y leads. Pipeline de ventas visual con seguimiento completo del ciclo comercial.',
    color: '#6366f1',
    bg: '#eef2ff',
    features: ['Contactos y empresas', 'Pipeline de ventas', 'Historial de interacciones'],
  },
  {
    icon: Radio,
    name: 'Rastreo RFID',
    desc: 'Identifica y rastrea activos con tecnología RFID en tiempo real. Control total de tu inventario físico.',
    color: '#0ea5e9',
    bg: '#f0f9ff',
    features: ['Lectura en tiempo real', 'Historial de ubicaciones', 'Alertas automáticas'],
  },
  {
    icon: Package,
    name: 'Inventario',
    desc: 'Control de stock con movimientos, ubicaciones y checkout rápido. Nunca pierdas el rastro de tus productos.',
    color: '#10b981',
    bg: '#f0fdf4',
    features: ['Entradas y salidas', 'Múltiples ubicaciones', 'Checkout rápido RFID'],
  },
  {
    icon: FileText,
    name: 'Cotizaciones',
    desc: 'Genera cotizaciones y facturas profesionales en segundos. Flujo completo desde propuesta hasta cobro.',
    color: '#f59e0b',
    bg: '#fffbeb',
    features: ['Cotizaciones en PDF', 'Facturación digital', 'Seguimiento de pagos'],
  },
  {
    icon: CheckSquare,
    name: 'Gestión de Tareas',
    desc: 'Tableros Kanban para equipos. Organiza proyectos, asigna responsables y da seguimiento al progreso.',
    color: '#ec4899',
    bg: '#fdf2f8',
    features: ['Tableros Kanban', 'Asignación de equipo', 'Fechas y prioridades'],
  },
  {
    icon: BarChart3,
    name: 'Reportes & Analytics',
    desc: 'Dashboards con datos en tiempo real. Métricas de CRM, inventario y finanzas para tomar mejores decisiones.',
    color: '#8b5cf6',
    bg: '#f5f3ff',
    features: ['Dashboard ejecutivo', 'Exportación de datos', 'Reportes automáticos'],
  },
];

function ServicesSection() {
  return (
    <section id="servicios" className="bg-[#f8fafc] py-24 lg:py-32">
      <div className="mx-auto max-w-7xl px-6 lg:px-8">
        {/* Header */}
        <div className="mx-auto max-w-2xl text-center">
          <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-[#e0e7ff] bg-[#eef2ff] px-4 py-1.5">
            <span className="text-xs font-semibold text-[#6366f1]">Plataforma completa</span>
          </div>
          <h2 className="text-4xl font-black tracking-tight text-[#0f172a] lg:text-5xl">
            Todo lo que necesitas
            <br />
            <span className="text-[#6366f1]">en un solo lugar</span>
          </h2>
          <p className="mt-4 text-lg text-[#475569]">
            Seis módulos potentes que trabajan juntos para darte visibilidad
            y control total sobre tu operación.
          </p>
        </div>

        {/* Cards grid */}
        <div className="mt-16 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {SERVICES.map((svc) => (
            <div
              key={svc.name}
              className="group relative flex flex-col rounded-2xl border border-[#e2e8f0] bg-[#ffffff] p-6 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-xl hover:border-transparent"
              style={{ ['--hover-shadow' as string]: `${svc.color}15` }}
            >
              {/* Icon */}
              <div
                className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl"
                style={{ background: svc.bg }}
              >
                <svc.icon size={22} style={{ color: svc.color }} />
              </div>

              <h3 className="mb-2 text-lg font-bold text-[#0f172a]">{svc.name}</h3>
              <p className="mb-4 flex-1 text-sm leading-relaxed text-[#64748b]">{svc.desc}</p>

              {/* Features list */}
              <ul className="space-y-1.5">
                {svc.features.map((f) => (
                  <li key={f} className="flex items-center gap-2">
                    <div
                      className="flex h-4 w-4 flex-shrink-0 items-center justify-center rounded-full"
                      style={{ background: svc.bg }}
                    >
                      <Check size={9} style={{ color: svc.color }} strokeWidth={3} />
                    </div>
                    <span className="text-xs font-medium text-[#475569]">{f}</span>
                  </li>
                ))}
              </ul>

              {/* Hover accent line */}
              <div
                className="absolute bottom-0 left-6 right-6 h-0.5 rounded-full opacity-0 transition-opacity group-hover:opacity-100"
                style={{ background: svc.color }}
              />
            </div>
          ))}
        </div>

        {/* CTA */}
        <div className="mt-16 flex justify-center">
          <Link
            href="/plans"
            className="flex items-center gap-2 rounded-xl bg-[#0f172a] px-8 py-4 text-base font-semibold text-white transition-all hover:bg-[#1e293b] hover:shadow-xl hover:-translate-y-0.5"
          >
            Ver planes y precios
            <ArrowRight size={16} />
          </Link>
        </div>
      </div>
    </section>
  );
}

// ─── Pricing ──────────────────────────────────────────────────────────────────

const PLANS = [
  {
    slug: 'STARTER',
    name: 'Starter',
    tagline: 'Para empezar',
    price: '—',
    color: '#6366f1',
    bg: '#eef2ff',
    badge: null,
    features: [
      'Hasta 2 usuarios',
      'CRM básico',
      'Inventario esencial',
      'Cotizaciones',
      'Soporte por email',
    ],
  },
  {
    slug: 'BUSINESS',
    name: 'Business',
    tagline: 'Para equipos',
    price: '—',
    color: '#0ea5e9',
    bg: '#f0f9ff',
    badge: 'Popular',
    features: [
      'Hasta 10 usuarios',
      'CRM completo + pipeline',
      'Inventario + RFID',
      'Cotizaciones e Invoices',
      'Calendario y Tareas',
      'Soporte prioritario',
    ],
  },
  {
    slug: 'AUDIOVISUAL_PRO',
    name: 'Audiovisual Pro',
    tagline: 'Producción y eventos AV',
    price: '—',
    color: '#8b5cf6',
    bg: '#f5f3ff',
    badge: null,
    features: [
      'Usuarios ilimitados',
      'Todo en Business',
      'Gestión de equipos AV',
      'Checkout RFID avanzado',
      'Reportes de producción',
      'Gestión de proveedores',
    ],
  },
  {
    slug: 'WEDDING_SUITE',
    name: 'Wedding Suite',
    tagline: 'Bodas y eventos sociales',
    price: '—',
    color: '#ec4899',
    bg: '#fdf2f8',
    badge: null,
    features: [
      'Usuarios ilimitados',
      'Todo en Business',
      'CRM para parejas y familias',
      'Timeline de boda',
      'Cotizaciones personalizadas',
      'Gestión de proveedores',
    ],
  },
  {
    slug: 'ENTERPRISE',
    name: 'Enterprise',
    tagline: 'Para grandes operaciones',
    price: 'A medida',
    color: '#f59e0b',
    bg: '#fffbeb',
    badge: 'Personalizado',
    features: [
      'Usuarios ilimitados',
      'Todos los módulos',
      'SLA garantizado',
      'Onboarding dedicado',
      'Integración a medida',
      'Soporte 24/7',
    ],
  },
];

function PricingSection() {
  return (
    <section id="planes" className="bg-[#ffffff] py-24 lg:py-32">
      <div className="mx-auto max-w-7xl px-6 lg:px-8">
        {/* Header */}
        <div className="mx-auto max-w-2xl text-center">
          <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-[#e0e7ff] bg-[#eef2ff] px-4 py-1.5">
            <span className="text-xs font-semibold text-[#6366f1]">7 días gratis en todos los planes</span>
          </div>
          <h2 className="text-4xl font-black tracking-tight text-[#0f172a] lg:text-5xl">
            Planes para cada
            <br />
            <span className="text-[#6366f1]">tipo de negocio</span>
          </h2>
          <p className="mt-4 text-lg text-[#475569]">
            Empieza con una prueba gratuita de <strong>7 días</strong> sin tarjeta de crédito.
            Elige el plan que mejor se adapte a tu operación.
          </p>
        </div>

        {/* Cards */}
        <div className="mt-16 grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
          {PLANS.map((plan) => (
            <div
              key={plan.slug}
              className="relative flex flex-col rounded-2xl border border-[#e2e8f0] bg-[#ffffff] p-6 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-xl"
            >
              {plan.badge && (
                <div
                  className="absolute -top-3 left-1/2 -translate-x-1/2 rounded-full px-3 py-1 text-xs font-bold text-white shadow-sm"
                  style={{ background: plan.color }}
                >
                  {plan.badge}
                </div>
              )}

              {/* Icon circle */}
              <div
                className="mb-4 flex h-10 w-10 items-center justify-center rounded-xl"
                style={{ background: plan.bg }}
              >
                <div className="h-4 w-4 rounded-full" style={{ background: plan.color }} />
              </div>

              <h3 className="text-lg font-bold text-[#0f172a]">{plan.name}</h3>
              <p className="mt-0.5 text-xs text-[#64748b]">{plan.tagline}</p>

              <div className="my-4 border-t border-[#f1f5f9]" />

              <p className="text-2xl font-black text-[#0f172a]">
                {plan.price === 'A medida' ? (
                  <span>A medida</span>
                ) : (
                  <span className="text-[#94a3b8]">Por definir</span>
                )}
              </p>
              <p className="mt-0.5 text-[10px] text-[#94a3b8]">precios próximamente</p>

              <ul className="mt-4 flex-1 space-y-2">
                {plan.features.map((f) => (
                  <li key={f} className="flex items-start gap-2">
                    <div
                      className="mt-0.5 flex h-4 w-4 flex-shrink-0 items-center justify-center rounded-full"
                      style={{ background: plan.bg }}
                    >
                      <Check size={9} style={{ color: plan.color }} strokeWidth={3} />
                    </div>
                    <span className="text-xs text-[#475569]">{f}</span>
                  </li>
                ))}
              </ul>

              <Link
                href={`/register?plan=${plan.slug}`}
                className="mt-6 flex items-center justify-center gap-1.5 rounded-xl py-2.5 text-sm font-semibold transition-all hover:-translate-y-0.5"
                style={{
                  background: plan.color,
                  color: '#ffffff',
                  boxShadow: `0 4px 14px ${plan.color}30`,
                }}
              >
                Comenzar gratis
                <ArrowRight size={13} />
              </Link>
              <p className="mt-2 text-center text-[10px] text-[#94a3b8]">7 días de prueba · Sin tarjeta</p>
            </div>
          ))}
        </div>

        {/* Bottom note */}
        <div className="mt-14 rounded-2xl border border-[#e0e7ff] bg-[#eef2ff] p-6 text-center">
          <p className="text-sm font-semibold text-[#4338ca]">
            ¿Necesitas algo diferente?{' '}
            <button
              onClick={() => document.getElementById('contacto')?.scrollIntoView({ behavior: 'smooth' })}
              className="underline underline-offset-2 hover:text-[#6366f1]"
            >
              Contáctanos
            </button>{' '}
            para una solución personalizada.
          </p>
        </div>
      </div>
    </section>
  );
}

// ─── Contact ──────────────────────────────────────────────────────────────────

function ContactSection() {
  const [form, setForm] = useState({ name: '', email: '', company: '', message: '' });
  const [sent, setSent] = useState(false);
  const { toast } = useToast();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSent(true);
    toast.success('¡Mensaje enviado!', {
      description: 'Nos pondremos en contacto contigo en menos de 24 horas.',
    });
  };

  return (
    <section id="contacto" className="bg-[#ffffff] py-24 lg:py-32">
      <div className="mx-auto max-w-7xl px-6 lg:px-8">
        <div className="grid gap-12 lg:grid-cols-2 lg:gap-20">
          {/* Left: Info */}
          <div>
            <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-[#e0e7ff] bg-[#eef2ff] px-4 py-1.5">
              <span className="text-xs font-semibold text-[#6366f1]">Hablemos</span>
            </div>
            <h2 className="text-4xl font-black tracking-tight text-[#0f172a] lg:text-5xl">
              ¿Listo para escalar
              <br />
              <span className="text-[#6366f1]">tu negocio?</span>
            </h2>
            <p className="mt-4 text-lg text-[#475569]">
              Nuestro equipo está disponible para mostrarte cómo Xenith Vector
              puede adaptarse a las necesidades específicas de tu empresa.
            </p>

            {/* Contact info */}
            <div className="mt-8 space-y-5">
              {[
                { icon: Mail, label: 'Email', value: 'contacto@xenithvector.com' },
                { icon: Phone, label: 'Teléfono', value: '+52 (55) 1234-5678' },
                { icon: MapPin, label: 'Oficina', value: 'Ciudad de México, México' },
              ].map(({ icon: Icon, label, value }) => (
                <div key={label} className="flex items-center gap-4">
                  <div className="flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-2xl bg-[#eef2ff]">
                    <Icon size={18} className="text-[#6366f1]" />
                  </div>
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-[#94a3b8]">{label}</p>
                    <p className="text-sm font-medium text-[#0f172a]">{value}</p>
                  </div>
                </div>
              ))}
            </div>

            {/* Value props */}
            <div className="mt-10 rounded-2xl border border-[#e2e8f0] bg-[#f8fafc] p-6">
              <p className="mb-4 text-sm font-bold text-[#0f172a]">Lo que incluye tu prueba gratuita:</p>
              <ul className="space-y-2">
                {[
                  'Acceso completo a todos los módulos por 14 días',
                  'Migración de datos sin costo',
                  'Capacitación personalizada para tu equipo',
                  'Soporte dedicado durante el onboarding',
                ].map((item) => (
                  <li key={item} className="flex items-start gap-2">
                    <Check size={15} className="mt-0.5 flex-shrink-0 text-[#10b981]" strokeWidth={3} />
                    <span className="text-sm text-[#475569]">{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* Right: Form */}
          <div>
            <div className="rounded-2xl border border-[#e2e8f0] bg-[#ffffff] p-8 shadow-xl shadow-[#0f172a]/5">
              {sent ? (
                <div className="flex flex-col items-center py-12 text-center">
                  <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-[#dcfce7]">
                    <Check size={30} className="text-[#16a34a]" strokeWidth={2.5} />
                  </div>
                  <h3 className="text-xl font-bold text-[#0f172a]">¡Mensaje enviado!</h3>
                  <p className="mt-2 text-sm text-[#64748b]">
                    Nos pondremos en contacto contigo en menos de 24 horas.
                  </p>
                  <button
                    onClick={() => setSent(false)}
                    className="mt-6 rounded-xl border border-[#e2e8f0] px-6 py-2.5 text-sm font-medium text-[#475569] hover:bg-[#f8fafc]"
                  >
                    Enviar otro mensaje
                  </button>
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="space-y-5">
                  <div>
                    <h3 className="text-xl font-bold text-[#0f172a]">Contáctanos</h3>
                    <p className="mt-1 text-sm text-[#64748b]">
                      Te respondemos en menos de 24 horas hábiles.
                    </p>
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-[#64748b]">
                        Nombre *
                      </label>
                      <input
                        required
                        type="text"
                        value={form.name}
                        onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                        placeholder="Juan García"
                        className="w-full rounded-xl border border-[#e2e8f0] bg-[#f8fafc] px-4 py-2.5 text-sm text-[#0f172a] placeholder-[#94a3b8] outline-none transition-colors focus:border-[#6366f1] focus:bg-[#ffffff] focus:ring-2 focus:ring-[#6366f1]/10"
                      />
                    </div>
                    <div>
                      <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-[#64748b]">
                        Email *
                      </label>
                      <input
                        required
                        type="email"
                        value={form.email}
                        onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
                        placeholder="juan@empresa.com"
                        className="w-full rounded-xl border border-[#e2e8f0] bg-[#f8fafc] px-4 py-2.5 text-sm text-[#0f172a] placeholder-[#94a3b8] outline-none transition-colors focus:border-[#6366f1] focus:bg-[#ffffff] focus:ring-2 focus:ring-[#6366f1]/10"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-[#64748b]">
                      Empresa
                    </label>
                    <input
                      type="text"
                      value={form.company}
                      onChange={(e) => setForm((f) => ({ ...f, company: e.target.value }))}
                      placeholder="Mi Empresa S.A."
                      className="w-full rounded-xl border border-[#e2e8f0] bg-[#f8fafc] px-4 py-2.5 text-sm text-[#0f172a] placeholder-[#94a3b8] outline-none transition-colors focus:border-[#6366f1] focus:bg-[#ffffff] focus:ring-2 focus:ring-[#6366f1]/10"
                    />
                  </div>

                  <div>
                    <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-[#64748b]">
                      Mensaje *
                    </label>
                    <textarea
                      required
                      rows={4}
                      value={form.message}
                      onChange={(e) => setForm((f) => ({ ...f, message: e.target.value }))}
                      placeholder="Cuéntanos sobre tu empresa y qué necesitas..."
                      className="w-full resize-none rounded-xl border border-[#e2e8f0] bg-[#f8fafc] px-4 py-2.5 text-sm text-[#0f172a] placeholder-[#94a3b8] outline-none transition-colors focus:border-[#6366f1] focus:bg-[#ffffff] focus:ring-2 focus:ring-[#6366f1]/10"
                    />
                  </div>

                  <button
                    type="submit"
                    className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#6366f1] px-6 py-3.5 text-sm font-semibold text-white shadow-lg shadow-[#6366f1]/25 transition-all hover:bg-[#4f46e5] hover:shadow-xl hover:shadow-[#6366f1]/35"
                  >
                    Enviar mensaje
                    <ArrowRight size={15} />
                  </button>

                  <p className="text-center text-xs text-[#94a3b8]">
                    Al enviar aceptas nuestra{' '}
                    <span className="cursor-pointer text-[#6366f1] hover:underline">
                      Política de Privacidad
                    </span>
                  </p>
                </form>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

// ─── Footer ───────────────────────────────────────────────────────────────────

function Footer() {
  const scrollTo = (id: string) => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });

  return (
    <footer className="bg-[#0f172a]">
      {/* Main footer */}
      <div className="mx-auto max-w-7xl px-6 py-16 lg:px-8">
        <div className="grid gap-10 lg:grid-cols-4">
          {/* Brand */}
          <div className="lg:col-span-1">
            <div className="flex items-center">
              <img src="/logo_xenith_vector.png" alt="Xenith Vector" className="h-18 w-auto object-contain brightness-0 invert" />
            </div>
            <p className="mt-4 text-sm leading-relaxed text-[#64748b]">
              La plataforma todo en uno para gestionar tu empresa con tecnología
              de vanguardia.
            </p>
            <div className="mt-6 flex gap-3">
              {[
                { icon: Linkedin, label: 'linkedin' },
                { icon: Twitter, label: 'twitter' },
                { icon: Github, label: 'github' },
              ].map(({ icon: Icon, label }) => (
                <a
                  key={label}
                  href="#"
                  className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/5 text-[#64748b] ring-1 ring-white/10 transition-all hover:bg-[#6366f1]/20 hover:text-[#818cf8]"
                >
                  <Icon size={16} />
                </a>
              ))}
            </div>
          </div>

          {/* Navigation */}
          <div>
            <p className="mb-4 text-xs font-bold uppercase tracking-wider text-[#94a3b8]">
              Navegación
            </p>
            <ul className="space-y-3">
              {[
                { label: 'Inicio', id: 'inicio' },
                { label: 'Servicios', id: 'servicios' },
                { label: 'Planes', id: 'planes' },
                { label: 'Contacto', id: 'contacto' },
              ].map((item) => (
                <li key={item.id}>
                  <button
                    onClick={() => scrollTo(item.id)}
                    className="text-sm text-[#64748b] transition-colors hover:text-white"
                  >
                    {item.label}
                  </button>
                </li>
              ))}
              <li>
                <Link href="/login" className="text-sm text-[#64748b] transition-colors hover:text-white">
                  Ingresar al sistema
                </Link>
              </li>
            </ul>
          </div>

          {/* Modules */}
          <div>
            <p className="mb-4 text-xs font-bold uppercase tracking-wider text-[#94a3b8]">
              Módulos
            </p>
            <ul className="space-y-3">
              {['CRM', 'RFID', 'Inventario', 'Cotizaciones', 'Tareas', 'Reportes'].map((mod) => (
                <li key={mod}>
                  <span className="text-sm text-[#64748b]">{mod}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Contact */}
          <div>
            <p className="mb-4 text-xs font-bold uppercase tracking-wider text-[#94a3b8]">
              Contacto
            </p>
            <ul className="space-y-3">
              {[
                { icon: Mail, text: 'contacto@xenithvector.com' },
                { icon: Phone, text: '+52 (55) 1234-5678' },
                { icon: MapPin, text: 'Ciudad de México, México' },
              ].map(({ icon: Icon, text }) => (
                <li key={text} className="flex items-start gap-2.5">
                  <Icon size={14} className="mt-0.5 flex-shrink-0 text-[#6366f1]" />
                  <span className="text-sm text-[#64748b]">{text}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>

      {/* Bottom bar */}
      <div className="border-t border-white/5">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-3 px-6 py-5 text-xs text-[#475569] sm:flex-row lg:px-8">
          <span>© {new Date().getFullYear()} Xenith Vector. Todos los derechos reservados.</span>
          <div className="flex gap-5">
            <span className="cursor-pointer hover:text-[#94a3b8]">Política de Privacidad</span>
            <span className="cursor-pointer hover:text-[#94a3b8]">Términos de Uso</span>
          </div>
        </div>
      </div>
    </footer>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function LandingPage() {
  const router = useRouter();

  useEffect(() => {
    if (isAuthenticated()) {
      router.replace('/dashboard');
    }
  }, [router]);

  return (
    <div className="min-h-screen" style={{ scrollBehavior: 'smooth' }}>
      <Navbar />
      <HeroSection />
      <StatsBar />
      <ServicesSection />
      <PricingSection />
      <ContactSection />
      <Footer />
    </div>
  );
}
