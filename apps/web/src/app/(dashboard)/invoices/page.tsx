'use client';
import { Receipt } from 'lucide-react';
import { ModuleGate } from '@/components/module-gate';
import { ModulePlaceholder } from '@/components/module-placeholder';

export default function InvoicesPage() {
  return (
    <ModuleGate moduleSlug="invoices">
      <ModulePlaceholder icon={Receipt} name="Facturación" />
    </ModuleGate>
  );
}
