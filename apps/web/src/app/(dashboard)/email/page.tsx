'use client';
import { Mail } from 'lucide-react';
import { ModuleGate } from '@/components/module-gate';
import { ModulePlaceholder } from '@/components/module-placeholder';

export default function EmailPage() {
  return (
    <ModuleGate moduleSlug="email">
      <ModulePlaceholder icon={Mail} name="Correos" />
    </ModuleGate>
  );
}
