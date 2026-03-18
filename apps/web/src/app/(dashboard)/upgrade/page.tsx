'use client';

import { Lock } from 'lucide-react';
import { useToast } from '@/providers/toast-provider';

export default function UpgradePage() {
  const { toast } = useToast();
  return (
    <div className="flex flex-col items-center justify-center py-20 text-center">
      <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-amber-50 text-amber-400">
        <Lock size={32} />
      </div>
      <h1 className="text-xl font-semibold text-gray-900">Módulo no disponible</h1>
      <p className="mt-2 text-sm text-gray-500">
        Este módulo no está incluido en tu plan actual.
      </p>
      <button
        onClick={() => toast.info('Solicitud enviada', { description: 'El administrador se pondrá en contacto contigo.' })}
        className="mt-6 rounded-md bg-blue-600 px-5 py-2 text-sm font-semibold text-white hover:bg-blue-700"
      >
        Solicitar activación
      </button>
    </div>
  );
}
