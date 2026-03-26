'use client';

import { use, useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowLeft,
  Plus,
  Trash2,
  Save,
  Package2,
  Pencil,
  X,
} from 'lucide-react';
import { ModuleGate } from '@/components/module-gate';
import { Modal } from '@/components/ui/modal';
import { FormField } from '@/components/ui/form-field';
import { SearchSelect } from '@/components/ui/search-select';
import {
  usePackage,
  useUpdatePackage,
  useDeletePackage,
  useAddPackageItem,
  useUpdatePackageItem,
  useRemovePackageItem,
} from '@/modules/packages/hooks/use-packages';
import { useProducts } from '@/modules/inventory/hooks/use-products';
import { useAuth } from '@/providers/auth-provider';
import { hasModule } from '@/lib/module-loader';
import { apiGet } from '@/lib/api-client';
import type { Package, PackageItem, PackageItemType, Service } from '@xenith/shared-types';

function formatCOP(n: number) {
  return `$${Math.round(n).toLocaleString('es-CO')}`;
}

const TYPE_LABELS: Record<PackageItemType, string> = {
  PRODUCT: 'Producto (Renta)',
  SERVICE: 'Servicio',
  CUSTOM: 'Personalizado',
};

interface ItemForm {
  type: PackageItemType;
  productId?: string;
  serviceId?: string;
  description: string;
  quantity: number;
  days?: number;
  unitPrice: number;
}

const defaultItemForm = (): ItemForm => ({
  type: 'CUSTOM',
  description: '',
  quantity: 1,
  unitPrice: 0,
});

export default function PaqueteDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const router = useRouter();
  const { user } = useAuth();

  const { data: pkg, isLoading } = usePackage(id);
  const updatePkg = useUpdatePackage(id);
  const deletePkg = useDeletePackage();
  const addItem = useAddPackageItem(id);
  const updateItem = useUpdatePackageItem(id);
  const removeItem = useRemovePackageItem(id);

  // Products (if inventory module is active)
  const hasInventory = hasModule(user?.modules ?? [], 'inventory');
  const { data: productsData } = useProducts({ isActive: 'true', pageSize: 200 });
  const products = hasInventory
    ? ((productsData?.data ?? []) as Array<{ id: string; name: string; sku: string; dailyRentalPrice: number | null }>)
    : [];

  // Own services (if servicios module is active)
  const hasServicios = hasModule(user?.modules ?? [], 'servicios');
  const [ownServices, setOwnServices] = useState<Service[]>([]);
  useEffect(() => {
    if (!hasServicios) return;
    apiGet<{ data: Service[] }>('/services?isActive=true&pageSize=200')
      .then((res) => setOwnServices(res.data))
      .catch(() => undefined);
  }, [hasServicios]);

  // Info edit state
  const [editingInfo, setEditingInfo] = useState(false);
  const [infoForm, setInfoForm] = useState({ name: '', description: '', notes: '' });
  const [savingInfo, setSavingInfo] = useState(false);

  useEffect(() => {
    if (!pkg) return;
    setInfoForm({
      name: pkg.name,
      description: pkg.description ?? '',
      notes: pkg.notes ?? '',
    });
  }, [pkg?.id]);

  async function handleSaveInfo() {
    setSavingInfo(true);
    try {
      await updatePkg.mutateAsync(infoForm);
      setEditingInfo(false);
    } finally {
      setSavingInfo(false);
    }
  }

  async function handleToggleActive() {
    if (!pkg) return;
    await updatePkg.mutateAsync({ isActive: !pkg.isActive });
  }

  async function handleDelete() {
    if (!confirm('¿Eliminar este paquete? Esta acción no se puede deshacer.')) return;
    await deletePkg.mutateAsync(id);
    router.push('/paquetes');
  }

  // Item add modal
  const [addOpen, setAddOpen] = useState(false);
  const [itemForm, setItemForm] = useState<ItemForm>(defaultItemForm());

  function handleTypeChange(type: PackageItemType) {
    setItemForm((f) => ({
      ...defaultItemForm(),
      type,
      productId: type === 'PRODUCT' ? f.productId : undefined,
      serviceId: type === 'SERVICE' ? f.serviceId : undefined,
    }));
  }

  function handleProductSelect(productId: string) {
    const product = products.find((p) => p.id === productId);
    setItemForm((f) => ({
      ...f,
      productId,
      description: product?.name ?? f.description,
      unitPrice: product?.dailyRentalPrice ? Number(product.dailyRentalPrice) : f.unitPrice,
      days: f.days ?? 1,
    }));
  }

  function handleServiceSelect(serviceId: string) {
    const service = ownServices.find((s) => s.id === serviceId);
    setItemForm((f) => ({
      ...f,
      serviceId,
      description: service?.name ?? f.description,
      unitPrice: service?.unitPrice ? Number(service.unitPrice) : f.unitPrice,
    }));
  }

  async function handleAddItem() {
    if (!itemForm.description || itemForm.unitPrice < 0) return;
    await addItem.mutateAsync({
      type: itemForm.type,
      productId: itemForm.productId,
      serviceId: itemForm.serviceId,
      description: itemForm.description,
      quantity: itemForm.quantity,
      days: itemForm.type === 'PRODUCT' ? itemForm.days : undefined,
      unitPrice: itemForm.unitPrice,
    });
    setAddOpen(false);
    setItemForm(defaultItemForm());
  }

  // Inline item editing
  const [editingItemId, setEditingItemId] = useState<string | null>(null);
  const [editItemForm, setEditItemForm] = useState<Partial<ItemForm>>({});

  function startEditItem(item: PackageItem) {
    setEditingItemId(item.id);
    setEditItemForm({
      description: item.description,
      quantity: item.quantity,
      days: item.days ?? undefined,
      unitPrice: Number(item.unitPrice),
    });
  }

  async function saveEditItem(itemId: string) {
    await updateItem.mutateAsync({ itemId, ...editItemForm });
    setEditingItemId(null);
  }

  async function handleRemoveItem(itemId: string) {
    if (!confirm('¿Eliminar este ítem del paquete?')) return;
    await removeItem.mutateAsync(itemId);
  }

  if (isLoading) {
    return (
      <div className="space-y-4">
        {[1, 2, 3].map((i) => (
          <div key={i} className="h-24 animate-pulse rounded-xl bg-white/5" />
        ))}
      </div>
    );
  }

  if (!pkg) {
    return <div className="p-8 text-center text-slate-400">Paquete no encontrado</div>;
  }

  const totalPrice = (pkg as Package).items.reduce(
    (sum, item) => sum + Number(item.unitPrice) * item.quantity * (item.days ?? 1),
    0,
  );

  return (
    <ModuleGate moduleSlug="paquetes">
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-wrap items-start gap-4">
          <Link
            href="/paquetes"
            className="mt-1 rounded-lg p-2 text-slate-400 hover:bg-white/5 hover:text-white"
          >
            <ArrowLeft size={18} />
          </Link>
          <div className="flex-1">
            <div className="flex items-center gap-3">
              <Package2 size={20} className="text-indigo-400" />
              <h1 className="text-xl font-bold text-white">{pkg.name}</h1>
              <span
                className={`rounded-full px-2 py-0.5 text-xs font-medium ${
                  pkg.isActive
                    ? 'bg-emerald-500/20 text-emerald-400'
                    : 'bg-slate-500/20 text-slate-400'
                }`}
              >
                {pkg.isActive ? 'Activo' : 'Inactivo'}
              </span>
            </div>
            {pkg.description && (
              <p className="mt-1 text-sm text-slate-400">{pkg.description}</p>
            )}
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              onClick={handleToggleActive}
              disabled={updatePkg.isPending}
              className="rounded-xl border border-white/10 px-3 py-2 text-sm text-slate-300 hover:bg-white/5"
            >
              {pkg.isActive ? 'Desactivar' : 'Activar'}
            </button>
            <button
              onClick={handleDelete}
              disabled={deletePkg.isPending}
              className="flex items-center gap-1.5 rounded-xl border border-red-500/20 px-3 py-2 text-sm text-red-400 hover:bg-red-500/10"
            >
              <Trash2 size={14} /> Eliminar
            </button>
          </div>
        </div>

        {/* Info card */}
        <div className="rounded-xl border border-white/10 bg-white/5 p-6">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-300">Información</h2>
            {!editingInfo && (
              <button
                onClick={() => setEditingInfo(true)}
                className="flex items-center gap-1.5 rounded-lg px-2 py-1 text-xs text-slate-400 hover:bg-white/5 hover:text-slate-200"
              >
                <Pencil size={12} /> Editar
              </button>
            )}
          </div>
          {editingInfo ? (
            <div className="space-y-3">
              <FormField
                label="Nombre"
                required
                value={infoForm.name}
                onChange={(e) => setInfoForm((f) => ({ ...f, name: e.target.value }))}
              />
              <FormField
                label="Descripción"
                as="textarea"
                value={infoForm.description}
                onChange={(e) => setInfoForm((f) => ({ ...f, description: e.target.value }))}
              />
              <FormField
                label="Notas internas"
                as="textarea"
                value={infoForm.notes}
                onChange={(e) => setInfoForm((f) => ({ ...f, notes: e.target.value }))}
              />
              <div className="flex justify-end gap-2">
                <button
                  onClick={() => setEditingInfo(false)}
                  className="rounded-lg px-3 py-1.5 text-sm text-slate-400 hover:bg-white/5"
                >
                  Cancelar
                </button>
                <button
                  onClick={handleSaveInfo}
                  disabled={savingInfo || !infoForm.name}
                  className="flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-1.5 text-sm text-white hover:bg-indigo-700 disabled:opacity-60"
                >
                  <Save size={13} /> Guardar
                </button>
              </div>
            </div>
          ) : (
            <dl className="grid grid-cols-1 gap-3 text-sm sm:grid-cols-2">
              <div>
                <dt className="text-slate-500">Nombre</dt>
                <dd className="mt-0.5 text-slate-200">{pkg.name}</dd>
              </div>
              {pkg.description && (
                <div>
                  <dt className="text-slate-500">Descripción</dt>
                  <dd className="mt-0.5 text-slate-200">{pkg.description}</dd>
                </div>
              )}
              {pkg.notes && (
                <div className="sm:col-span-2">
                  <dt className="text-slate-500">Notas</dt>
                  <dd className="mt-0.5 text-slate-200">{pkg.notes}</dd>
                </div>
              )}
              <div>
                <dt className="text-slate-500">Creado por</dt>
                <dd className="mt-0.5 text-slate-200">
                  {pkg.createdBy.firstName} {pkg.createdBy.lastName}
                </dd>
              </div>
            </dl>
          )}
        </div>

        {/* Items */}
        <div className="rounded-xl border border-white/10 bg-white/5 p-6">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="text-sm font-semibold text-slate-300">Ítems del paquete</h2>
              <p className="mt-0.5 text-xs text-slate-500">
                {(pkg as Package).items.length} {(pkg as Package).items.length === 1 ? 'ítem' : 'ítems'} ·{' '}
                Total estimado:{' '}
                <span className="font-semibold text-indigo-300">{formatCOP(totalPrice)}</span>
              </p>
            </div>
            <button
              onClick={() => setAddOpen(true)}
              className="flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-1.5 text-sm text-white hover:bg-indigo-700"
            >
              <Plus size={14} /> Agregar ítem
            </button>
          </div>

          {(pkg as Package).items.length === 0 ? (
            <div className="flex flex-col items-center py-10 text-center">
              <Package2 size={32} className="text-slate-600" />
              <p className="mt-2 text-sm text-slate-400">Este paquete no tiene ítems aún</p>
              <button
                onClick={() => setAddOpen(true)}
                className="mt-3 flex items-center gap-1.5 rounded-lg border border-indigo-500/30 px-3 py-1.5 text-sm text-indigo-400 hover:bg-indigo-500/10"
              >
                <Plus size={13} /> Agregar primer ítem
              </button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-white/10 text-left text-xs text-slate-500">
                    <th className="pb-2 pr-4">Descripción</th>
                    <th className="pb-2 pr-4">Tipo</th>
                    <th className="pb-2 pr-4 text-right">Cant.</th>
                    <th className="pb-2 pr-4 text-right">Días</th>
                    <th className="pb-2 pr-4 text-right">Precio unit.</th>
                    <th className="pb-2 text-right">Total</th>
                    <th className="pb-2" />
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {(pkg as Package).items.map((item) =>
                    editingItemId === item.id ? (
                      <tr key={item.id} className="bg-indigo-500/5">
                        <td className="py-2 pr-4">
                          <input
                            className="w-full rounded-lg border border-white/10 bg-white/5 px-2 py-1 text-sm text-slate-200 focus:border-indigo-500 focus:outline-none"
                            value={editItemForm.description ?? ''}
                            onChange={(e) => setEditItemForm((f) => ({ ...f, description: e.target.value }))}
                          />
                        </td>
                        <td className="py-2 pr-4 text-slate-400">{TYPE_LABELS[item.type]}</td>
                        <td className="py-2 pr-4">
                          <input
                            type="number"
                            min={1}
                            className="w-16 rounded-lg border border-white/10 bg-white/5 px-2 py-1 text-right text-sm text-slate-200 focus:border-indigo-500 focus:outline-none"
                            value={editItemForm.quantity ?? 1}
                            onChange={(e) => setEditItemForm((f) => ({ ...f, quantity: parseInt(e.target.value) || 1 }))}
                          />
                        </td>
                        <td className="py-2 pr-4">
                          {item.type === 'PRODUCT' ? (
                            <input
                              type="number"
                              min={1}
                              className="w-16 rounded-lg border border-white/10 bg-white/5 px-2 py-1 text-right text-sm text-slate-200 focus:border-indigo-500 focus:outline-none"
                              value={editItemForm.days ?? 1}
                              onChange={(e) => setEditItemForm((f) => ({ ...f, days: parseInt(e.target.value) || 1 }))}
                            />
                          ) : (
                            <span className="text-slate-500">—</span>
                          )}
                        </td>
                        <td className="py-2 pr-4">
                          <input
                            type="number"
                            min={0}
                            className="w-28 rounded-lg border border-white/10 bg-white/5 px-2 py-1 text-right text-sm text-slate-200 focus:border-indigo-500 focus:outline-none"
                            value={editItemForm.unitPrice ?? 0}
                            onChange={(e) => setEditItemForm((f) => ({ ...f, unitPrice: parseFloat(e.target.value) || 0 }))}
                          />
                        </td>
                        <td className="py-2 pr-4 text-right text-slate-300">
                          {formatCOP(
                            (editItemForm.quantity ?? 1) *
                              (editItemForm.unitPrice ?? 0) *
                              (item.type === 'PRODUCT' ? (editItemForm.days ?? 1) : 1),
                          )}
                        </td>
                        <td className="py-2">
                          <div className="flex items-center gap-1">
                            <button
                              onClick={() => saveEditItem(item.id)}
                              className="rounded p-1 text-emerald-400 hover:bg-emerald-500/10"
                              title="Guardar"
                            >
                              <Save size={14} />
                            </button>
                            <button
                              onClick={() => setEditingItemId(null)}
                              className="rounded p-1 text-slate-400 hover:bg-white/5"
                              title="Cancelar"
                            >
                              <X size={14} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ) : (
                      <tr key={item.id} className="group">
                        <td className="py-3 pr-4 text-slate-200">
                          <div>{item.description}</div>
                          {item.product && (
                            <div className="text-xs text-slate-500">SKU: {item.product.sku}</div>
                          )}
                          {item.service && (
                            <div className="text-xs text-slate-500">{item.service.category}</div>
                          )}
                        </td>
                        <td className="py-3 pr-4 text-slate-400">{TYPE_LABELS[item.type]}</td>
                        <td className="py-3 pr-4 text-right text-slate-300">{item.quantity}</td>
                        <td className="py-3 pr-4 text-right text-slate-300">
                          {item.days ?? '—'}
                        </td>
                        <td className="py-3 pr-4 text-right text-slate-300">
                          {formatCOP(Number(item.unitPrice))}
                        </td>
                        <td className="py-3 pr-4 text-right font-medium text-indigo-300">
                          {formatCOP(Number(item.unitPrice) * item.quantity * (item.days ?? 1))}
                        </td>
                        <td className="py-3">
                          <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100">
                            <button
                              onClick={() => startEditItem(item)}
                              className="rounded p-1 text-slate-400 hover:bg-white/5 hover:text-slate-200"
                              title="Editar"
                            >
                              <Pencil size={13} />
                            </button>
                            <button
                              onClick={() => handleRemoveItem(item.id)}
                              className="rounded p-1 text-red-400 hover:bg-red-500/10"
                              title="Eliminar"
                            >
                              <Trash2 size={13} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ),
                  )}
                </tbody>
                <tfoot>
                  <tr className="border-t border-white/10">
                    <td colSpan={5} className="pt-3 text-right text-sm text-slate-400">
                      Total estimado
                    </td>
                    <td className="pt-3 text-right text-base font-bold text-indigo-300">
                      {formatCOP(totalPrice)}
                    </td>
                    <td />
                  </tr>
                </tfoot>
              </table>
            </div>
          )}
        </div>

        {/* Add item modal */}
        <Modal open={addOpen} onClose={() => { setAddOpen(false); setItemForm(defaultItemForm()); }} title="Agregar ítem al paquete">
          <div className="space-y-4">
            {/* Type selector */}
            <div>
              <label className="mb-1.5 block text-sm text-slate-400">Tipo de ítem</label>
              <div className="flex gap-2">
                {(['CUSTOM', ...(hasInventory ? ['PRODUCT'] : []), ...(hasServicios ? ['SERVICE'] : [])] as PackageItemType[]).map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => handleTypeChange(t)}
                    className={`rounded-lg px-3 py-1.5 text-sm font-medium transition-colors ${
                      itemForm.type === t
                        ? 'bg-indigo-600 text-white'
                        : 'border border-white/10 text-slate-400 hover:bg-white/5'
                    }`}
                  >
                    {TYPE_LABELS[t]}
                  </button>
                ))}
              </div>
            </div>

            {/* Product selector */}
            {itemForm.type === 'PRODUCT' && hasInventory && (
              <div>
                <label className="mb-1.5 block text-sm text-slate-400">Producto de inventario</label>
                <SearchSelect
                  value={itemForm.productId ?? ''}
                  onChange={handleProductSelect}
                  options={products.map((p) => ({
                    id: p.id,
                    label: p.name,
                    sublabel: `SKU: ${p.sku}${p.dailyRentalPrice ? ` · $${Number(p.dailyRentalPrice).toLocaleString('es-CO')}/día` : ''}`,
                  }))}
                  placeholder="Buscar producto..."
                />
              </div>
            )}

            {/* Service selector */}
            {itemForm.type === 'SERVICE' && hasServicios && (
              <div>
                <label className="mb-1.5 block text-sm text-slate-400">Servicio</label>
                <SearchSelect
                  value={itemForm.serviceId ?? ''}
                  onChange={handleServiceSelect}
                  options={ownServices.map((s) => ({
                    id: s.id,
                    label: s.name,
                    sublabel: s.category,
                  }))}
                  placeholder="Buscar servicio..."
                />
              </div>
            )}

            <FormField
              label="Descripción"
              required
              value={itemForm.description}
              onChange={(e) => setItemForm((f) => ({ ...f, description: e.target.value }))}
              placeholder="Descripción del ítem..."
            />

            <div className="grid grid-cols-2 gap-3">
              <FormField
                label="Cantidad"
                type="number"
                min={1}
                value={String(itemForm.quantity)}
                onChange={(e) => setItemForm((f) => ({ ...f, quantity: parseInt(e.target.value) || 1 }))}
              />
              {itemForm.type === 'PRODUCT' && (
                <FormField
                  label="Días"
                  type="number"
                  min={1}
                  value={String(itemForm.days ?? 1)}
                  onChange={(e) => setItemForm((f) => ({ ...f, days: parseInt(e.target.value) || 1 }))}
                />
              )}
            </div>

            <FormField
              label="Precio unitario"
              type="number"
              min={0}
              value={String(itemForm.unitPrice)}
              onChange={(e) => setItemForm((f) => ({ ...f, unitPrice: parseFloat(e.target.value) || 0 }))}
            />

            {/* Preview total */}
            <div className="rounded-lg bg-indigo-500/10 px-4 py-2 text-sm">
              <span className="text-slate-400">Subtotal ítem: </span>
              <span className="font-semibold text-indigo-300">
                {formatCOP(
                  itemForm.quantity * itemForm.unitPrice * (itemForm.type === 'PRODUCT' ? (itemForm.days ?? 1) : 1),
                )}
              </span>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                onClick={() => { setAddOpen(false); setItemForm(defaultItemForm()); }}
                className="rounded-xl border border-white/10 px-4 py-2 text-sm text-slate-300 hover:bg-white/5"
              >
                Cancelar
              </button>
              <button
                onClick={handleAddItem}
                disabled={addItem.isPending || !itemForm.description}
                className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-60"
              >
                {addItem.isPending ? 'Agregando...' : 'Agregar ítem'}
              </button>
            </div>
          </div>
        </Modal>
      </div>
    </ModuleGate>
  );
}
