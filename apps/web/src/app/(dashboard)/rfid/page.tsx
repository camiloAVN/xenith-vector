'use client';
import { Radio } from 'lucide-react';
import { ModuleGate } from '@/components/module-gate';
import { ModulePlaceholder } from '@/components/module-placeholder';

export default function RfidPage() {
  return (
    <ModuleGate moduleSlug="rfid">
      <ModulePlaceholder icon={Radio} name="RFID" />
    </ModuleGate>
  );
}
