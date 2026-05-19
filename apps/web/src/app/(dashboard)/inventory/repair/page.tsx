'use client';

import { useState, useEffect } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import {
  Wrench, Plus, Clock, CheckCircle2, XCircle, AlertTriangle,
  ChevronDown, Package, MapPin, User, DollarSign,
} from 'lucide-react';
import { ModuleGate } from '@/components/module-gate';
import { Modal } from '@/components/ui/modal';
import { FormField } from '@/components/ui/form-field';
import { SearchSelect } from '@/components/ui/search-select';
import { Badge } from '@/components/ui/badge';
import { useStockItems } from '@/modules/inventory/hooks/use-stock-items';
import {
  useRepairs, useRepairStats, useCreateRepair, useUpdateRepair,
  useCompleteRepair, useCancelRepair, type Repair, type RepairStatus,
} from '@/modules/inventory/hooks/use-repairs';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';

const STATUS_CONFIG: Record<RepairStatus, { label: string; variant: 'warning' | 'info' | 'success' | 'slate'; icon: React.ReactNode }> = {
  OPEN: { label: 'Abierta', variant: 'warning', icon: <AlertTriangle size={12} /> },
  IN_PROGRESS: { label: 'En progreso', variant: 'info', icon: <Clock size={12} /> },
  COMPLETED: { label: 'Completada', variant: 'success', icon: <CheckCircle2 size={12} /> },
  CANCELLED: { label: 'Cancelada', variant: 'slate', icon: <XCircle size={12} /> },
};

function formatCOP(v: number | null | undefined) {
  if (!v) return '—';
  return `$${Math.round(v).toLocaleString('es-CO')}`;
}

function formatDate(d: string | null | undefined) {
  if (!d) return '—';
  return format(new Date(d), 'd MMM yyyy', { locale: es });
}

function repairDays(start: string, end?: string | null) {
  const from = new Date(start);
  const to = end ? new Date(end) : new Date();
  const days = Math.round((to.getTime() - from.getTime()) / 86400000);
  return days === 0 ? 'Hoy' : `${days} día${days !== 1 ? 's' : ''}`;
}

// ─── Create Repair Modal ──────────────────────────────────────────────────────

function CreateRepairModal({ open, onClose, initialItemId }: { open: boolean; onClose: () => void; initialItemId?: string }) {
  const [stockItemId, setStockItemId] = useState(initialItemId ?? '');
  const [failureDescription, setFailureDescription] = useState('');
  const [estimatedCost, setEstimatedCost] = useState('');
  const [technicianName, setTechnicianName] = useState('');

  useEffect(() => {
    if (open) setStockItemId(initialItemId ?? '');
  }, [open, initialItemId]);

  const { data: itemsData } = useStockItems({ pageSize: 100 });
  const items = itemsData?.data ?? [];
  const create = useCreateRepair();

  const itemOptions = items
    .filter((i) => i.status !== 'RETIRED')
    .map((i) => ({
      id: i.id,
      label: (i as any).product?.name ?? 'Producto',
      sublabel: [i.serialNumber ? `S/N: ${i.serialNumber}` : null, i.status].filter(Boolean).join(' · '),
    }));

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!stockItemId || !failureDescription) return;
    await create.mutateAsync({
      stockItemId,
      failureDescription,
      estimatedCost: estimatedCost ? Number(estimatedCost) : undefined,
      technicianName: technicianName || undefined,
    } as any);
    setStockItemId('');
    setFailureDescription('');
    setEstimatedCost('');
    setTechnicianName('');
    onClose();
  }

  return (
    <Modal open={open} onClose={onClose} title="Nueva Reparación">
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="mb-1.5 block text-sm text-slate-400">
            Ítem de stock <span className="text-red-400">*</span>
          </label>
          <SearchSelect
            value={stockItemId}
            onChange={setStockItemId}
            options={itemOptions}
            placeholder="Buscar por nombre o serial..."
          />
        </div>
        <FormField
          as="textarea"
          label="Descripción de la falla"
          required
          value={failureDescription}
          onChange={(e) => setFailureDescription(e.target.value)}
          placeholder="Describa el problema o falla detectada..."
        />
        <div className="grid grid-cols-2 gap-4">
          <FormField
            label="Costo estimado"
            type="number"
            value={estimatedCost}
            onChange={(e) => setEstimatedCost(e.target.value)}
            placeholder="0"
          />
          <FormField
            label="Técnico responsable"
            value={technicianName}
            onChange={(e) => setTechnicianName(e.target.value)}
            placeholder="Nombre del técnico"
          />
        </div>
        <p className="text-xs text-slate-500">
          El ítem será cambiado automáticamente a estado <strong className="text-amber-400">Mantenimiento</strong>.
        </p>
        <div className="flex justify-end gap-3 pt-2">
          <button type="button" onClick={onClose} className="rounded-xl border border-white/10 px-4 py-2 text-sm text-slate-300 hover:bg-white/5">
            Cancelar
          </button>
          <button
            type="submit"
            disabled={create.isPending || !stockItemId || !failureDescription}
            className="rounded-xl bg-amber-600 px-4 py-2 text-sm font-medium text-white hover:bg-amber-700 disabled:opacity-60"
          >
            {create.isPending ? 'Registrando...' : 'Registrar Reparación'}
          </button>
        </div>
      </form>
    </Modal>
  );
}

// ─── Complete Repair Modal ────────────────────────────────────────────────────

function CompleteRepairModal({ repair, onClose }: { repair: Repair; onClose: () => void }) {
  const [actualCost, setActualCost] = useState(repair.actualCost ? String(repair.actualCost) : '');
  const [resolution, setResolution] = useState(repair.resolution ?? '');
  const [returnStatus, setReturnStatus] = useState('AVAILABLE');

  const complete = useCompleteRepair(repair.id);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    await complete.mutateAsync({
      actualCost: actualCost ? Number(actualCost) : undefined,
      resolution: resolution || undefined,
      returnStatus,
    });
    onClose();
  }

  return (
    <Modal open onClose={onClose} title="Completar Reparación">
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="rounded-xl border border-white/10 bg-white/5 p-3 text-sm">
          <p className="font-medium text-white">{repair.stockItem.product.name}</p>
          {repair.stockItem.serialNumber && (
            <p className="text-xs text-slate-400">S/N: {repair.stockItem.serialNumber}</p>
          )}
          <p className="mt-1 text-xs text-slate-400">{repair.failureDescription}</p>
        </div>
        <div className="grid grid-cols-2 gap-4">
          <FormField
            label="Costo real de reparación"
            type="number"
            value={actualCost}
            onChange={(e) => setActualCost(e.target.value)}
            placeholder="0"
          />
          <div>
            <label className="mb-1.5 block text-sm text-slate-400">Estado al reintegrar</label>
            <select
              value={returnStatus}
              onChange={(e) => setReturnStatus(e.target.value)}
              className="w-full rounded-xl border border-white/10 bg-slate-800 px-3 py-2 text-sm text-slate-200 focus:border-indigo-500 focus:outline-none"
            >
              <option value="AVAILABLE">Disponible</option>
              <option value="RETIRED">Retirado</option>
            </select>
          </div>
        </div>
        <FormField
          as="textarea"
          label="Descripción de la solución"
          value={resolution}
          onChange={(e) => setResolution(e.target.value)}
          placeholder="¿Qué se hizo para solucionar el problema?"
        />
        <div className="flex justify-end gap-3 pt-2">
          <button type="button" onClick={onClose} className="rounded-xl border border-white/10 px-4 py-2 text-sm text-slate-300 hover:bg-white/5">
            Cancelar
          </button>
          <button
            type="submit"
            disabled={complete.isPending}
            className="rounded-xl bg-emerald-600 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-700 disabled:opacity-60"
          >
            {complete.isPending ? 'Completando...' : 'Marcar como Completada'}
          </button>
        </div>
      </form>
    </Modal>
  );
}

// ─── Edit Repair Modal ────────────────────────────────────────────────────────

function EditRepairModal({ repair, onClose }: { repair: Repair; onClose: () => void }) {
  const [failureDescription, setFailureDescription] = useState(repair.failureDescription);
  const [estimatedCost, setEstimatedCost] = useState(repair.estimatedCost ? String(repair.estimatedCost) : '');
  const [actualCost, setActualCost] = useState(repair.actualCost ? String(repair.actualCost) : '');
  const [technicianName, setTechnicianName] = useState(repair.technicianName ?? '');
  const [status, setStatus] = useState(repair.status);

  const update = useUpdateRepair(repair.id);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    await update.mutateAsync({
      failureDescription,
      estimatedCost: estimatedCost ? Number(estimatedCost) : undefined,
      actualCost: actualCost ? Number(actualCost) : undefined,
      technicianName: technicianName || undefined,
      status: status as any,
    } as any);
    onClose();
  }

  return (
    <Modal open onClose={onClose} title="Editar Reparación">
      <form onSubmit={handleSubmit} className="space-y-4">
        <FormField
          as="textarea"
          label="Descripción de la falla"
          required
          value={failureDescription}
          onChange={(e) => setFailureDescription(e.target.value)}
        />
        <div className="grid grid-cols-2 gap-4">
          <FormField
            label="Costo estimado"
            type="number"
            value={estimatedCost}
            onChange={(e) => setEstimatedCost(e.target.value)}
            placeholder="0"
          />
          <FormField
            label="Costo real"
            type="number"
            value={actualCost}
            onChange={(e) => setActualCost(e.target.value)}
            placeholder="0"
          />
        </div>
        <div className="grid grid-cols-2 gap-4">
          <FormField
            label="Técnico responsable"
            value={technicianName}
            onChange={(e) => setTechnicianName(e.target.value)}
            placeholder="Nombre del técnico"
          />
          <div>
            <label className="mb-1.5 block text-sm text-slate-400">Estado</label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as RepairStatus)}
              className="w-full rounded-xl border border-white/10 bg-slate-800 px-3 py-2 text-sm text-slate-200 focus:border-indigo-500 focus:outline-none"
            >
              <option value="OPEN">Abierta</option>
              <option value="IN_PROGRESS">En progreso</option>
            </select>
          </div>
        </div>
        <div className="flex justify-end gap-3 pt-2">
          <button type="button" onClick={onClose} className="rounded-xl border border-white/10 px-4 py-2 text-sm text-slate-300 hover:bg-white/5">
            Cancelar
          </button>
          <button
            type="submit"
            disabled={update.isPending}
            className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-60"
          >
            {update.isPending ? 'Guardando...' : 'Guardar Cambios'}
          </button>
        </div>
      </form>
    </Modal>
  );
}

// ─── Repair Row ───────────────────────────────────────────────────────────────

function RepairRow({ repair }: { repair: Repair }) {
  const [expanded, setExpanded] = useState(false);
  const [showComplete, setShowComplete] = useState(false);
  const [showEdit, setShowEdit] = useState(false);
  const cancelRepair = useCancelRepair(repair.id);
  const cfg = STATUS_CONFIG[repair.status];
  const isActive = repair.status === 'OPEN' || repair.status === 'IN_PROGRESS';

  return (
    <>
      <div
        className="rounded-xl border border-white/10 bg-white/5 transition-colors hover:border-white/20"
        onClick={() => setExpanded((v) => !v)}
      >
        <div className="flex cursor-pointer items-center gap-4 p-4">
          <div className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-lg bg-amber-500/20">
            <Wrench size={18} className="text-amber-400" />
          </div>

          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <p className="font-semibold text-white">{repair.stockItem.product.name}</p>
              <Badge variant={cfg.variant}>
                <span className="flex items-center gap-1">{cfg.icon} {cfg.label}</span>
              </Badge>
            </div>
            <div className="mt-0.5 flex flex-wrap items-center gap-3 text-xs text-slate-400">
              {repair.stockItem.serialNumber && (
                <span className="flex items-center gap-1"><Package size={11} /> S/N: {repair.stockItem.serialNumber}</span>
              )}
              {repair.stockItem.location && (
                <span className="flex items-center gap-1"><MapPin size={11} /> {repair.stockItem.location.name}</span>
              )}
              {repair.technicianName && (
                <span className="flex items-center gap-1"><User size={11} /> {repair.technicianName}</span>
              )}
            </div>
            <p className="mt-1 truncate text-xs text-slate-500">{repair.failureDescription}</p>
          </div>

          <div className="hidden flex-shrink-0 flex-col items-end gap-1 text-right sm:flex">
            <span className="text-xs text-slate-400">{formatDate(repair.startDate)}</span>
            <span className="text-xs text-amber-400">{repairDays(repair.startDate, repair.endDate)}</span>
            {(repair.estimatedCost || repair.actualCost) && (
              <span className="flex items-center gap-1 text-xs text-emerald-400">
                <DollarSign size={10} />
                {formatCOP(repair.actualCost ?? repair.estimatedCost)}
              </span>
            )}
          </div>

          <ChevronDown size={16} className={`flex-shrink-0 text-slate-600 transition-transform ${expanded ? 'rotate-180' : ''}`} />
        </div>

        {expanded && (
          <div className="border-t border-white/10 px-4 pb-4 pt-3" onClick={(e) => e.stopPropagation()}>
            <div className="grid grid-cols-2 gap-4 text-sm sm:grid-cols-4">
              <div>
                <p className="text-xs text-slate-500">Inicio</p>
                <p className="font-medium text-slate-200">{formatDate(repair.startDate)}</p>
              </div>
              {repair.endDate && (
                <div>
                  <p className="text-xs text-slate-500">Fin</p>
                  <p className="font-medium text-slate-200">{formatDate(repair.endDate)}</p>
                </div>
              )}
              <div>
                <p className="text-xs text-slate-500">Tiempo</p>
                <p className="font-medium text-slate-200">{repairDays(repair.startDate, repair.endDate)}</p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Costo estimado</p>
                <p className="font-medium text-slate-200">{formatCOP(repair.estimatedCost)}</p>
              </div>
              {repair.actualCost && (
                <div>
                  <p className="text-xs text-slate-500">Costo real</p>
                  <p className="font-medium text-emerald-400">{formatCOP(repair.actualCost)}</p>
                </div>
              )}
              <div>
                <p className="text-xs text-slate-500">Reportado por</p>
                <p className="font-medium text-slate-200">
                  {repair.reporter.firstName} {repair.reporter.lastName}
                </p>
              </div>
            </div>

            {repair.resolution && (
              <div className="mt-3 rounded-lg bg-emerald-500/10 border border-emerald-500/20 p-3">
                <p className="text-xs font-semibold text-emerald-400 mb-1">Solución</p>
                <p className="text-sm text-slate-300">{repair.resolution}</p>
              </div>
            )}

            <div className="mt-4 flex items-center gap-2">
              <Link
                href={`/inventory/${repair.stockItem.product.id}`}
                className="flex items-center gap-1.5 rounded-xl border border-white/10 px-3 py-1.5 text-xs text-slate-400 hover:bg-white/5 hover:text-slate-200"
              >
                <Package size={13} /> Ver producto
              </Link>
              {isActive && (
                <>
                  <button
                    onClick={() => setShowEdit(true)}
                    className="rounded-xl border border-white/10 px-3 py-1.5 text-xs text-slate-400 hover:bg-white/5 hover:text-slate-200"
                  >
                    Editar
                  </button>
                  <button
                    onClick={() => setShowComplete(true)}
                    className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3 py-1.5 text-xs text-emerald-400 hover:bg-emerald-500/20"
                  >
                    Completar reparación
                  </button>
                  <button
                    onClick={() => {
                      if (confirm('¿Cancelar esta reparación y devolver el ítem?')) {
                        cancelRepair.mutate();
                      }
                    }}
                    disabled={cancelRepair.isPending}
                    className="rounded-xl border border-red-500/20 px-3 py-1.5 text-xs text-red-400 hover:bg-red-500/10 disabled:opacity-60"
                  >
                    Cancelar
                  </button>
                </>
              )}
            </div>
          </div>
        )}
      </div>

      {showComplete && <CompleteRepairModal repair={repair} onClose={() => setShowComplete(false)} />}
      {showEdit && <EditRepairModal repair={repair} onClose={() => setShowEdit(false)} />}
    </>
  );
}

// ─── Main Page ────────────────────────────────────────────────────────────────

export default function RepairPage() {
  const searchParams = useSearchParams();
  const itemId = searchParams.get('itemId') ?? undefined;

  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(1);
  const [createOpen, setCreateOpen] = useState(!!itemId);

  useEffect(() => {
    if (itemId) setCreateOpen(true);
  }, [itemId]);

  const { data, isLoading } = useRepairs({ status: statusFilter || undefined, page });
  const { data: stats } = useRepairStats();

  const repairs = data?.data ?? [];
  const meta = data?.meta;

  const filterTabs = [
    { value: '', label: 'Todas' },
    { value: 'OPEN', label: 'Abiertas' },
    { value: 'IN_PROGRESS', label: 'En progreso' },
    { value: 'COMPLETED', label: 'Completadas' },
    { value: 'CANCELLED', label: 'Canceladas' },
  ];

  return (
    <ModuleGate moduleSlug="inventory">
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold text-white">Reparaciones</h1>
            <p className="mt-0.5 text-sm text-slate-400">Historial de fallas y control de mantenimiento</p>
          </div>
          <button
            onClick={() => setCreateOpen(true)}
            className="flex items-center gap-2 rounded-xl bg-amber-600 px-4 py-2 text-sm font-medium text-white hover:bg-amber-700"
          >
            <Plus size={15} />
            Nueva Reparación
          </button>
        </div>

        {/* Stats */}
        {stats && (
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
            <div className="rounded-xl border border-amber-500/20 bg-amber-500/5 p-4 text-center">
              <p className="text-xs text-slate-400">Abiertas</p>
              <p className="text-2xl font-bold text-amber-400">{stats.open}</p>
            </div>
            <div className="rounded-xl border border-blue-500/20 bg-blue-500/5 p-4 text-center">
              <p className="text-xs text-slate-400">En progreso</p>
              <p className="text-2xl font-bold text-blue-400">{stats.inProgress}</p>
            </div>
            <div className="rounded-xl border border-emerald-500/20 bg-emerald-500/5 p-4 text-center">
              <p className="text-xs text-slate-400">Completadas</p>
              <p className="text-2xl font-bold text-emerald-400">{stats.completed}</p>
            </div>
            <div className="rounded-xl border border-white/10 bg-white/5 p-4 text-center">
              <p className="text-xs text-slate-400">Total</p>
              <p className="text-2xl font-bold text-white">{stats.total}</p>
            </div>
          </div>
        )}

        {/* Filter tabs */}
        <div className="flex gap-1 rounded-xl border border-white/10 bg-white/5 p-1 w-fit flex-wrap">
          {filterTabs.map((t) => (
            <button
              key={t.value}
              onClick={() => { setStatusFilter(t.value); setPage(1); }}
              className={`rounded-lg px-3 py-1.5 text-sm font-medium transition-colors ${
                statusFilter === t.value ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* List */}
        {isLoading ? (
          <div className="space-y-3">
            {[1, 2, 3].map((i) => <div key={i} className="h-20 animate-pulse rounded-xl bg-white/5" />)}
          </div>
        ) : repairs.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-xl border border-white/10 bg-white/5 py-16">
            <Wrench size={40} className="text-slate-600" />
            <p className="mt-3 text-slate-400">
              {statusFilter ? `No hay reparaciones ${STATUS_CONFIG[statusFilter as RepairStatus]?.label.toLowerCase() ?? ''}` : 'No hay reparaciones registradas'}
            </p>
            <button
              onClick={() => setCreateOpen(true)}
              className="mt-4 flex items-center gap-2 rounded-xl bg-amber-600 px-4 py-2 text-sm font-medium text-white hover:bg-amber-700"
            >
              <Plus size={14} /> Nueva Reparación
            </button>
          </div>
        ) : (
          <div className="space-y-3">
            {repairs.map((r) => <RepairRow key={r.id} repair={r} />)}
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
            <span className="text-sm text-slate-400">{page} / {meta.totalPages}</span>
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

      <CreateRepairModal open={createOpen} onClose={() => setCreateOpen(false)} initialItemId={itemId} />
    </ModuleGate>
  );
}
