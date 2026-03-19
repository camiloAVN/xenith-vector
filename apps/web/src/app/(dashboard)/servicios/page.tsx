'use client'

import { useState } from 'react'
import { Briefcase, Plus, Pencil, Eye, EyeOff, Trash2 } from 'lucide-react'
import { ModuleGate } from '@/components/module-gate'
import { Modal } from '@/components/ui/modal'
import { FormField } from '@/components/ui/form-field'
import {
  useServices,
  useServiceStats,
  useCreateService,
  useUpdateService,
  useToggleService,
  useDeleteService,
} from '@/modules/services/hooks/use-services'
import type { Service } from '@xenith/shared-types'

// ─── Label maps ───────────────────────────────────────────────────────────────

const CATEGORY_LABELS: Record<string, string> = {
  AUDIOVISUAL: 'Audiovisual',
  SONIDO: 'Sonido',
  ILUMINACION: 'Iluminación',
  FOTOGRAFIA: 'Fotografía',
  VIDEO: 'Video',
  DECORACION: 'Decoración',
  CATERING: 'Catering',
  MUSICA: 'Música',
  ENTRETENIMIENTO: 'Entretenimiento',
  PROTOCOLO: 'Protocolo',
  LOGISTICA: 'Logística',
  TRANSPORTE: 'Transporte',
  OTRO: 'Otro',
}

const PRICE_UNIT_LABELS: Record<string, string> = {
  PER_EVENT: 'Por evento',
  PER_HOUR: 'Por hora',
  PER_DAY: 'Por día',
  PER_UNIT: 'Por unidad',
  PER_PERSON: 'Por persona',
  PER_PACKAGE: 'Por paquete',
}

const CATEGORY_COLORS: Record<string, string> = {
  AUDIOVISUAL: 'bg-purple-500/15 text-purple-400',
  SONIDO: 'bg-blue-500/15 text-blue-400',
  ILUMINACION: 'bg-yellow-500/15 text-yellow-400',
  FOTOGRAFIA: 'bg-pink-500/15 text-pink-400',
  VIDEO: 'bg-red-500/15 text-red-400',
  DECORACION: 'bg-emerald-500/15 text-emerald-400',
  CATERING: 'bg-orange-500/15 text-orange-400',
  MUSICA: 'bg-indigo-500/15 text-indigo-400',
  ENTRETENIMIENTO: 'bg-sky-500/15 text-sky-400',
  PROTOCOLO: 'bg-teal-500/15 text-teal-400',
  LOGISTICA: 'bg-slate-500/15 text-slate-400',
  TRANSPORTE: 'bg-amber-500/15 text-amber-400',
  OTRO: 'bg-slate-500/15 text-slate-400',
}

function fmtPrice(n: number | string | null | undefined) {
  if (n === null || n === undefined) return '—'
  return `$${Math.round(Number(n)).toLocaleString('es-CO')}`
}

// ─── Empty form ────────────────────────────────────────────────────────────────

const EMPTY_FORM = {
  name: '',
  category: 'OTRO',
  description: '',
  unitPrice: '',
  priceUnit: 'PER_EVENT',
  minDuration: '',
  maxDuration: '',
  notes: '',
}

type FormState = typeof EMPTY_FORM

function serviceToForm(s: Service): FormState {
  return {
    name: s.name,
    category: s.category,
    description: s.description ?? '',
    unitPrice: s.unitPrice != null ? String(s.unitPrice) : '',
    priceUnit: s.priceUnit,
    minDuration: s.minDuration != null ? String(s.minDuration) : '',
    maxDuration: s.maxDuration != null ? String(s.maxDuration) : '',
    notes: s.notes ?? '',
  }
}

// ─── Stat card ────────────────────────────────────────────────────────────────

function StatCard({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-xl border border-white/10 bg-white/5 px-5 py-4">
      <p className="text-xs text-slate-400">{label}</p>
      <p className="mt-1 text-2xl font-bold text-white">{value}</p>
    </div>
  )
}

// ─── Service form ─────────────────────────────────────────────────────────────

interface ServiceFormProps {
  form: FormState
  setForm: React.Dispatch<React.SetStateAction<FormState>>
  onSubmit: (e: React.FormEvent) => void
  onCancel: () => void
  saving: boolean
  submitLabel: string
}

function ServiceForm({ form, setForm, onSubmit, onCancel, saving, submitLabel }: ServiceFormProps) {
  function f(key: keyof FormState) {
    return (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) =>
      setForm((prev) => ({ ...prev, [key]: e.target.value }))
  }

  return (
    <form onSubmit={onSubmit}>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <FormField label="Nombre *" value={form.name} onChange={f('name')} required />
        </div>

        <FormField as="select" label="Categoría *" value={form.category} onChange={f('category')}>
          {Object.entries(CATEGORY_LABELS).map(([val, label]) => (
            <option key={val} value={val}>{label}</option>
          ))}
        </FormField>

        <FormField as="select" label="Unidad de precio" value={form.priceUnit} onChange={f('priceUnit')}>
          {Object.entries(PRICE_UNIT_LABELS).map(([val, label]) => (
            <option key={val} value={val}>{label}</option>
          ))}
        </FormField>

        <FormField
          label="Precio unitario"
          type="number"
          min="0"
          step="0.01"
          value={form.unitPrice}
          onChange={f('unitPrice')}
          placeholder="0"
        />

        <div className="sm:col-span-2">
          <FormField
            as="textarea"
            label="Descripción"
            value={form.description}
            onChange={f('description')}
            placeholder="Descripción del servicio..."
          />
        </div>

        <FormField
          label="Duración mínima (horas)"
          type="number"
          min="1"
          step="1"
          value={form.minDuration}
          onChange={f('minDuration')}
          placeholder="Opcional"
        />

        <FormField
          label="Duración máxima (horas)"
          type="number"
          min="1"
          step="1"
          value={form.maxDuration}
          onChange={f('maxDuration')}
          placeholder="Opcional"
        />

        <div className="sm:col-span-2">
          <FormField
            as="textarea"
            label="Notas internas"
            value={form.notes}
            onChange={f('notes')}
            placeholder="Notas adicionales..."
          />
        </div>
      </div>

      <div className="mt-6 flex justify-end gap-3 border-t border-white/10 pt-4">
        <button
          type="button"
          onClick={onCancel}
          className="rounded-xl border border-white/10 px-4 py-2 text-sm text-slate-300 hover:bg-white/5"
        >
          Cancelar
        </button>
        <button
          type="submit"
          disabled={saving}
          className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-60"
        >
          {saving ? 'Guardando...' : submitLabel}
        </button>
      </div>
    </form>
  )
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function ServiciosPage() {
  const [search, setSearch] = useState('')
  const [category, setCategory] = useState('')
  const [isActive, setIsActive] = useState('')
  const [page, setPage] = useState(1)

  const [createOpen, setCreateOpen] = useState(false)
  const [createForm, setCreateForm] = useState<FormState>(EMPTY_FORM)

  const [selectedService, setSelectedService] = useState<Service | null>(null)
  const [editForm, setEditForm] = useState<FormState>(EMPTY_FORM)

  const [deleteTarget, setDeleteTarget] = useState<Service | null>(null)

  const filters = { search: search || undefined, category: category || undefined, isActive: isActive || undefined, page }
  const { data: listData, isLoading } = useServices(filters)
  const { data: stats } = useServiceStats()

  const createMutation = useCreateService()
  const updateMutation = useUpdateService(selectedService?.id ?? '')
  const toggleMutation = useToggleService()
  const deleteMutation = useDeleteService()

  const services = listData?.data ?? []
  const meta = listData?.meta

  // Reset page on filter change
  function applySearch(v: string) { setSearch(v); setPage(1) }
  function applyCategory(v: string) { setCategory(v); setPage(1) }
  function applyIsActive(v: string) { setIsActive(v); setPage(1) }

  function openEdit(s: Service) {
    setSelectedService(s)
    setEditForm(serviceToForm(s))
  }

  function closeEdit() {
    setSelectedService(null)
    setEditForm(EMPTY_FORM)
  }

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault()
    const payload: Record<string, unknown> = {
      name: createForm.name,
      category: createForm.category,
      priceUnit: createForm.priceUnit,
    }
    if (createForm.description) payload.description = createForm.description
    if (createForm.unitPrice !== '') payload.unitPrice = Number(createForm.unitPrice)
    if (createForm.minDuration !== '') payload.minDuration = Number(createForm.minDuration)
    if (createForm.maxDuration !== '') payload.maxDuration = Number(createForm.maxDuration)
    if (createForm.notes) payload.notes = createForm.notes

    await createMutation.mutateAsync(payload)
    setCreateOpen(false)
    setCreateForm(EMPTY_FORM)
  }

  async function handleEdit(e: React.FormEvent) {
    e.preventDefault()
    if (!selectedService) return
    const payload: Record<string, unknown> = {
      name: editForm.name,
      category: editForm.category,
      priceUnit: editForm.priceUnit,
      description: editForm.description || null,
      notes: editForm.notes || null,
      unitPrice: editForm.unitPrice !== '' ? Number(editForm.unitPrice) : 0,
      minDuration: editForm.minDuration !== '' ? Number(editForm.minDuration) : null,
      maxDuration: editForm.maxDuration !== '' ? Number(editForm.maxDuration) : null,
    }
    await updateMutation.mutateAsync(payload)
    closeEdit()
  }

  async function handleToggle(s: Service) {
    await toggleMutation.mutateAsync(s.id)
  }

  async function handleDelete() {
    if (!deleteTarget) return
    await deleteMutation.mutateAsync(deleteTarget.id)
    setDeleteTarget(null)
  }

  return (
    <ModuleGate moduleSlug="servicios">
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Briefcase size={22} className="text-indigo-400" />
            <h1 className="text-2xl font-bold text-white">Servicios</h1>
            {meta && (
              <span className="rounded-full bg-white/10 px-2 py-0.5 text-xs text-slate-400">
                {meta.total}
              </span>
            )}
          </div>
          <button
            onClick={() => setCreateOpen(true)}
            className="flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700"
          >
            <Plus size={16} /> Nuevo servicio
          </button>
        </div>

        {/* Stats */}
        {stats && (
          <div className="grid grid-cols-3 gap-4">
            <StatCard label="Total" value={stats.total} />
            <StatCard label="Activos" value={stats.active} />
            <StatCard label="Inactivos" value={stats.inactive} />
          </div>
        )}

        {/* Filters */}
        <div className="flex flex-wrap gap-3">
          <input
            type="text"
            placeholder="Buscar por nombre o descripción..."
            value={search}
            onChange={(e) => applySearch(e.target.value)}
            className="rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-sm text-slate-200 placeholder-slate-500 outline-none focus:border-indigo-500 sm:w-64"
          />
          <select
            value={category}
            onChange={(e) => applyCategory(e.target.value)}
            className="rounded-xl border border-white/10 bg-slate-800 px-3 py-2.5 text-sm text-slate-200 outline-none focus:border-indigo-500"
          >
            <option value="">Todas las categorías</option>
            {Object.entries(CATEGORY_LABELS).map(([val, label]) => (
              <option key={val} value={val}>{label}</option>
            ))}
          </select>
          <select
            value={isActive}
            onChange={(e) => applyIsActive(e.target.value)}
            className="rounded-xl border border-white/10 bg-slate-800 px-3 py-2.5 text-sm text-slate-200 outline-none focus:border-indigo-500"
          >
            <option value="">Todos</option>
            <option value="true">Activos</option>
            <option value="false">Inactivos</option>
          </select>
        </div>

        {/* Table */}
        <div className="overflow-x-auto rounded-xl border border-white/10">
          <table className="w-full text-sm">
            <thead className="border-b border-white/10 bg-white/5">
              <tr className="text-left text-xs text-slate-400">
                <th className="px-4 py-3 font-medium">Nombre</th>
                <th className="px-4 py-3 font-medium">Categoría</th>
                <th className="px-4 py-3 font-medium">Descripción</th>
                <th className="px-4 py-3 font-medium">Precio</th>
                <th className="px-4 py-3 font-medium">Unidad</th>
                <th className="px-4 py-3 font-medium text-center">Estado</th>
                <th className="px-4 py-3 font-medium text-right">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {isLoading ? (
                <tr>
                  <td colSpan={7} className="px-4 py-8 text-center text-slate-500">
                    Cargando...
                  </td>
                </tr>
              ) : services.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-8 text-center text-slate-500">
                    {search || category || isActive ? 'Sin resultados' : 'No hay servicios registrados'}
                  </td>
                </tr>
              ) : (
                services.map((s) => (
                  <tr key={s.id} className="hover:bg-white/5 transition-colors">
                    <td className="px-4 py-3 font-medium text-white">{s.name}</td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${
                          CATEGORY_COLORS[s.category] ?? 'bg-slate-500/15 text-slate-400'
                        }`}
                      >
                        {CATEGORY_LABELS[s.category] ?? s.category}
                      </span>
                    </td>
                    <td className="px-4 py-3 max-w-xs truncate text-slate-400">
                      {s.description ?? '—'}
                    </td>
                    <td className="px-4 py-3 text-slate-300 font-mono text-xs">
                      {fmtPrice(s.unitPrice)}
                    </td>
                    <td className="px-4 py-3 text-slate-400 text-xs">
                      {PRICE_UNIT_LABELS[s.priceUnit] ?? s.priceUnit}
                    </td>
                    <td className="px-4 py-3 text-center">
                      <span
                        className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${
                          s.isActive
                            ? 'bg-emerald-500/15 text-emerald-400'
                            : 'bg-slate-500/15 text-slate-400'
                        }`}
                      >
                        {s.isActive ? 'Activo' : 'Inactivo'}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-end gap-1">
                        <button
                          onClick={() => openEdit(s)}
                          title="Editar"
                          className="rounded-lg p-1.5 text-slate-400 hover:bg-white/10 hover:text-white transition-colors"
                        >
                          <Pencil size={14} />
                        </button>
                        <button
                          onClick={() => handleToggle(s)}
                          title={s.isActive ? 'Desactivar' : 'Activar'}
                          className="rounded-lg p-1.5 text-slate-400 hover:bg-white/10 hover:text-white transition-colors"
                        >
                          {s.isActive ? <EyeOff size={14} /> : <Eye size={14} />}
                        </button>
                        <button
                          onClick={() => setDeleteTarget(s)}
                          title="Eliminar"
                          className="rounded-lg p-1.5 text-slate-400 hover:bg-red-500/20 hover:text-red-400 transition-colors"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {meta && meta.totalPages > 1 && (
          <div className="flex items-center justify-between text-sm text-slate-400">
            <span>{meta.total} servicios</span>
            <div className="flex gap-2">
              <button
                disabled={page <= 1}
                onClick={() => setPage((p) => p - 1)}
                className="rounded-lg border border-white/10 px-3 py-1.5 hover:bg-white/5 disabled:opacity-40"
              >
                Anterior
              </button>
              <span className="px-2 py-1.5 text-white">
                {page} / {meta.totalPages}
              </span>
              <button
                disabled={page >= meta.totalPages}
                onClick={() => setPage((p) => p + 1)}
                className="rounded-lg border border-white/10 px-3 py-1.5 hover:bg-white/5 disabled:opacity-40"
              >
                Siguiente
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Create Modal */}
      <Modal open={createOpen} onClose={() => { setCreateOpen(false); setCreateForm(EMPTY_FORM) }} title="Nuevo Servicio" size="lg">
        <ServiceForm
          form={createForm}
          setForm={setCreateForm}
          onSubmit={handleCreate}
          onCancel={() => { setCreateOpen(false); setCreateForm(EMPTY_FORM) }}
          saving={createMutation.isPending}
          submitLabel="Crear servicio"
        />
      </Modal>

      {/* Edit Modal */}
      <Modal open={!!selectedService} onClose={closeEdit} title="Editar Servicio" size="lg">
        <ServiceForm
          form={editForm}
          setForm={setEditForm}
          onSubmit={handleEdit}
          onCancel={closeEdit}
          saving={updateMutation.isPending}
          submitLabel="Guardar cambios"
        />
      </Modal>

      {/* Delete confirmation overlay */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setDeleteTarget(null)} />
          <div className="relative w-full max-w-sm rounded-2xl border border-white/10 bg-slate-900 p-6 shadow-2xl">
            <h3 className="text-lg font-semibold text-white">Eliminar servicio</h3>
            <p className="mt-2 text-sm text-slate-400">
              ¿Estás seguro de que deseas eliminar{' '}
              <span className="font-medium text-white">{deleteTarget.name}</span>? Esta acción no se puede deshacer.
            </p>
            <div className="mt-6 flex justify-end gap-3">
              <button
                onClick={() => setDeleteTarget(null)}
                className="rounded-xl border border-white/10 px-4 py-2 text-sm text-slate-300 hover:bg-white/5"
              >
                Cancelar
              </button>
              <button
                onClick={handleDelete}
                disabled={deleteMutation.isPending}
                className="rounded-xl bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700 disabled:opacity-60"
              >
                {deleteMutation.isPending ? 'Eliminando...' : 'Eliminar'}
              </button>
            </div>
          </div>
        </div>
      )}
    </ModuleGate>
  )
}
