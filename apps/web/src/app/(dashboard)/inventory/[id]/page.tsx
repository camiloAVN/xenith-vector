'use client';

import { use, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, Plus } from 'lucide-react';
import { useProduct } from '@/modules/inventory/hooks/use-products';
import { useStockItems, useBulkCreateStockItems } from '@/modules/inventory/hooks/use-stock-items';
import { useMovements } from '@/modules/inventory/hooks/use-movements';
import { useLocationsFlat } from '@/modules/inventory/hooks/use-locations';
import { StockStatusBadge } from '@/modules/inventory/components/stock-status-badge';
import { DataTable, type Column } from '@/components/ui/data-table';
import { Badge } from '@/components/ui/badge';
import { Modal } from '@/components/ui/modal';
import { FormField } from '@/components/ui/form-field';
import { ModuleGate } from '@/components/module-gate';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import type { StockItem, StockMovement } from '@xenith/shared-types';

const MOVEMENT_TYPE_LABELS: Record<string, string> = {
  CHECK_OUT: 'Salida', CHECK_IN: 'Entrada', TRANSFER: 'Transferencia',
  MAINTENANCE_OUT: 'A Mantenimiento', MAINTENANCE_IN: 'De Mantenimiento',
  LOST: 'Perdido', FOUND: 'Encontrado', ADJUSTMENT: 'Ajuste',
};

const MOVEMENT_VARIANTS: Record<string, 'warning' | 'success' | 'info' | 'purple' | 'danger' | 'slate'> = {
  CHECK_OUT: 'warning', CHECK_IN: 'success', TRANSFER: 'info',
  MAINTENANCE_OUT: 'purple', MAINTENANCE_IN: 'info',
  LOST: 'danger', FOUND: 'success', ADJUSTMENT: 'slate',
};

const ITEM_COLUMNS: Column<StockItem>[] = [
  { key: 'serialNumber', header: 'Serial', render: (i) => i.serialNumber ?? <span className="text-slate-500">Sin serial</span> },
  { key: 'barcode', header: 'Código', render: (i) => i.barcode ?? '—' },
  { key: 'location', header: 'Ubicación', render: (i) => (i as any).location?.name ?? '—' },
  { key: 'status', header: 'Estado', render: (i) => <StockStatusBadge status={i.status} /> },
  { key: 'condition', header: 'Condición', render: (i) => {
    const variants: Record<string, any> = { NEW: 'success', GOOD: 'info', FAIR: 'warning', DAMAGED: 'danger' };
    const labels: Record<string, string> = { NEW: 'Nuevo', GOOD: 'Bueno', FAIR: 'Regular', DAMAGED: 'Dañado' };
    return <Badge variant={variants[i.condition] ?? 'default'}>{labels[i.condition] ?? i.condition}</Badge>;
  }},
  { key: 'lastMovementAt', header: 'Último movimiento', render: (i) => i.lastMovementAt ? format(new Date(i.lastMovementAt), 'd MMM yyyy', { locale: es }) : '—' },
];

const MOVEMENT_COLUMNS: Column<StockMovement>[] = [
  { key: 'createdAt', header: 'Fecha', render: (m) => format(new Date(m.createdAt), 'd MMM yyyy HH:mm', { locale: es }) },
  { key: 'type', header: 'Tipo', render: (m) => <Badge variant={MOVEMENT_VARIANTS[m.type] ?? 'default'}>{MOVEMENT_TYPE_LABELS[m.type] ?? m.type}</Badge> },
  { key: 'fromLocation', header: 'Desde', render: (m) => (m as any).fromLocation?.name ?? '—' },
  { key: 'toLocation', header: 'Hasta', render: (m) => (m as any).toLocation?.name ?? '—' },
  { key: 'user', header: 'Usuario', render: (m) => (m as any).user ? `${(m as any).user.firstName} ${(m as any).user.lastName}` : '—' },
  { key: 'eventReference', header: 'Referencia', render: (m) => m.eventReference ?? '—' },
];

export default function ProductDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const [tab, setTab] = useState<'items' | 'movements'>('items');
  const [statusFilter, setStatusFilter] = useState('');
  const [addOpen, setAddOpen] = useState(false);
  const [qty, setQty] = useState('1');
  const [locationId, setLocationId] = useState('');

  const { data: product, isLoading } = useProduct(id);
  const { data: itemsData } = useStockItems({ productId: id, status: statusFilter || undefined });
  const { data: movData } = useMovements({ page: 1 });
  const { data: locs } = useLocationsFlat();
  const bulkCreate = useBulkCreateStockItems({ productId: id });

  const items = itemsData?.data ?? [];
  const movements = (movData?.data ?? []).filter((m) => (m.stockItem as any)?.productId === id);

  async function handleAddItems(e: React.FormEvent) {
    e.preventDefault();
    await bulkCreate.mutateAsync({ productId: id, quantity: Number(qty), locationId: locationId || undefined });
    setAddOpen(false);
    setQty('1');
    setLocationId('');
  }

  if (isLoading) return (
    <div className="space-y-4">
      {[1, 2, 3].map((i) => <div key={i} className="h-24 animate-pulse rounded-xl bg-white/5" />)}
    </div>
  );

  if (!product) return <div className="p-8 text-center text-slate-400">Producto no encontrado</div>;

  return (
    <ModuleGate moduleSlug="inventory">
      <div className="space-y-6">
        <div className="flex items-center gap-4">
          <Link href="/inventory" className="rounded-lg p-2 text-slate-400 hover:bg-white/5 hover:text-white">
            <ArrowLeft size={18} />
          </Link>
          <div className="flex-1">
            <h1 className="text-2xl font-bold text-white">{product.name}</h1>
            <p className="mt-0.5 text-sm text-slate-400">SKU: {product.sku} · {product.category?.name ?? 'Sin categoría'}</p>
          </div>
          <Badge variant={product.isActive ? 'success' : 'danger'}>{product.isActive ? 'Activo' : 'Inactivo'}</Badge>
        </div>

        {/* Info cards */}
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
          <div className="rounded-xl border border-white/10 bg-white/5 p-4 text-center">
            <p className="text-xs text-slate-400">Total</p>
            <p className="text-2xl font-bold text-white">{product.stock?.total ?? 0}</p>
          </div>
          <div className="rounded-xl border border-emerald-500/20 bg-emerald-500/5 p-4 text-center">
            <p className="text-xs text-slate-400">Disponibles</p>
            <p className="text-2xl font-bold text-emerald-400">{product.stock?.available ?? 0}</p>
          </div>
          <div className="rounded-xl border border-orange-500/20 bg-orange-500/5 p-4 text-center">
            <p className="text-xs text-slate-400">En Renta</p>
            <p className="text-2xl font-bold text-orange-400">{product.stock?.rented ?? 0}</p>
          </div>
          <div className="rounded-xl border border-violet-500/20 bg-violet-500/5 p-4 text-center">
            <p className="text-xs text-slate-400">Mantenimiento</p>
            <p className="text-2xl font-bold text-violet-400">{product.stock?.maintenance ?? 0}</p>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex gap-1 rounded-xl border border-white/10 bg-white/5 p-1 w-fit">
          {(['items', 'movements'] as const).map((t) => (
            <button
              key={t}
              onClick={() => setTab(t)}
              className={`rounded-lg px-4 py-2 text-sm font-medium transition-colors ${
                tab === t ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              {t === 'items' ? 'Items de Stock' : 'Movimientos'}
            </button>
          ))}
        </div>

        {tab === 'items' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="rounded-xl border border-white/10 bg-slate-800 px-3 py-2 text-sm text-slate-200"
              >
                <option value="">Todos los estados</option>
                {['AVAILABLE', 'RENTED', 'MAINTENANCE', 'LOST', 'RETIRED'].map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
              <button
                onClick={() => setAddOpen(true)}
                className="flex items-center gap-2 rounded-xl bg-indigo-600 px-3 py-2 text-sm font-medium text-white hover:bg-indigo-700"
              >
                <Plus size={15} />
                Agregar Items
              </button>
            </div>
            <DataTable columns={ITEM_COLUMNS} data={items} keyField="id" emptyMessage="Sin items de stock" />
          </div>
        )}

        {tab === 'movements' && (
          <DataTable columns={MOVEMENT_COLUMNS} data={movements} keyField="id" emptyMessage="Sin movimientos registrados" />
        )}

        <Modal open={addOpen} onClose={() => setAddOpen(false)} title="Agregar Items de Stock">
          <form onSubmit={handleAddItems} className="space-y-4">
            <FormField label="Cantidad" type="number" required value={qty} onChange={(e) => setQty(e.target.value)} />
            <FormField as="select" label="Ubicación" value={locationId} onChange={(e) => setLocationId(e.target.value)}>
              <option value="">Sin ubicación</option>
              {(locs ?? []).map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
            </FormField>
            <div className="flex justify-end gap-3 pt-2">
              <button type="button" onClick={() => setAddOpen(false)} className="rounded-xl border border-white/10 px-4 py-2 text-sm text-slate-300 hover:bg-white/5">
                Cancelar
              </button>
              <button type="submit" disabled={bulkCreate.isPending} className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-60">
                {bulkCreate.isPending ? 'Creando...' : `Crear ${qty} item(s)`}
              </button>
            </div>
          </form>
        </Modal>
      </div>
    </ModuleGate>
  );
}
