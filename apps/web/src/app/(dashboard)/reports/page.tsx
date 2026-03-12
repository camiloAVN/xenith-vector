'use client';
import { BarChart3 } from 'lucide-react';
import { ModuleGate } from '@/components/module-gate';
import { ModulePlaceholder } from '@/components/module-placeholder';

export default function ReportsPage() {
  return (
    <ModuleGate moduleSlug="reports">
      <ModulePlaceholder icon={BarChart3} name="Reportes" />
    </ModuleGate>
  );
}
