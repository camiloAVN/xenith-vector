'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { PackagePlus, LogOut, PackageCheck, AlertTriangle } from 'lucide-react';
import { useProducts, useProductStats } from '@/modules/inventory/hooks/use-products';
import { useCategories } from '@/modules/inventory/hooks/use-categories';
import { useBulkCreateStockItems } from '@/modules/inventory/hooks/use-stock-items';
import { useLocationsFlat } from '@/modules/inventory/hooks/use-locations';
import { apiPost } from '@/lib/api-client';
import { CheckoutDialog } from '@/modules/inventory/components/checkout-dialog';
import { CheckinDialog } from '@/modules/inventory/components/checkin-dialog';
import { CategoryTree } from '@/modules/inventory/components/category-tree';
import { CategoryManagerModal } from '@/modules/inventory/components/category-manager-modal';
import { DataTable, Pagination, type Column } from '@/components/ui/data-table';
import { SearchInput } from '@/components/ui/search-input';
import { StatCard } from '@/components/ui/stat-card';
import { Modal } from '@/components/ui/modal';
import { FormField } from '@/components/ui/form-field';
import { Badge } from '@/components/ui/badge';
import { ModuleGate } from '@/components/module-gate';
import type { Product } from '@xenith/shared-types';

const COLUMNS: Column<Product>[] = [
  {
    key: 'name',
    header: 'Producto',
    render: (p) => (
      <div>
        <p className="font-medium text-white">{p.name}</p>
        <p className="text-xs text-slate-500">{p.sku}</p>
      </div>
    ),
  },
  { key: 'category', header: 'Categoría', render: (p) => p.category?.name ?? '—' },
  {
    key: 'dailyRentalPrice',
    header: 'Renta/Día',
    render: (p) => p.dailyRentalPrice ? `$${Number(p.dailyRentalPrice).toLocaleString('es-CO')}` : '—',
  },
  {
    key: 'stock',
    header: 'Stock',
    render: (p) => {
      const s = p.stock;
      if (!s) return '—';
      const low = s.available < p.minStock;
      return (
        <div className="flex items-center gap-2">
          <span className={`font-medium ${low ? 'text-red-400' : 'text-emerald-400'}`}>{s.available}</span>
          <span className="text-slate-500">/ {s.total}</span>
          {low && <AlertTriangle size={13} className="text-red-400" />}
        </div>
      );
    },
  },
  {
    key: 'status',
    header: 'Estado',
    render: (p) => {
      if (!p.stock) return '—';
      const low = p.stock.available < p.minStock;
      return <Badge variant={low ? 'danger' : 'success'}>{low ? 'Stock bajo' : 'OK'}</Badge>;
    },
  },
];

export default function InventoryPage() {
  const router = useRouter();
  const [search, setSearch] = useState('');
  const [categoryId, setCategoryId] = useState<string | null>(null);
  const [lowStock, setLowStock] = useState(false);
  const [page, setPage] = useState(1);
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [checkinOpen, setCheckinOpen] = useState(false);
  const [createOpen, setCreateOpen] = useState(false);
  const [catManagerOpen, setCatManagerOpen] = useState(false);

  const filters = { search, categoryId: categoryId ?? undefined, lowStock, page };
  const { data, isLoading } = useProducts(filters);
  const { data: stats } = useProductStats();
  const { data: categories } = useCategories();

  const products = data?.data ?? [];
  const totalPages = data?.meta ? Math.ceil(data.meta.total / data.meta.pageSize) : 1;

  return (
    <ModuleGate moduleSlug="inventory">
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="text-2xl font-bold text-white">Inventario</h1>
          <div className="flex flex-wrap gap-2">
            <button
              onClick={() => setCheckinOpen(true)}
              className="flex items-center gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-2 text-sm font-medium text-emerald-400 hover:bg-emerald-500/20"
            >
              <PackageCheck size={15} />
              Entrada
            </button>
            <button
              onClick={() => setCheckoutOpen(true)}
              className="flex items-center gap-2 rounded-xl border border-orange-500/30 bg-orange-500/10 px-4 py-2 text-sm font-medium text-orange-400 hover:bg-orange-500/20"
            >
              <LogOut size={15} />
              Salida
            </button>
            <button
              onClick={() => setCreateOpen(true)}
              className="flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700"
            >
              <PackagePlus size={15} />
              Nuevo Producto
            </button>
          </div>
        </div>

        {/* Stats */}
        {stats && (
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
            <StatCard title="Total Items" value={stats.totalItems} />
            <StatCard title="Disponibles" value={stats.availableItems} />
            <StatCard title="En Renta" value={stats.rentedItems} />
            <StatCard title="Mantenimiento" value={stats.maintenanceItems} />
          </div>
        )}

        {/* Two-panel layout */}
        <div className="flex gap-6">
          {/* Sidebar categorías */}
          <div className="hidden w-56 flex-shrink-0 lg:block">
            <div className="rounded-xl border border-white/10 bg-white/5 p-3">
              <div className="mb-2 flex items-center justify-between px-2">
                <p className="text-xs font-semibold tracking-wider text-slate-500 uppercase">Categorías</p>
                <button
                  onClick={() => setCatManagerOpen(true)}
                  className="text-xs text-indigo-400 hover:text-indigo-300 transition-colors"
                  title="Gestionar categorías"
                >
                  Gestionar
                </button>
              </div>
              <CategoryTree
                categories={categories ?? []}
                selectedId={categoryId}
                onSelect={(id) => { setCategoryId(id); setPage(1); }}
              />
            </div>
          </div>

          {/* Tabla */}
          <div className="flex-1 space-y-4">
            <div className="flex flex-wrap gap-3">
              <SearchInput
                value={search}
                onChange={(v) => { setSearch(v); setPage(1); }}
                placeholder="Buscar producto o SKU..."
                className="max-w-xs flex-1"
              />
              <label className="flex cursor-pointer items-center gap-2 text-sm text-slate-400">
                <input
                  type="checkbox"
                  checked={lowStock}
                  onChange={(e) => { setLowStock(e.target.checked); setPage(1); }}
                  className="accent-indigo-500"
                />
                Solo bajo stock
              </label>
            </div>

            <DataTable
              columns={COLUMNS}
              data={products}
              isLoading={isLoading}
              keyField="id"
              onRowClick={(p) => router.push(`/inventory/${p.id}`)}
              emptyMessage="No se encontraron productos"
              footer={<Pagination page={page} totalPages={totalPages} onPageChange={setPage} />}
            />
          </div>
        </div>
      </div>

      <CheckoutDialog open={checkoutOpen} onClose={() => setCheckoutOpen(false)} />
      <CheckinDialog open={checkinOpen} onClose={() => setCheckinOpen(false)} />
      <CreateProductModal open={createOpen} onClose={() => setCreateOpen(false)} filters={filters} />
      <CategoryManagerModal open={catManagerOpen} onClose={() => setCatManagerOpen(false)} />
    </ModuleGate>
  );
}

function CreateProductModal({ open, onClose, filters }: { open: boolean; onClose: () => void; filters: object }) {
  const [form, setForm] = useState({ sku: '', name: '', categoryId: '', dailyRentalPrice: '', replacementValue: '', minStock: '0', description: '' });
  const [createItems, setCreateItems] = useState(false);
  const [quantity, setQuantity] = useState('1');
  const [locationId, setLocationId] = useState('');

  const { data: categories } = useCategories();
  const { data: locations } = useLocationsFlat();
  const bulkCreate = useBulkCreateStockItems(filters as any);

  function set(field: string, value: string) {
    setForm((f) => ({ ...f, [field]: value }));
  }

  // flatten categories tree
  function flattenCats(cats: any[], depth = 0): any[] {
    return cats.flatMap((c) => [
      { id: c.id, name: '  '.repeat(depth) + c.name },
      ...flattenCats(c.children ?? [], depth + 1),
    ]);
  }

  const flatCats = flattenCats(categories ?? []);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const product = await apiPost<{ id: string }>('/products', {
      sku: form.sku,
      name: form.name,
      categoryId: form.categoryId || undefined,
      dailyRentalPrice: form.dailyRentalPrice ? Number(form.dailyRentalPrice) : undefined,
      replacementValue: form.replacementValue ? Number(form.replacementValue) : undefined,
      minStock: Number(form.minStock),
      description: form.description || undefined,
    });
    if (createItems && product.id) {
      await bulkCreate.mutateAsync({ productId: product.id, quantity: Number(quantity), locationId: locationId || undefined });
    }
    onClose();
  }

  return (
    <Modal open={open} onClose={onClose} title="Nuevo Producto" size="lg">
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-2 gap-4">
          <FormField label="Nombre" required value={form.name} onChange={(e) => set('name', e.target.value)} placeholder="Micrófono Shure SM58" className="col-span-2" />
          <FormField label="SKU" required value={form.sku} onChange={(e) => set('sku', e.target.value)} placeholder="MIC-SM58" />
          <FormField as="select" label="Categoría" value={form.categoryId} onChange={(e) => set('categoryId', e.target.value)}>
            <option value="">Sin categoría</option>
            {flatCats.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </FormField>
          <FormField label="Precio renta/día" type="number" value={form.dailyRentalPrice} onChange={(e) => set('dailyRentalPrice', e.target.value)} placeholder="25000" />
          <FormField label="Valor de reposición" type="number" value={form.replacementValue} onChange={(e) => set('replacementValue', e.target.value)} placeholder="350000" />
          <FormField label="Stock mínimo" type="number" value={form.minStock} onChange={(e) => set('minStock', e.target.value)} />
        </div>
        <FormField as="textarea" label="Descripción" value={form.description} onChange={(e) => set('description', e.target.value)} />

        <div className="rounded-xl border border-white/10 bg-white/3 p-4">
          <label className="flex cursor-pointer items-center gap-2 text-sm text-slate-300">
            <input type="checkbox" checked={createItems} onChange={(e) => setCreateItems(e.target.checked)} className="accent-indigo-500" />
            Crear items de stock al guardar
          </label>
          {createItems && (
            <div className="mt-3 grid grid-cols-2 gap-4">
              <FormField label="Cantidad" type="number" value={quantity} onChange={(e) => setQuantity(e.target.value)} />
              <FormField as="select" label="Ubicación" value={locationId} onChange={(e) => setLocationId(e.target.value)}>
                <option value="">Sin ubicación</option>
                {(locations ?? []).map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
              </FormField>
            </div>
          )}
        </div>

        <div className="flex justify-end gap-3 pt-2">
          <button type="button" onClick={onClose} className="rounded-xl border border-white/10 px-4 py-2 text-sm text-slate-300 hover:bg-white/5">
            Cancelar
          </button>
          <button type="submit" className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700">
            Crear Producto
          </button>
        </div>
      </form>
    </Modal>
  );
}
