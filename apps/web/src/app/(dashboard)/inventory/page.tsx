'use client';
import { Package } from 'lucide-react';
import { ModuleGate } from '@/components/module-gate';
import { ModulePlaceholder } from '@/components/module-placeholder';

export default function InventoryPage() {
  return (
    <ModuleGate moduleSlug="inventory">
      <ModulePlaceholder icon={Package} name="Inventario" />
    </ModuleGate>
  );
}
