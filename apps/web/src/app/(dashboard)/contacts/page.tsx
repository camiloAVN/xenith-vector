'use client';
import { Users } from 'lucide-react';
import { ModuleGate } from '@/components/module-gate';
import { ModulePlaceholder } from '@/components/module-placeholder';

export default function ContactsPage() {
  return (
    <ModuleGate moduleSlug="crm">
      <ModulePlaceholder icon={Users} name="Módulo CRM" />
    </ModuleGate>
  );
}
