'use client';
import { FileText } from 'lucide-react';
import { ModuleGate } from '@/components/module-gate';
import { ModulePlaceholder } from '@/components/module-placeholder';

export default function QuotesPage() {
  return (
    <ModuleGate moduleSlug="quotes">
      <ModulePlaceholder icon={FileText} name="Cotizaciones" />
    </ModuleGate>
  );
}
