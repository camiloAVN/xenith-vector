import React from 'react';

const TYPE_STYLES: Record<string, { label: string; className: string }> = {
  WEDDING: { label: 'Boda', className: 'bg-pink-500/20 text-pink-300' },
  CORPORATE: { label: 'Corporativo', className: 'bg-blue-500/20 text-blue-300' },
  CONCERT: { label: 'Concierto', className: 'bg-purple-500/20 text-purple-300' },
  SOCIAL: { label: 'Social', className: 'bg-green-500/20 text-green-300' },
  CONFERENCE: { label: 'Conferencia', className: 'bg-orange-500/20 text-orange-300' },
  EXHIBITION: { label: 'Exhibición', className: 'bg-teal-500/20 text-teal-300' },
  OTHER: { label: 'Otro', className: 'bg-slate-500/20 text-slate-300' },
};

const STATUS_STYLES: Record<string, { label: string; className: string }> = {
  TENTATIVE: { label: 'Tentativo', className: 'bg-yellow-500/20 text-yellow-300' },
  CONFIRMED: { label: 'Confirmado', className: 'bg-green-500/20 text-green-300' },
  IN_PROGRESS: { label: 'En Curso', className: 'bg-blue-500/20 text-blue-300' },
  COMPLETED: { label: 'Completado', className: 'bg-slate-500/20 text-slate-300' },
  CANCELLED: { label: 'Cancelado', className: 'bg-red-500/20 text-red-300' },
};

export function EventTypeBadge({ type }: { type: string }) {
  const s = TYPE_STYLES[type] ?? TYPE_STYLES.OTHER;
  return <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${s.className}`}>{s.label}</span>;
}

export function EventStatusBadge({ status }: { status: string }) {
  const s = STATUS_STYLES[status] ?? STATUS_STYLES.TENTATIVE;
  return <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${s.className}`}>{s.label}</span>;
}

export function getEventColor(type: string): string {
  const colors: Record<string, string> = {
    WEDDING: '#EC4899',
    CORPORATE: '#3B82F6',
    CONCERT: '#8B5CF6',
    SOCIAL: '#10B981',
    CONFERENCE: '#F97316',
    EXHIBITION: '#14B8A6',
    OTHER: '#64748B',
  };
  return colors[type] ?? '#64748B';
}
