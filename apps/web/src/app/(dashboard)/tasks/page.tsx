'use client';
import { CheckSquare } from 'lucide-react';
import { ModuleGate } from '@/components/module-gate';
import { ModulePlaceholder } from '@/components/module-placeholder';

export default function TasksPage() {
  return (
    <ModuleGate moduleSlug="tasks">
      <ModulePlaceholder icon={CheckSquare} name="Tareas" />
    </ModuleGate>
  );
}
