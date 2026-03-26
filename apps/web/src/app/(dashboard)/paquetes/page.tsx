'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Plus, Search, Boxes, Package2, ToggleLeft, ToggleRight, Pencil } from 'lucide-react';
import { ModuleGate } from '@/components/module-gate';
import { usePackages, usePackageStats } from '@/modules/packages/hooks/use-packages';
import type { Package } from '@xenith/shared-types';

function formatCOP(n: number) {
  return `$${Math.round(n).toLocaleString('es-CO')}`;
}

function packageTotal(pkg: Package): number {
  return pkg.items.reduce((sum, item) => {
    return sum + Number(item.unitPrice) * item.quantity * (item.days ?? 1);
  }, 0);
}

export default function PaquetesPage() {
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);

  const { data, isLoading } = usePackages({ search, page });
  const { data: stats } = usePackageStats();

  const packages = (data?.data ?? []) as Package[];
  const meta = data?.meta;

  return (
    <ModuleGate moduleSlug="paquetes">
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-white">Paquetes</h1>
            <p className="mt-1 text-sm text-slate-400">
              Paquetes predeterminados de productos y servicios para cotizaciones
            </p>
          </div>
          <Link
            href="/paquetes/new"
            className="flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700"
          >
            <Plus size={16} />
            Nuevo Paquete
          </Link>
        </div>

        {/* Stats */}
        {stats && (
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
            <div className="rounded-xl border border-white/10 bg-white/5 p-4">
              <p className="text-xs text-slate-400">Total Paquetes</p>
              <p className="mt-1 text-2xl font-bold text-white">{stats.total}</p>
            </div>
            <div className="rounded-xl border border-white/10 bg-white/5 p-4">
              <p className="text-xs text-slate-400">Activos</p>
              <p className="mt-1 text-2xl font-bold text-emerald-400">{stats.active}</p>
            </div>
            <div className="rounded-xl border border-white/10 bg-white/5 p-4">
              <p className="text-xs text-slate-400">Inactivos</p>
              <p className="mt-1 text-2xl font-bold text-slate-400">{stats.total - stats.active}</p>
            </div>
          </div>
        )}

        {/* Search */}
        <div className="relative">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="Buscar paquetes..."
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1); }}
            className="w-full rounded-xl border border-white/10 bg-white/5 py-2.5 pl-9 pr-4 text-sm text-slate-200 placeholder-slate-500 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
          />
        </div>

        {/* Packages grid */}
        {isLoading ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-40 animate-pulse rounded-xl bg-white/5" />
            ))}
          </div>
        ) : packages.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-xl border border-white/10 bg-white/5 py-16">
            <Boxes size={40} className="text-slate-600" />
            <p className="mt-3 text-slate-400">
              {search ? 'No se encontraron paquetes' : 'No hay paquetes creados'}
            </p>
            {!search && (
              <Link
                href="/paquetes/new"
                className="mt-4 flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700"
              >
                <Plus size={14} />
                Crear primer paquete
              </Link>
            )}
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {packages.map((pkg) => (
              <Link
                key={pkg.id}
                href={`/paquetes/${pkg.id}`}
                className="group relative flex flex-col rounded-xl border border-white/10 bg-white/5 p-5 transition-colors hover:border-indigo-500/40 hover:bg-white/8"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <div className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-lg bg-indigo-500/20">
                      <Package2 size={18} className="text-indigo-400" />
                    </div>
                    <div className="min-w-0">
                      <p className="truncate font-semibold text-white">{pkg.name}</p>
                      {pkg.description && (
                        <p className="truncate text-xs text-slate-400">{pkg.description}</p>
                      )}
                    </div>
                  </div>
                  <div className="flex-shrink-0">
                    {pkg.isActive ? (
                      <ToggleRight size={18} className="text-emerald-400" />
                    ) : (
                      <ToggleLeft size={18} className="text-slate-500" />
                    )}
                  </div>
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-white/5 pt-3">
                  <span className="text-xs text-slate-400">
                    {pkg._count.items} {pkg._count.items === 1 ? 'ítem' : 'ítems'}
                  </span>
                  <span className="text-sm font-semibold text-indigo-300">
                    {formatCOP(packageTotal(pkg))}
                  </span>
                </div>

                <div className="absolute right-4 top-4 hidden items-center gap-1 group-hover:flex">
                  <span className="flex items-center gap-1 rounded-lg bg-indigo-600/20 px-2 py-0.5 text-xs text-indigo-400">
                    <Pencil size={11} /> Editar
                  </span>
                </div>
              </Link>
            ))}
          </div>
        )}

        {/* Pagination */}
        {meta && meta.totalPages > 1 && (
          <div className="flex items-center justify-center gap-2">
            <button
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={page === 1}
              className="rounded-lg border border-white/10 px-3 py-1.5 text-sm text-slate-400 hover:bg-white/5 disabled:opacity-40"
            >
              Anterior
            </button>
            <span className="text-sm text-slate-400">
              {page} / {meta.totalPages}
            </span>
            <button
              onClick={() => setPage((p) => Math.min(meta.totalPages, p + 1))}
              disabled={page === meta.totalPages}
              className="rounded-lg border border-white/10 px-3 py-1.5 text-sm text-slate-400 hover:bg-white/5 disabled:opacity-40"
            >
              Siguiente
            </button>
          </div>
        )}
      </div>
    </ModuleGate>
  );
}
