'use client';
import { Calendar } from 'lucide-react';
import { ModuleGate } from '@/components/module-gate';
import { ModulePlaceholder } from '@/components/module-placeholder';

export default function CalendarPage() {
  return (
    <ModuleGate moduleSlug="calendar">
      <ModulePlaceholder icon={Calendar} name="Calendario" />
    </ModuleGate>
  );
}
