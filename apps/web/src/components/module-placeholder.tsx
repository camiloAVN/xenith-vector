import { type LucideIcon } from 'lucide-react';

interface ModulePlaceholderProps {
  icon: LucideIcon;
  name: string;
}

export function ModulePlaceholder({ icon: Icon, name }: ModulePlaceholderProps) {
  return (
    <div className="flex flex-col items-center justify-center py-20 text-center">
      <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-blue-50 text-blue-400">
        <Icon size={32} />
      </div>
      <h1 className="text-xl font-semibold text-gray-900">{name}</h1>
      <p className="mt-2 text-sm text-gray-500">Este módulo está en desarrollo</p>
    </div>
  );
}
