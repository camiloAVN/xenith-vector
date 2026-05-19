'use client';

import { use, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, Plus, Camera, ImageIcon, X, Pencil, Wrench } from 'lucide-react';
import { useQueryClient } from '@tanstack/react-query';
import { apiPatch } from '@/lib/api-client';
import { useProduct } from '@/modules/inventory/hooks/use-products';
import { useUpdateProduct } from '@/modules/inventory/hooks/use-products';
import { useStockItems, useBulkCreateStockItems, useUpdateStockItem } from '@/modules/inventory/hooks/use-stock-items';
import { useMovements } from '@/modules/inventory/hooks/use-movements';
import { useLocationsFlat } from '@/modules/inventory/hooks/use-locations';
import { useCategories } from '@/modules/inventory/hooks/use-categories';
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

function buildItemColumns(
  onEdit: (item: StockItem) => void,
): Column<StockItem>[] {
  return [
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
    {
      key: 'actions',
      header: '',
      render: (i) => (
        <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
          <button
            onClick={() => onEdit(i)}
            className="rounded-lg p-1.5 text-slate-500 hover:bg-white/5 hover:text-slate-200"
            title="Editar ítem"
          >
            <Pencil size={14} />
          </button>
          <Link
            href={`/inventory/repair?itemId=${i.id}`}
            className="rounded-lg p-1.5 text-slate-500 hover:bg-amber-500/10 hover:text-amber-400"
            title="Enviar a reparación"
          >
            <Wrench size={14} />
          </Link>
        </div>
      ),
    },
  ];
}

const MOVEMENT_COLUMNS: Column<StockMovement>[] = [
  { key: 'createdAt', header: 'Fecha', render: (m) => format(new Date(m.createdAt), 'd MMM yyyy HH:mm', { locale: es }) },
  { key: 'type', header: 'Tipo', render: (m) => <Badge variant={MOVEMENT_VARIANTS[m.type] ?? 'default'}>{MOVEMENT_TYPE_LABELS[m.type] ?? m.type}</Badge> },
  { key: 'fromLocation', header: 'Desde', render: (m) => (m as any).fromLocation?.name ?? '—' },
  { key: 'toLocation', header: 'Hasta', render: (m) => (m as any).toLocation?.name ?? '—' },
  { key: 'user', header: 'Usuario', render: (m) => (m as any).user ? `${(m as any).user.firstName} ${(m as any).user.lastName}` : '—' },
  { key: 'eventReference', header: 'Referencia', render: (m) => m.eventReference ?? '—' },
];

function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => resolve(e.target?.result as string);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

function EditItemModal({ item, onClose, locationOptions }: {
  item: StockItem;
  onClose: () => void;
  locationOptions: { id: string; name: string }[];
}) {
  const updateItem = useUpdateStockItem();
  const [serial, setSerial] = useState(item.serialNumber ?? '');
  const [barcode, setBarcode] = useState(item.barcode ?? '');
  const [condition, setCondition] = useState(item.condition ?? 'GOOD');
  const [status, setStatus] = useState(item.status ?? 'AVAILABLE');
  const [locationId, setLocationId] = useState((item as any).locationId ?? '');
  const [notes, setNotes] = useState((item as any).notes ?? '');

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    await updateItem.mutateAsync({
      id: item.id,
      serialNumber: serial || undefined,
      barcode: barcode || undefined,
      condition: condition as any,
      status: status as any,
      locationId: locationId || undefined,
      notes: notes || undefined,
    });
    onClose();
  }

  return (
    <Modal open onClose={onClose} title="Editar Ítem de Stock">
      <form onSubmit={handleSubmit} className="space-y-4">
        <FormField label="Número de Serie" value={serial} onChange={(e) => setSerial(e.target.value)} />
        <FormField label="Código de Barras" value={barcode} onChange={(e) => setBarcode(e.target.value)} />
        <FormField as="select" label="Condición" value={condition} onChange={(e) => setCondition(e.target.value)}>
          <option value="NEW">Nuevo</option>
          <option value="GOOD">Bueno</option>
          <option value="FAIR">Regular</option>
          <option value="DAMAGED">Dañado</option>
        </FormField>
        <FormField as="select" label="Estado" value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="AVAILABLE">Disponible</option>
          <option value="RENTED">En Renta</option>
          <option value="MAINTENANCE">Mantenimiento</option>
          <option value="LOST">Perdido</option>
          <option value="RETIRED">Retirado</option>
        </FormField>
        <FormField as="select" label="Ubicación" value={locationId} onChange={(e) => setLocationId(e.target.value)}>
          <option value="">Sin ubicación</option>
          {locationOptions.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
        </FormField>
        <FormField as="textarea" label="Notas" value={notes} onChange={(e) => setNotes(e.target.value)} />
        <div className="flex justify-end gap-3 pt-2">
          <button type="button" onClick={onClose} className="rounded-xl border border-white/10 px-4 py-2 text-sm text-slate-300 hover:bg-white/5">
            Cancelar
          </button>
          <button type="submit" disabled={updateItem.isPending} className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-60">
            {updateItem.isPending ? 'Guardando...' : 'Guardar cambios'}
          </button>
        </div>
      </form>
    </Modal>
  );
}

function EditProductModal({ productId, product, onClose }: {
  productId: string;
  product: any;
  onClose: () => void;
}) {
  const updateProduct = useUpdateProduct();
  const { data: categories } = useCategories();
  const [name, setName] = useState(product.name ?? '');
  const [sku, setSku] = useState(product.sku ?? '');
  const [categoryId, setCategoryId] = useState(product.categoryId ?? '');
  const [description, setDescription] = useState(product.description ?? '');
  const [rentalPrice, setRentalPrice] = useState(String(product.dailyRentalPrice ?? ''));
  const [replacementCost, setReplacementCost] = useState(String(product.replacementValue ?? ''));
  const [isActive, setIsActive] = useState(product.isActive ?? true);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    await updateProduct.mutateAsync({
      id: productId,
      name: name || undefined,
      sku: sku || undefined,
      categoryId: categoryId || undefined,
      description: description || undefined,
      dailyRentalPrice: rentalPrice ? Number(rentalPrice) : undefined,
      replacementValue: replacementCost ? Number(replacementCost) : undefined,
      isActive,
    });
    onClose();
  }

  return (
    <Modal open onClose={onClose} title="Editar Producto">
      <form onSubmit={handleSubmit} className="space-y-4">
        <FormField label="Nombre" required value={name} onChange={(e) => setName(e.target.value)} />
        <FormField label="SKU" required value={sku} onChange={(e) => setSku(e.target.value)} />
        <FormField as="select" label="Categoría" value={categoryId} onChange={(e) => setCategoryId(e.target.value)}>
          <option value="">Sin categoría</option>
          {(categories ?? []).map((c: any) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </FormField>
        <FormField as="textarea" label="Descripción" value={description} onChange={(e) => setDescription(e.target.value)} />
        <div className="grid grid-cols-2 gap-4">
          <FormField label="Precio de Renta" type="number" value={rentalPrice} onChange={(e) => setRentalPrice(e.target.value)} />
          <FormField label="Costo de Reposición" type="number" value={replacementCost} onChange={(e) => setReplacementCost(e.target.value)} />
        </div>
        <label className="flex items-center gap-3 cursor-pointer">
          <input
            type="checkbox"
            checked={isActive}
            onChange={(e) => setIsActive(e.target.checked)}
            className="h-4 w-4 rounded border-white/20 bg-white/5 accent-indigo-500"
          />
          <span className="text-sm text-slate-300">Producto activo</span>
        </label>
        <div className="flex justify-end gap-3 pt-2">
          <button type="button" onClick={onClose} className="rounded-xl border border-white/10 px-4 py-2 text-sm text-slate-300 hover:bg-white/5">
            Cancelar
          </button>
          <button type="submit" disabled={updateProduct.isPending} className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-60">
            {updateProduct.isPending ? 'Guardando...' : 'Guardar cambios'}
          </button>
        </div>
      </form>
    </Modal>
  );
}

export default function ProductDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const [tab, setTab] = useState<'items' | 'movements'>('items');
  const [statusFilter, setStatusFilter] = useState('');
  const [addOpen, setAddOpen] = useState(false);
  const [qty, setQty] = useState('1');
  const [locationId, setLocationId] = useState('');
  const [newImage, setNewImage] = useState<string | null>(null);
  const [savingImage, setSavingImage] = useState(false);
  const [lightboxUrl, setLightboxUrl] = useState<string | null>(null);
  const [editProductOpen, setEditProductOpen] = useState(false);
  const [editItem, setEditItem] = useState<StockItem | null>(null);

  const queryClient = useQueryClient();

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

  async function handleImageChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const base64 = await fileToBase64(file);
    setNewImage(base64);
  }

  async function handleSaveImage() {
    if (!newImage) return;
    setSavingImage(true);
    try {
      await apiPatch(`/products/${id}`, { imageUrl: newImage });
      await queryClient.invalidateQueries({ queryKey: ['products'] });
      setNewImage(null);
    } finally {
      setSavingImage(false);
    }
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
          <button
            onClick={() => setEditProductOpen(true)}
            className="flex items-center gap-2 rounded-xl border border-white/10 px-3 py-2 text-sm text-slate-300 hover:bg-white/5 hover:text-white"
          >
            <Pencil size={14} />
            Editar Producto
          </button>
        </div>

        {/* Image section */}
        <div className="flex items-center gap-4 rounded-xl border border-white/10 bg-white/5 p-4">
          {(newImage ?? product.imageUrl) ? (
            <button
              onClick={() => setLightboxUrl(newImage ?? product.imageUrl!)}
              className="h-20 w-20 flex-shrink-0 overflow-hidden rounded-xl border border-white/10 transition-colors hover:border-indigo-500/50"
              title="Ver imagen completa"
            >
              <img src={newImage ?? product.imageUrl!} alt={product.name} className="h-full w-full object-cover" />
            </button>
          ) : (
            <div className="flex h-20 w-20 flex-shrink-0 items-center justify-center rounded-xl border border-dashed border-white/20 bg-white/5">
              <ImageIcon size={28} className="text-slate-600" />
            </div>
          )}
          <div className="space-y-2">
            <p className="text-sm font-medium text-slate-300">Imagen del producto</p>
            <label className="flex w-fit cursor-pointer items-center gap-2 rounded-xl border border-white/10 px-3 py-1.5 text-sm text-slate-400 transition-colors hover:bg-white/5 hover:text-slate-200">
              <Camera size={14} />
              {(newImage ?? product.imageUrl) ? 'Cambiar imagen' : 'Agregar imagen'}
              <input type="file" accept="image/*" className="hidden" onChange={handleImageChange} />
            </label>
            {newImage && (
              <div className="flex items-center gap-2">
                <button
                  onClick={handleSaveImage}
                  disabled={savingImage}
                  className="rounded-xl bg-indigo-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-60"
                >
                  {savingImage ? 'Guardando...' : 'Guardar imagen'}
                </button>
                <button
                  onClick={() => setNewImage(null)}
                  className="rounded-xl border border-white/10 px-3 py-1.5 text-sm text-slate-400 hover:bg-white/5"
                >
                  <X size={14} />
                </button>
              </div>
            )}
          </div>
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
            <DataTable columns={buildItemColumns((item) => setEditItem(item))} data={items} keyField="id" emptyMessage="Sin items de stock" />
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

        {editItem && (
          <EditItemModal
            item={editItem}
            onClose={() => setEditItem(null)}
            locationOptions={locs ?? []}
          />
        )}

        {editProductOpen && (
          <EditProductModal
            productId={id}
            product={product}
            onClose={() => setEditProductOpen(false)}
          />
        )}
      </div>

      {/* Lightbox */}
      {lightboxUrl && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-sm"
          onClick={() => setLightboxUrl(null)}
        >
          <button
            onClick={() => setLightboxUrl(null)}
            className="absolute right-4 top-4 rounded-xl border border-white/10 bg-black/40 p-2 text-slate-300 hover:bg-white/10"
          >
            <X size={20} />
          </button>
          <img
            src={lightboxUrl}
            alt="Vista completa"
            className="max-h-[90vh] max-w-[90vw] rounded-xl object-contain shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          />
        </div>
      )}
    </ModuleGate>
  );
}
