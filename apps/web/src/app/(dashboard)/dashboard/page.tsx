'use client';

import Link from 'next/link';
import {
  Users,
  Package,
  Radio,
  FileText,
  Receipt,
  Mail,
  Calendar,
  CheckSquare,
  BarChart3,
  type LucideIcon,
} from 'lucide-react';
import { useAuth } from '@/providers/auth-provider';
import { getActiveModules } from '@/lib/module-loader';

const ICON_MAP: Record<string, LucideIcon> = {
  Users,
  Package,
  Radio,
  FileText,
  Receipt,
  Mail,
  Calendar,
  CheckSquare,
  BarChart3,
};

export default function DashboardPage() {
  const { user } = useAuth();
  const activeModules = getActiveModules(user?.modules ?? []);

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-gray-900">
          Bienvenido{user?.role ? `, ${user.role}` : ''}
        </h1>
        <p className="mt-1 text-sm text-gray-500">
          Aquí tienes un resumen de tus módulos activos.
        </p>
      </div>

      {activeModules.length === 0 ? (
        <div className="rounded-lg border border-dashed border-gray-300 bg-white p-12 text-center">
          <p className="text-gray-500">No tienes módulos activos.</p>
          <p className="mt-1 text-sm text-gray-400">
            Contacta al administrador para activar módulos en tu organización.
          </p>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {activeModules.map((mod) => {
            const Icon = ICON_MAP[mod.icon] ?? Users;
            return (
              <div
                key={mod.slug}
                className="flex flex-col rounded-lg border border-gray-200 bg-white p-5 shadow-sm"
              >
                <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-lg bg-blue-50 text-blue-600">
                  <Icon size={20} />
                </div>
                <h2 className="text-sm font-semibold text-gray-900">{mod.name}</h2>
                <p className="mt-1 flex-1 text-xs text-gray-500">{mod.description}</p>
                <Link
                  href={mod.route}
                  className="mt-4 inline-flex items-center justify-center rounded-md bg-blue-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-blue-700"
                >
                  Ir
                </Link>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
