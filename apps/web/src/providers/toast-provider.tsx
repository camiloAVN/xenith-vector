'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { CheckCircle2, XCircle, AlertTriangle, Info, X } from 'lucide-react';
import { useTheme } from './theme-provider';

// ─── Types ────────────────────────────────────────────────────────────────────

export type ToastType = 'success' | 'error' | 'warning' | 'info';

export interface ToastOptions {
  description?: string;
  duration?: number; // ms, default 4500
}

interface ToastItem extends ToastOptions {
  id: string;
  type: ToastType;
  title: string;
}

interface ToastContextValue {
  toasts: ToastItem[];
  add: (type: ToastType, title: string, opts?: ToastOptions) => void;
  remove: (id: string) => void;
}

// ─── Context ──────────────────────────────────────────────────────────────────

const ToastContext = createContext<ToastContextValue | null>(null);

// ─── Per-type config ──────────────────────────────────────────────────────────

const CONFIG: Record<
  ToastType,
  { icon: typeof CheckCircle2; accent: string; iconColor: string; progressColor: string }
> = {
  success: {
    icon: CheckCircle2,
    accent: '#10b981',
    iconColor: 'text-[#10b981]',
    progressColor: '#10b981',
  },
  error: {
    icon: XCircle,
    accent: '#ef4444',
    iconColor: 'text-[#ef4444]',
    progressColor: '#ef4444',
  },
  warning: {
    icon: AlertTriangle,
    accent: '#f59e0b',
    iconColor: 'text-[#f59e0b]',
    progressColor: '#f59e0b',
  },
  info: {
    icon: Info,
    accent: '#6366f1',
    iconColor: 'text-[#818cf8]',
    progressColor: '#6366f1',
  },
};

// ─── Single toast item ────────────────────────────────────────────────────────

function Toast({ toast, onRemove }: { toast: ToastItem; onRemove: (id: string) => void }) {
  const [phase, setPhase] = useState<'enter' | 'idle' | 'exit'>('enter');
  const duration = toast.duration ?? 4500;
  const cfg = CONFIG[toast.type];
  const Icon = cfg.icon;
  const { themeConfig } = useTheme();
  const isLight = themeConfig.type === 'light';

  // enter → idle after animation completes
  useEffect(() => {
    const t = setTimeout(() => setPhase('idle'), 400);
    return () => clearTimeout(t);
  }, []);

  const dismiss = useCallback(() => {
    setPhase('exit');
    setTimeout(() => onRemove(toast.id), 320);
  }, [toast.id, onRemove]);

  // auto-dismiss
  useEffect(() => {
    const t = setTimeout(dismiss, duration);
    return () => clearTimeout(t);
  }, [duration, dismiss]);

  // pause progress bar on hover
  const barRef = useRef<HTMLDivElement>(null);
  const handleMouseEnter = () => barRef.current?.style.setProperty('animation-play-state', 'paused');
  const handleMouseLeave = () => barRef.current?.style.setProperty('animation-play-state', 'running');

  const phaseClass =
    phase === 'enter'
      ? 'toast-enter'
      : phase === 'exit'
        ? 'toast-exit'
        : '';

  return (
    <div
      className={`${phaseClass} group relative flex w-full items-start gap-3 overflow-hidden rounded-2xl border p-4 shadow-2xl backdrop-blur-md ${
        isLight
          ? 'border-slate-200 bg-white/95 shadow-slate-300/40'
          : 'border-white/10 bg-[#0f172a]/95 shadow-black/50'
      }`}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      role="alert"
    >
      {/* Left accent strip */}
      <div
        className="absolute left-0 top-3 bottom-3 w-[3px] rounded-full"
        style={{ background: cfg.accent }}
      />

      {/* Icon */}
      <div className={`mt-0.5 flex-shrink-0 ${cfg.iconColor}`}>
        <Icon size={18} strokeWidth={2} />
      </div>

      {/* Content */}
      <div className="min-w-0 flex-1 pr-1">
        <p className={`text-sm font-semibold leading-snug ${isLight ? 'text-slate-900' : 'text-white'}`}>
          {toast.title}
        </p>
        {toast.description && (
          <p className={`mt-1 text-xs leading-relaxed ${isLight ? 'text-slate-500' : 'text-slate-400'}`}>
            {toast.description}
          </p>
        )}
      </div>

      {/* Close button */}
      <button
        onClick={dismiss}
        className={`mt-0.5 flex-shrink-0 rounded-lg p-1 opacity-0 transition-all group-hover:opacity-100 ${
          isLight
            ? 'text-slate-400 hover:bg-slate-100 hover:text-slate-600'
            : 'text-slate-500 hover:bg-white/10 hover:text-slate-300'
        }`}
        aria-label="Cerrar"
      >
        <X size={13} />
      </button>

      {/* Progress bar */}
      <div
        ref={barRef}
        className="toast-progress absolute bottom-0 left-0 h-[2px]"
        style={{
          background: cfg.progressColor,
          animationDuration: `${duration}ms`,
        }}
      />
    </div>
  );
}

// ─── Container (rendered inside provider) ────────────────────────────────────

function ToastContainer() {
  const ctx = useContext(ToastContext);
  if (!ctx || ctx.toasts.length === 0) return null;

  return (
    <div
      className="pointer-events-none fixed right-4 top-4 z-[9999] flex flex-col-reverse gap-2.5 sm:right-5 sm:top-5"
      style={{ width: 'min(calc(100vw - 2rem), 360px)' }}
      aria-live="polite"
      aria-label="Notificaciones"
    >
      {ctx.toasts.map((t) => (
        <div key={t.id} className="pointer-events-auto">
          <Toast toast={t} onRemove={ctx.remove} />
        </div>
      ))}
    </div>
  );
}

// ─── Provider ─────────────────────────────────────────────────────────────────

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const add = useCallback((type: ToastType, title: string, opts?: ToastOptions) => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => {
      // Keep at most 5 toasts
      const next = prev.length >= 5 ? prev.slice(1) : prev;
      return [...next, { id, type, title, ...opts }];
    });
  }, []);

  const remove = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  return (
    <ToastContext.Provider value={{ toasts, add, remove }}>
      {children}
      <ToastContainer />
    </ToastContext.Provider>
  );
}

// ─── Hook ─────────────────────────────────────────────────────────────────────

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast must be used inside <ToastProvider>');

  return {
    toast: {
      success: (title: string, opts?: ToastOptions) => ctx.add('success', title, opts),
      error:   (title: string, opts?: ToastOptions) => ctx.add('error',   title, opts),
      warning: (title: string, opts?: ToastOptions) => ctx.add('warning', title, opts),
      info:    (title: string, opts?: ToastOptions) => ctx.add('info',    title, opts),
    },
  };
}
