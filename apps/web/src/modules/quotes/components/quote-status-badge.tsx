import { Badge } from '@/components/ui/badge';

const STATUS_CONFIG: Record<string, { label: string; variant: 'default' | 'success' | 'warning' | 'danger' | 'info' | 'purple' | 'slate' }> = {
  DRAFT:    { label: 'Borrador',  variant: 'slate'   },
  SENT:     { label: 'Enviada',   variant: 'info'    },
  VIEWED:   { label: 'Vista',     variant: 'default' },
  ACCEPTED: { label: 'Aceptada', variant: 'success'  },
  REJECTED: { label: 'Rechazada', variant: 'danger'  },
  EXPIRED:  { label: 'Vencida',  variant: 'warning'  },
};

export function QuoteStatusBadge({ status }: { status: string }) {
  const cfg = STATUS_CONFIG[status] ?? { label: status, variant: 'default' as const };
  return <Badge variant={cfg.variant}>{cfg.label}</Badge>;
}
