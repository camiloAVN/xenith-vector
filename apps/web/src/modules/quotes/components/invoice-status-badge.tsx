import { Badge } from '@/components/ui/badge';

const STATUS_CONFIG: Record<string, { label: string; variant: 'default' | 'success' | 'warning' | 'danger' | 'info' | 'purple' | 'slate' }> = {
  DRAFT:           { label: 'Borrador',         variant: 'slate'   },
  SENT:            { label: 'Enviada',           variant: 'info'    },
  PAID:            { label: 'Pagada',            variant: 'success' },
  PARTIALLY_PAID:  { label: 'Pago Parcial',      variant: 'warning' },
  OVERDUE:         { label: 'Vencida',           variant: 'danger'  },
  CANCELLED:       { label: 'Cancelada',         variant: 'slate'   },
};

export function InvoiceStatusBadge({ status }: { status: string }) {
  const cfg = STATUS_CONFIG[status] ?? { label: status, variant: 'default' as const };
  return <Badge variant={cfg.variant}>{cfg.label}</Badge>;
}
