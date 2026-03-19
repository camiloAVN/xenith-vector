'use client'

import { useState, useEffect, useCallback } from 'react'
import { useRouter } from 'next/navigation'
import { Plus, Handshake } from 'lucide-react'
import { ModuleGate } from '@/components/module-gate'
import { Modal } from '@/components/ui/modal'
import { FormField } from '@/components/ui/form-field'
import { apiGet, apiPost } from '@/lib/api-client'
import type { Vendor } from '@xenith/shared-types'

const COLOMBIAN_DEPARTMENTS = [
  'Amazonas', 'Antioquia', 'Arauca', 'Atlántico', 'Bogotá D.C.', 'Bolívar', 'Boyacá',
  'Caldas', 'Caquetá', 'Casanare', 'Cauca', 'Cesar', 'Chocó', 'Córdoba', 'Cundinamarca',
  'Guainía', 'Guaviare', 'Huila', 'La Guajira', 'Magdalena', 'Meta', 'Nariño',
  'Norte de Santander', 'Putumayo', 'Quindío', 'Risaralda', 'San Andrés y Providencia',
  'Santander', 'Sucre', 'Tolima', 'Valle del Cauca', 'Vaupés', 'Vichada',
]

const EMPTY_FORM = {
  businessName: '',
  nit: '',
  legalType: 'JURIDICA',
  taxRegime: 'NO_RESPONSABLE_IVA',
  contactName: '',
  contactPhone: '',
  contactEmail: '',
  city: '',
  department: '',
  notes: '',
}

export default function TercerosPage() {
  const router = useRouter()
  const [vendors, setVendors] = useState<Vendor[]>([])
  const [total, setTotal] = useState(0)
  const [totalPages, setTotalPages] = useState(1)
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(true)
  const [createOpen, setCreateOpen] = useState(false)
  const [form, setForm] = useState(EMPTY_FORM)
  const [saving, setSaving] = useState(false)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams({ page: String(page) })
      if (search) params.set('search', search)
      const res = await apiGet<{ data: Vendor[]; meta: { total: number; totalPages: number } }>(
        `/vendors?${params}`,
      )
      setVendors(res.data)
      setTotal(res.meta.total)
      setTotalPages(res.meta.totalPages)
    } catch {
      // ignore
    } finally {
      setLoading(false)
    }
  }, [page, search])

  useEffect(() => {
    void load()
  }, [load])

  // debounce search
  useEffect(() => {
    setPage(1)
  }, [search])

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault()
    setSaving(true)
    try {
      await apiPost('/vendors', {
        businessName: form.businessName,
        nit: form.nit || undefined,
        legalType: form.legalType,
        taxRegime: form.taxRegime,
        contactName: form.contactName,
        contactPhone: form.contactPhone || undefined,
        contactEmail: form.contactEmail || undefined,
        city: form.city || undefined,
        department: form.department || undefined,
        notes: form.notes || undefined,
      })
      setCreateOpen(false)
      setForm(EMPTY_FORM)
      void load()
    } finally {
      setSaving(false)
    }
  }

  function f(key: keyof typeof EMPTY_FORM) {
    return (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) =>
      setForm((prev) => ({ ...prev, [key]: e.target.value }))
  }

  return (
    <ModuleGate moduleSlug="terceros">
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Handshake size={22} className="text-indigo-400" />
            <h1 className="text-2xl font-bold text-white">Terceros</h1>
            <span className="rounded-full bg-white/10 px-2 py-0.5 text-xs text-slate-400">
              {total}
            </span>
          </div>
          <button
            onClick={() => setCreateOpen(true)}
            className="flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700"
          >
            <Plus size={16} /> Nuevo proveedor
          </button>
        </div>

        {/* Search */}
        <input
          type="text"
          placeholder="Buscar por nombre, NIT, contacto, ciudad..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-sm text-slate-200 placeholder-slate-500 outline-none focus:border-indigo-500 sm:max-w-sm"
        />

        {/* Table */}
        <div className="overflow-x-auto rounded-xl border border-white/10">
          <table className="w-full text-sm">
            <thead className="border-b border-white/10 bg-white/5">
              <tr className="text-left text-xs text-slate-400">
                <th className="px-4 py-3 font-medium">Proveedor</th>
                <th className="px-4 py-3 font-medium">NIT</th>
                <th className="px-4 py-3 font-medium">Contacto</th>
                <th className="px-4 py-3 font-medium">Teléfono</th>
                <th className="px-4 py-3 font-medium">Ubicación</th>
                <th className="px-4 py-3 font-medium text-center">Servicios</th>
                <th className="px-4 py-3 font-medium text-center">Estado</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {loading ? (
                <tr>
                  <td colSpan={7} className="px-4 py-8 text-center text-slate-500">
                    Cargando...
                  </td>
                </tr>
              ) : vendors.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-8 text-center text-slate-500">
                    {search ? 'Sin resultados' : 'No hay proveedores registrados'}
                  </td>
                </tr>
              ) : (
                vendors.map((v) => (
                  <tr
                    key={v.id}
                    onClick={() => router.push(`/terceros/${v.id}`)}
                    className="cursor-pointer hover:bg-white/5 transition-colors"
                  >
                    <td className="px-4 py-3">
                      <div className="font-medium text-white">{v.businessName}</div>
                      {v.tradeName && (
                        <div className="text-xs text-slate-400">{v.tradeName}</div>
                      )}
                    </td>
                    <td className="px-4 py-3 text-slate-300 font-mono text-xs">
                      {v.nit ?? '—'}
                    </td>
                    <td className="px-4 py-3 text-slate-300">{v.contactName}</td>
                    <td className="px-4 py-3 text-slate-400">{v.contactPhone ?? '—'}</td>
                    <td className="px-4 py-3 text-slate-400">
                      {[v.city, v.department].filter(Boolean).join(', ') || '—'}
                    </td>
                    <td className="px-4 py-3 text-center">
                      <span className="inline-flex items-center justify-center rounded-full bg-indigo-500/15 px-2 py-0.5 text-xs font-medium text-indigo-300">
                        {v._count?.services ?? 0}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-center">
                      <span
                        className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${
                          v.isActive
                            ? 'bg-emerald-500/15 text-emerald-400'
                            : 'bg-slate-500/15 text-slate-400'
                        }`}
                      >
                        {v.isActive ? 'Activo' : 'Inactivo'}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="flex items-center justify-between text-sm text-slate-400">
            <span>{total} proveedores</span>
            <div className="flex gap-2">
              <button
                disabled={page <= 1}
                onClick={() => setPage((p) => p - 1)}
                className="rounded-lg border border-white/10 px-3 py-1.5 hover:bg-white/5 disabled:opacity-40"
              >
                Anterior
              </button>
              <span className="px-2 py-1.5 text-white">
                {page} / {totalPages}
              </span>
              <button
                disabled={page >= totalPages}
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
      <Modal open={createOpen} onClose={() => setCreateOpen(false)} title="Nuevo Proveedor" size="lg">
        <form onSubmit={handleCreate}>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <FormField label="Razón social *" value={form.businessName} onChange={f('businessName')} required />
            </div>
            <FormField label="NIT" value={form.nit} onChange={f('nit')} placeholder="900123456-7" />
            <FormField as="select" label="Tipo de persona" value={form.legalType} onChange={f('legalType')}>
              <option value="JURIDICA">Persona Jurídica</option>
              <option value="NATURAL">Persona Natural</option>
            </FormField>
            <FormField as="select" label="Régimen tributario" value={form.taxRegime} onChange={f('taxRegime')}>
              <option value="NO_RESPONSABLE_IVA">No responsable de IVA</option>
              <option value="RESPONSABLE_IVA">Responsable de IVA</option>
              <option value="REGIMEN_SIMPLE">Régimen Simple</option>
            </FormField>
            <FormField label="Nombre contacto *" value={form.contactName} onChange={f('contactName')} required />
            <FormField label="Teléfono" value={form.contactPhone} onChange={f('contactPhone')} placeholder="+57 300 123 4567" />
            <FormField label="Email" type="email" value={form.contactEmail} onChange={f('contactEmail')} placeholder="proveedor@ejemplo.com" />
            <FormField label="Ciudad" value={form.city} onChange={f('city')} />
            <FormField as="select" label="Departamento" value={form.department} onChange={f('department')}>
              <option value="">Seleccionar...</option>
              {COLOMBIAN_DEPARTMENTS.map((d) => (
                <option key={d} value={d}>{d}</option>
              ))}
            </FormField>
            <div className="sm:col-span-2">
              <FormField as="textarea" label="Notas" value={form.notes} onChange={f('notes')} placeholder="Información adicional..." />
            </div>
          </div>
          <div className="mt-6 flex justify-end gap-3 border-t border-white/10 pt-4">
            <button
              type="button"
              onClick={() => setCreateOpen(false)}
              className="rounded-xl border border-white/10 px-4 py-2 text-sm text-slate-300 hover:bg-white/5"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-60"
            >
              {saving ? 'Guardando...' : 'Crear proveedor'}
            </button>
          </div>
        </form>
      </Modal>
    </ModuleGate>
  )
}
