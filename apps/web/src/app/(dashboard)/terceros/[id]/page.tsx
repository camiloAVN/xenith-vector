'use client'

import { use, useState, useEffect, useCallback } from 'react'
import Link from 'next/link'
import { ArrowLeft, Pencil, Trash2, Plus, Power } from 'lucide-react'
import { ModuleGate } from '@/components/module-gate'
import { Modal } from '@/components/ui/modal'
import { FormField } from '@/components/ui/form-field'
import { apiGet, apiPost, apiPatch, apiDelete } from '@/lib/api-client'
import type { Vendor, VendorService } from '@xenith/shared-types'

// ─── Label maps ───────────────────────────────────────────────────────────────

const CATEGORY_LABELS: Record<string, string> = {
  SHOW: 'Show / Espectáculo',
  CATERING: 'Catering',
  EQUIPMENT_RENTAL: 'Alquiler de equipo',
  DECORATION: 'Decoración',
  PHOTOGRAPHY: 'Fotografía',
  VIDEO: 'Video',
  SOUND: 'Sonido',
  LIGHTING: 'Iluminación',
  TRANSPORT: 'Transporte',
  SECURITY: 'Seguridad',
  CLEANING: 'Aseo',
  VENUE: 'Venue / Salón',
  MUSIC: 'Música',
  FLOWERS: 'Flores',
  CAKE: 'Torta / Repostería',
  MAKEUP: 'Maquillaje',
  PRINTING: 'Impresión',
  OTHER: 'Otro',
}

const PRICE_UNIT_LABELS: Record<string, string> = {
  PER_EVENT: 'Por evento',
  PER_HOUR: 'Por hora',
  PER_DAY: 'Por día',
  PER_UNIT: 'Por unidad',
  PER_PERSON: 'Por persona',
  PER_PACKAGE: 'Por paquete',
}

const LEGAL_TYPE_LABELS: Record<string, string> = {
  NATURAL: 'Persona Natural',
  JURIDICA: 'Persona Jurídica',
}

const TAX_REGIME_LABELS: Record<string, string> = {
  RESPONSABLE_IVA: 'Responsable de IVA',
  NO_RESPONSABLE_IVA: 'No responsable de IVA',
  REGIMEN_SIMPLE: 'Régimen Simple',
}

const CATEGORY_COLORS: Record<string, string> = {
  SHOW: 'bg-purple-500/20 text-purple-300',
  CATERING: 'bg-amber-500/20 text-amber-300',
  EQUIPMENT_RENTAL: 'bg-blue-500/20 text-blue-300',
  DECORATION: 'bg-pink-500/20 text-pink-300',
  PHOTOGRAPHY: 'bg-yellow-500/20 text-yellow-300',
  VIDEO: 'bg-red-500/20 text-red-300',
  SOUND: 'bg-cyan-500/20 text-cyan-300',
  LIGHTING: 'bg-orange-500/20 text-orange-300',
  TRANSPORT: 'bg-teal-500/20 text-teal-300',
  SECURITY: 'bg-slate-500/20 text-slate-300',
  CLEANING: 'bg-lime-500/20 text-lime-300',
  VENUE: 'bg-violet-500/20 text-violet-300',
  MUSIC: 'bg-fuchsia-500/20 text-fuchsia-300',
  FLOWERS: 'bg-rose-500/20 text-rose-300',
  CAKE: 'bg-amber-400/20 text-amber-200',
  MAKEUP: 'bg-pink-400/20 text-pink-200',
  PRINTING: 'bg-indigo-500/20 text-indigo-300',
  OTHER: 'bg-slate-400/20 text-slate-400',
}

// ─── Colombian departments ────────────────────────────────────────────────────

const COLOMBIAN_DEPARTMENTS = [
  'Amazonas', 'Antioquia', 'Arauca', 'Atlántico', 'Bogotá D.C.', 'Bolívar', 'Boyacá',
  'Caldas', 'Caquetá', 'Casanare', 'Cauca', 'Cesar', 'Chocó', 'Córdoba', 'Cundinamarca',
  'Guainía', 'Guaviare', 'Huila', 'La Guajira', 'Magdalena', 'Meta', 'Nariño',
  'Norte de Santander', 'Putumayo', 'Quindío', 'Risaralda', 'San Andrés y Providencia',
  'Santander', 'Sucre', 'Tolima', 'Valle del Cauca', 'Vaupés', 'Vichada',
]

const VENDOR_CATEGORIES = Object.keys(CATEGORY_LABELS)
const PRICE_UNITS = Object.keys(PRICE_UNIT_LABELS)

// ─── Empty forms ──────────────────────────────────────────────────────────────

function emptyVendorForm(v?: Vendor) {
  return {
    businessName: v?.businessName ?? '',
    tradeName: v?.tradeName ?? '',
    nit: v?.nit ?? '',
    legalType: v?.legalType ?? 'JURIDICA',
    taxRegime: v?.taxRegime ?? 'NO_RESPONSABLE_IVA',
    contactName: v?.contactName ?? '',
    contactPhone: v?.contactPhone ?? '',
    contactPhone2: v?.contactPhone2 ?? '',
    contactEmail: v?.contactEmail ?? '',
    whatsapp: v?.whatsapp ?? '',
    address: v?.address ?? '',
    city: v?.city ?? '',
    department: v?.department ?? '',
    website: v?.website ?? '',
    bankName: v?.bankName ?? '',
    bankAccountType: v?.bankAccountType ?? '',
    bankAccountNumber: v?.bankAccountNumber ?? '',
    notes: v?.notes ?? '',
  }
}

const EMPTY_SERVICE_FORM = {
  name: '',
  category: 'OTHER',
  description: '',
  unitPrice: '',
  priceUnit: 'PER_EVENT',
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function VendorDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params)

  const [vendor, setVendor] = useState<Vendor | null>(null)
  const [loading, setLoading] = useState(true)
  const [editOpen, setEditOpen] = useState(false)
  const [editForm, setEditForm] = useState(emptyVendorForm())
  const [editSaving, setEditSaving] = useState(false)
  const [deactivating, setDeactivating] = useState(false)

  const [serviceOpen, setServiceOpen] = useState(false)
  const [editServiceOpen, setEditServiceOpen] = useState(false)
  const [serviceForm, setServiceForm] = useState(EMPTY_SERVICE_FORM)
  const [editingService, setEditingService] = useState<VendorService | null>(null)
  const [serviceSaving, setServiceSaving] = useState(false)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const data = await apiGet<Vendor>(`/vendors/${id}`)
      setVendor(data)
    } catch {
      // ignore
    } finally {
      setLoading(false)
    }
  }, [id])

  useEffect(() => {
    void load()
  }, [load])

  function openEdit() {
    if (!vendor) return
    setEditForm(emptyVendorForm(vendor))
    setEditOpen(true)
  }

  async function handleEdit(e: React.FormEvent) {
    e.preventDefault()
    if (!vendor) return
    setEditSaving(true)
    try {
      await apiPatch(`/vendors/${id}`, {
        businessName: editForm.businessName,
        tradeName: editForm.tradeName || undefined,
        nit: editForm.nit || undefined,
        legalType: editForm.legalType,
        taxRegime: editForm.taxRegime,
        contactName: editForm.contactName,
        contactPhone: editForm.contactPhone || undefined,
        contactPhone2: editForm.contactPhone2 || undefined,
        contactEmail: editForm.contactEmail || undefined,
        whatsapp: editForm.whatsapp || undefined,
        address: editForm.address || undefined,
        city: editForm.city || undefined,
        department: editForm.department || undefined,
        website: editForm.website || undefined,
        bankName: editForm.bankName || undefined,
        bankAccountType: editForm.bankAccountType || undefined,
        bankAccountNumber: editForm.bankAccountNumber || undefined,
        notes: editForm.notes || undefined,
      })
      setEditOpen(false)
      void load()
    } finally {
      setEditSaving(false)
    }
  }

  async function handleDeactivate() {
    setDeactivating(true)
    try {
      await apiPost(`/vendors/${id}/deactivate`, {})
      void load()
    } finally {
      setDeactivating(false)
    }
  }

  async function handleCreateService(e: React.FormEvent) {
    e.preventDefault()
    setServiceSaving(true)
    try {
      await apiPost(`/vendors/${id}/services`, {
        name: serviceForm.name,
        category: serviceForm.category,
        description: serviceForm.description || undefined,
        unitPrice: serviceForm.unitPrice ? parseFloat(serviceForm.unitPrice) : undefined,
        priceUnit: serviceForm.priceUnit,
      })
      setServiceOpen(false)
      setServiceForm(EMPTY_SERVICE_FORM)
      void load()
    } finally {
      setServiceSaving(false)
    }
  }

  function openEditService(svc: VendorService) {
    setEditingService(svc)
    setServiceForm({
      name: svc.name,
      category: svc.category,
      description: svc.description ?? '',
      unitPrice: svc.unitPrice ?? '',
      priceUnit: svc.priceUnit,
    })
    setEditServiceOpen(true)
  }

  async function handleEditService(e: React.FormEvent) {
    e.preventDefault()
    if (!editingService) return
    setServiceSaving(true)
    try {
      await apiPatch(`/vendors/${id}/services/${editingService.id}`, {
        name: serviceForm.name,
        category: serviceForm.category,
        description: serviceForm.description || undefined,
        unitPrice: serviceForm.unitPrice ? parseFloat(serviceForm.unitPrice) : undefined,
        priceUnit: serviceForm.priceUnit,
      })
      setEditServiceOpen(false)
      setEditingService(null)
      void load()
    } finally {
      setServiceSaving(false)
    }
  }

  async function handleDeleteService(svc: VendorService) {
    if (!confirm(`¿Eliminar servicio "${svc.name}"?`)) return
    await apiDelete(`/vendors/${id}/services/${svc.id}`)
    void load()
  }

  function ef(key: keyof typeof editForm) {
    return (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) =>
      setEditForm((prev) => ({ ...prev, [key]: e.target.value }))
  }

  function sf(key: keyof typeof EMPTY_SERVICE_FORM) {
    return (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) =>
      setServiceForm((prev) => ({ ...prev, [key]: e.target.value }))
  }

  function formatCOP(v: string | null) {
    if (!v) return '—'
    const n = parseFloat(v)
    if (isNaN(n)) return '—'
    return `$${Math.round(n).toLocaleString('es-CO')}`
  }

  if (loading) {
    return (
      <div className="space-y-4">
        {[1, 2, 3].map((i) => (
          <div key={i} className="h-24 animate-pulse rounded-xl bg-white/5" />
        ))}
      </div>
    )
  }

  if (!vendor) {
    return (
      <div className="p-8 text-center text-slate-400">
        Proveedor no encontrado
      </div>
    )
  }

  const services = (vendor.services ?? []) as VendorService[]

  return (
    <ModuleGate moduleSlug="terceros">
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-wrap items-start gap-4">
          <Link
            href="/terceros"
            className="mt-1 rounded-lg p-2 text-slate-400 hover:bg-white/5 hover:text-white"
          >
            <ArrowLeft size={18} />
          </Link>
          <div className="flex-1">
            <div className="flex items-center gap-3">
              <h1 className="text-xl font-bold text-white">{vendor.businessName}</h1>
              <span
                className={`rounded-full px-2 py-0.5 text-xs font-medium ${
                  vendor.isActive
                    ? 'bg-emerald-500/15 text-emerald-400'
                    : 'bg-slate-500/15 text-slate-400'
                }`}
              >
                {vendor.isActive ? 'Activo' : 'Inactivo'}
              </span>
            </div>
            {vendor.tradeName && (
              <p className="text-sm text-slate-400">{vendor.tradeName}</p>
            )}
          </div>
          <div className="flex gap-2">
            <button
              onClick={openEdit}
              className="flex items-center gap-2 rounded-xl border border-white/10 px-4 py-2 text-sm text-slate-300 hover:bg-white/5"
            >
              <Pencil size={14} /> Editar
            </button>
            <button
              onClick={handleDeactivate}
              disabled={deactivating}
              className={`flex items-center gap-2 rounded-xl border px-4 py-2 text-sm disabled:opacity-60 ${
                vendor.isActive
                  ? 'border-red-500/30 text-red-400 hover:bg-red-500/10'
                  : 'border-emerald-500/30 text-emerald-400 hover:bg-emerald-500/10'
              }`}
            >
              <Power size={14} />
              {vendor.isActive ? 'Desactivar' : 'Reactivar'}
            </button>
          </div>
        </div>

        {/* Vendor info card */}
        <div className="rounded-xl border border-white/10 bg-white/5 p-6">
          <h2 className="mb-4 text-sm font-semibold text-slate-300">Información del Proveedor</h2>
          <div className="grid grid-cols-1 gap-x-8 gap-y-3 text-sm sm:grid-cols-2 lg:grid-cols-3">
            <InfoRow label="NIT" value={vendor.nit} />
            <InfoRow label="Tipo de persona" value={LEGAL_TYPE_LABELS[vendor.legalType]} />
            <InfoRow label="Régimen tributario" value={TAX_REGIME_LABELS[vendor.taxRegime]} />
            <InfoRow label="Contacto" value={vendor.contactName} />
            <InfoRow label="Teléfono" value={vendor.contactPhone} />
            <InfoRow label="Teléfono 2" value={vendor.contactPhone2} />
            <InfoRow label="Email" value={vendor.contactEmail} />
            <InfoRow label="WhatsApp" value={vendor.whatsapp} />
            <InfoRow label="Dirección" value={vendor.address} />
            <InfoRow
              label="Ubicación"
              value={[vendor.city, vendor.department].filter(Boolean).join(', ') || null}
            />
            <InfoRow label="Sitio web" value={vendor.website} />
            <InfoRow label="Banco" value={vendor.bankName} />
            <InfoRow label="Tipo de cuenta" value={vendor.bankAccountType} />
            <InfoRow label="Número de cuenta" value={vendor.bankAccountNumber} />
            {vendor.notes && (
              <div className="sm:col-span-2 lg:col-span-3">
                <InfoRow label="Notas" value={vendor.notes} />
              </div>
            )}
          </div>
        </div>

        {/* Services */}
        <div className="rounded-xl border border-white/10 bg-white/5 p-6">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-300">
              Servicios ({services.length})
            </h2>
            <button
              onClick={() => { setServiceForm(EMPTY_SERVICE_FORM); setServiceOpen(true) }}
              className="flex items-center gap-2 rounded-xl bg-indigo-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-indigo-700"
            >
              <Plus size={12} /> Agregar servicio
            </button>
          </div>

          {services.length === 0 ? (
            <p className="text-sm text-slate-500">Sin servicios registrados.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="border-b border-white/10">
                  <tr className="text-left text-xs text-slate-400">
                    <th className="pb-2 pr-4 font-medium">Nombre</th>
                    <th className="pb-2 pr-4 font-medium">Categoría</th>
                    <th className="pb-2 pr-4 font-medium">Descripción</th>
                    <th className="pb-2 pr-4 font-medium text-right">Precio</th>
                    <th className="pb-2 font-medium w-16" />
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {services.map((svc) => (
                    <tr key={svc.id} className="group">
                      <td className="py-2.5 pr-4 font-medium text-white">{svc.name}</td>
                      <td className="py-2.5 pr-4">
                        <span
                          className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${
                            CATEGORY_COLORS[svc.category] ?? CATEGORY_COLORS.OTHER
                          }`}
                        >
                          {CATEGORY_LABELS[svc.category] ?? svc.category}
                        </span>
                      </td>
                      <td className="py-2.5 pr-4 text-slate-400 max-w-xs truncate">
                        {svc.description ?? '—'}
                      </td>
                      <td className="py-2.5 pr-4 text-right text-slate-200">
                        {svc.unitPrice ? (
                          <>
                            {formatCOP(svc.unitPrice)}{' '}
                            <span className="text-xs text-slate-500">
                              {PRICE_UNIT_LABELS[svc.priceUnit] ?? svc.priceUnit}
                            </span>
                          </>
                        ) : (
                          '—'
                        )}
                      </td>
                      <td className="py-2.5">
                        <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                          <button
                            onClick={() => openEditService(svc)}
                            className="rounded p-1 text-slate-400 hover:text-indigo-300"
                          >
                            <Pencil size={13} />
                          </button>
                          <button
                            onClick={() => handleDeleteService(svc)}
                            className="rounded p-1 text-slate-400 hover:text-red-400"
                          >
                            <Trash2 size={13} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* Edit Vendor Modal */}
      <Modal open={editOpen} onClose={() => setEditOpen(false)} title="Editar Proveedor" size="lg">
        <form onSubmit={handleEdit}>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <FormField
              label="Razón social *"
              value={editForm.businessName}
              onChange={ef('businessName')}
              required
            />
            <FormField label="Nombre comercial" value={editForm.tradeName} onChange={ef('tradeName')} />
            <FormField label="NIT" value={editForm.nit} onChange={ef('nit')} />
            <FormField as="select" label="Tipo de persona" value={editForm.legalType} onChange={ef('legalType')}>
              <option value="JURIDICA">Persona Jurídica</option>
              <option value="NATURAL">Persona Natural</option>
            </FormField>
            <FormField as="select" label="Régimen tributario" value={editForm.taxRegime} onChange={ef('taxRegime')}>
              <option value="NO_RESPONSABLE_IVA">No responsable de IVA</option>
              <option value="RESPONSABLE_IVA">Responsable de IVA</option>
              <option value="REGIMEN_SIMPLE">Régimen Simple</option>
            </FormField>
            <FormField label="Nombre contacto *" value={editForm.contactName} onChange={ef('contactName')} required />
            <FormField label="Teléfono" value={editForm.contactPhone} onChange={ef('contactPhone')} />
            <FormField label="Teléfono 2" value={editForm.contactPhone2} onChange={ef('contactPhone2')} />
            <FormField label="Email" type="email" value={editForm.contactEmail} onChange={ef('contactEmail')} />
            <FormField label="WhatsApp" value={editForm.whatsapp} onChange={ef('whatsapp')} />
            <FormField label="Dirección" value={editForm.address} onChange={ef('address')} />
            <FormField label="Ciudad" value={editForm.city} onChange={ef('city')} />
            <FormField as="select" label="Departamento" value={editForm.department} onChange={ef('department')}>
              <option value="">Seleccionar...</option>
              {COLOMBIAN_DEPARTMENTS.map((d) => (
                <option key={d} value={d}>{d}</option>
              ))}
            </FormField>
            <FormField label="Sitio web" value={editForm.website} onChange={ef('website')} />
            <FormField label="Banco" value={editForm.bankName} onChange={ef('bankName')} />
            <FormField label="Tipo de cuenta" value={editForm.bankAccountType} onChange={ef('bankAccountType')} />
            <FormField label="Número de cuenta" value={editForm.bankAccountNumber} onChange={ef('bankAccountNumber')} />
            <div className="sm:col-span-2">
              <FormField as="textarea" label="Notas" value={editForm.notes} onChange={ef('notes')} />
            </div>
          </div>
          <div className="mt-6 flex justify-end gap-3 border-t border-white/10 pt-4">
            <button
              type="button"
              onClick={() => setEditOpen(false)}
              className="rounded-xl border border-white/10 px-4 py-2 text-sm text-slate-300 hover:bg-white/5"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={editSaving}
              className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-60"
            >
              {editSaving ? 'Guardando...' : 'Guardar cambios'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Add Service Modal */}
      <Modal open={serviceOpen} onClose={() => setServiceOpen(false)} title="Agregar Servicio">
        <ServiceForm
          form={serviceForm}
          onChange={sf}
          onSubmit={handleCreateService}
          onCancel={() => setServiceOpen(false)}
          saving={serviceSaving}
          categories={VENDOR_CATEGORIES}
          priceUnits={PRICE_UNITS}
          submitLabel="Agregar servicio"
        />
      </Modal>

      {/* Edit Service Modal */}
      <Modal open={editServiceOpen} onClose={() => setEditServiceOpen(false)} title="Editar Servicio">
        <ServiceForm
          form={serviceForm}
          onChange={sf}
          onSubmit={handleEditService}
          onCancel={() => setEditServiceOpen(false)}
          saving={serviceSaving}
          categories={VENDOR_CATEGORIES}
          priceUnits={PRICE_UNITS}
          submitLabel="Guardar cambios"
        />
      </Modal>
    </ModuleGate>
  )
}

// ─── Helper components ────────────────────────────────────────────────────────

function InfoRow({ label, value }: { label: string; value: string | null | undefined }) {
  return (
    <div>
      <span className="text-xs text-slate-500">{label}</span>
      <p className="mt-0.5 text-sm text-slate-200">{value || '—'}</p>
    </div>
  )
}

interface ServiceFormProps {
  form: typeof EMPTY_SERVICE_FORM
  onChange: (key: keyof typeof EMPTY_SERVICE_FORM) => (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>,
  ) => void
  onSubmit: (e: React.FormEvent) => void
  onCancel: () => void
  saving: boolean
  categories: string[]
  priceUnits: string[]
  submitLabel: string
}

function ServiceForm({
  form,
  onChange,
  onSubmit,
  onCancel,
  saving,
  categories,
  priceUnits,
  submitLabel,
}: ServiceFormProps) {
  const CATEGORY_LABELS: Record<string, string> = {
    SHOW: 'Show / Espectáculo',
    CATERING: 'Catering',
    EQUIPMENT_RENTAL: 'Alquiler de equipo',
    DECORATION: 'Decoración',
    PHOTOGRAPHY: 'Fotografía',
    VIDEO: 'Video',
    SOUND: 'Sonido',
    LIGHTING: 'Iluminación',
    TRANSPORT: 'Transporte',
    SECURITY: 'Seguridad',
    CLEANING: 'Aseo',
    VENUE: 'Venue / Salón',
    MUSIC: 'Música',
    FLOWERS: 'Flores',
    CAKE: 'Torta / Repostería',
    MAKEUP: 'Maquillaje',
    PRINTING: 'Impresión',
    OTHER: 'Otro',
  }

  const PRICE_UNIT_LABELS: Record<string, string> = {
    PER_EVENT: 'Por evento',
    PER_HOUR: 'Por hora',
    PER_DAY: 'Por día',
    PER_UNIT: 'Por unidad',
    PER_PERSON: 'Por persona',
    PER_PACKAGE: 'Por paquete',
  }

  return (
    <form onSubmit={onSubmit} className="space-y-4">
      <FormField label="Nombre del servicio *" value={form.name} onChange={onChange('name')} required />
      <FormField as="select" label="Categoría" value={form.category} onChange={onChange('category')}>
        {categories.map((c) => (
          <option key={c} value={c}>
            {CATEGORY_LABELS[c] ?? c}
          </option>
        ))}
      </FormField>
      <FormField
        as="textarea"
        label="Descripción"
        value={form.description}
        onChange={onChange('description')}
      />
      <div className="grid grid-cols-2 gap-4">
        <FormField
          label="Precio"
          type="number"
          value={form.unitPrice}
          onChange={onChange('unitPrice')}
        />
        <FormField as="select" label="Unidad" value={form.priceUnit} onChange={onChange('priceUnit')}>
          {priceUnits.map((u) => (
            <option key={u} value={u}>
              {PRICE_UNIT_LABELS[u] ?? u}
            </option>
          ))}
        </FormField>
      </div>
      <div className="flex justify-end gap-3 pt-2">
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
