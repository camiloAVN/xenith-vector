import { Badge } from '@/components/ui/badge';

const STATUS_CONFIG: Record<string, { label: string; variant: 'success' | 'info' | 'warning' | 'purple' | 'danger' | 'slate' | 'default' }> = {
  AVAILABLE:   { label: 'Disponible',    variant: 'success' },
  RESERVED:    { label: 'Reservado',     variant: 'info'    },
  RENTED:      { label: 'En Renta',      variant: 'warning' },
  IN_TRANSIT:  { label: 'En Tránsito',   variant: 'default' },
  MAINTENANCE: { label: 'Mantenimiento', variant: 'purple'  },
  LOST:        { label: 'Perdido',       variant: 'danger'  },
  RETIRED:     { label: 'Retirado',      variant: 'slate'   },
};

export function StockStatusBadge({ status }: { status: string }) {
  const cfg = STATUS_CONFIG[status] ?? { label: status, variant: 'default' as const };
  return <Badge variant={cfg.variant}>{cfg.label}</Badge>;
}
