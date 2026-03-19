'use client'

import { Plus, Trash2, Handshake, Briefcase } from 'lucide-react'
import { SearchSelect } from '@/components/ui/search-select'

export interface QuoteItemLocal {
  id?: string
  type: 'RENTAL' | 'SERVICE' | 'SALE'
  productId?: string
  vendorServiceId?: string
  vendorId?: string
  vendorName?: string
  ownServiceId?: string
  description: string
  quantity: number
  days?: number
  unitPrice: number
  discount: number
}

interface Product {
  id: string
  name: string
  sku: string
  dailyRentalPrice: number | null
  stock?: { available: number }
}

interface VendorServiceOption {
  id: string
  vendorId: string
  name: string
  category: string
  unitPrice: string | null
  priceUnit: string
  vendor?: { id: string; businessName: string; tradeName: string | null }
}

interface OwnServiceOption {
  id: string
  name: string
  category: string
  unitPrice: number
  priceUnit: string
  description: string | null
}

const CATEGORY_LABELS: Record<string, string> = {
  AUDIOVISUAL: 'Audiovisual', SONIDO: 'Sonido', ILUMINACION: 'Iluminación',
  FOTOGRAFIA: 'Fotografía', VIDEO: 'Video', DECORACION: 'Decoración',
  CATERING: 'Catering', MUSICA: 'Música', ENTRETENIMIENTO: 'Entretenimiento',
  PROTOCOLO: 'Protocolo', LOGISTICA: 'Logística', TRANSPORTE: 'Transporte', OTRO: 'Otro',
}

interface Props {
  items: QuoteItemLocal[]
  products: Product[]
  vendorServices?: VendorServiceOption[]
  ownServices?: OwnServiceOption[]
  discountPercent: number
  taxPercent: number
  onItemsChange: (items: QuoteItemLocal[]) => void
  onDiscountChange: (v: number) => void
  onTaxChange: (v: number) => void
  readonly?: boolean
}

function calcItemTotal(item: QuoteItemLocal): number {
  const days = item.type === 'RENTAL' ? (item.days ?? 1) : 1
  const base = item.quantity * item.unitPrice * days
  return base * (1 - item.discount / 100)
}

function formatCOP(n: number) {
  return `$${Math.round(n).toLocaleString('es-CO')}`
}

const TYPE_LABELS: Record<'RENTAL' | 'SERVICE' | 'SALE', string> = {
  RENTAL: 'Renta',
  SERVICE: 'Servicio',
  SALE: 'Venta',
}

export function QuoteItemEditor({
  items,
  products,
  vendorServices = [],
  ownServices = [],
  discountPercent,
  taxPercent,
  onItemsChange,
  onDiscountChange,
  onTaxChange,
  readonly = false,
}: Props) {
  function updateItem(idx: number, patch: Partial<QuoteItemLocal>) {
    const updated = items.map((item, i) => {
      if (i !== idx) return item
      const merged = { ...item, ...patch }
      if (patch.productId) {
        const p = products.find((pr) => pr.id === patch.productId)
        if (p) {
          merged.description = p.name
          if (merged.type === 'RENTAL' && p.dailyRentalPrice != null) {
            merged.unitPrice = Number(p.dailyRentalPrice)
          }
          merged.vendorServiceId = undefined
          merged.vendorId = undefined
          merged.vendorName = undefined
        }
      }
      if (patch.vendorServiceId !== undefined) {
        if (patch.vendorServiceId === '') {
          merged.vendorName = undefined
          merged.vendorId = undefined
        } else {
          const vs = vendorServices.find((v) => v.id === patch.vendorServiceId)
          if (vs) {
            merged.description = vs.name
            if (vs.unitPrice) merged.unitPrice = parseFloat(vs.unitPrice)
            merged.vendorId = vs.vendorId
            merged.vendorName = vs.vendor?.businessName
            merged.productId = undefined
            merged.ownServiceId = undefined
          }
        }
      }
      if (patch.ownServiceId !== undefined) {
        if (patch.ownServiceId === '') {
          merged.ownServiceId = ''
        } else {
          const svc = ownServices.find((s) => s.id === patch.ownServiceId)
          if (svc) {
            merged.description = svc.name
            merged.unitPrice = Number(svc.unitPrice)
            merged.productId = undefined
            merged.vendorServiceId = undefined
            merged.vendorId = undefined
            merged.vendorName = undefined
          }
        }
      }
      return merged
    })
    onItemsChange(updated)
  }

  function addItem() {
    onItemsChange([
      ...items,
      { type: 'SERVICE', description: '', quantity: 1, unitPrice: 0, discount: 0 },
    ])
  }

  function addVendorItem() {
    onItemsChange([
      ...items,
      {
        type: 'SERVICE',
        description: '',
        quantity: 1,
        unitPrice: 0,
        discount: 0,
        vendorServiceId: '',
        vendorId: '',
      },
    ])
  }

  function addOwnServiceItem() {
    onItemsChange([
      ...items,
      { type: 'SERVICE', description: '', quantity: 1, unitPrice: 0, discount: 0, ownServiceId: '' },
    ])
  }

  function removeItem(idx: number) {
    onItemsChange(items.filter((_, i) => i !== idx))
  }

  const subtotal = items.reduce((s, item) => s + calcItemTotal(item), 0)
  const discountAmt = (subtotal * discountPercent) / 100
  const taxAmt = ((subtotal - discountAmt) * taxPercent) / 100
  const total = subtotal - discountAmt + taxAmt

  return (
    <div className="space-y-4">
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-white/10 text-left text-xs text-slate-500">
              <th className="pb-2 pr-2 font-medium">Tipo</th>
              <th className="pb-2 pr-2 font-medium">Descripción / Producto</th>
              <th className="pb-2 pr-2 font-medium w-16 text-center">Cant.</th>
              <th className="pb-2 pr-2 font-medium w-14 text-center">Días</th>
              <th className="pb-2 pr-2 font-medium w-28 text-right">Precio Unit.</th>
              <th className="pb-2 pr-2 font-medium w-16 text-center">Dto.%</th>
              <th className="pb-2 font-medium w-28 text-right">Total</th>
              {!readonly && <th className="pb-2 w-8" />}
            </tr>
          </thead>
          <tbody className="divide-y divide-white/5">
            {items.map((item, idx) => {
              const isVendorItem = item.vendorServiceId !== undefined && item.vendorServiceId !== null
              const isOwnServiceItem = !isVendorItem && item.ownServiceId !== undefined && item.ownServiceId !== null
              return (
                <tr key={idx} className="group">
                  <td className="py-2 pr-2 align-top">
                    {readonly ? (
                      <div className="flex items-center gap-1 pt-0.5">
                        <span className="text-slate-400">{TYPE_LABELS[item.type]}</span>
                        {isVendorItem && (
                          <Handshake size={12} className="text-indigo-400/60" aria-label="Servicio de tercero" />
                        )}
                      </div>
                    ) : (
                      <div className="flex items-center gap-1">
                        <select
                          value={item.type}
                          onChange={(e) =>
                            updateItem(idx, {
                              type: e.target.value as 'RENTAL' | 'SERVICE' | 'SALE',
                              productId: undefined,
                              vendorServiceId: undefined,
                              vendorId: undefined,
                              vendorName: undefined,
                              ownServiceId: undefined,
                            })
                          }
                          className="rounded-lg border border-white/10 bg-slate-800 px-2 py-1 text-xs text-slate-200 w-24"
                        >
                          <option value="RENTAL">Renta</option>
                          <option value="SERVICE">Servicio</option>
                          <option value="SALE">Venta</option>
                        </select>
                        {isVendorItem && (
                          <Handshake size={12} className="text-indigo-400/60 flex-shrink-0" aria-label="Servicio de tercero" />
                        )}
                      </div>
                    )}
                  </td>
                  <td className="py-2 pr-2">
                    {readonly ? (
                      <div>
                        <span className="text-slate-200">{item.description}</span>
                        {isVendorItem && item.vendorName && (
                          <div className="mt-0.5 flex items-center gap-1 text-xs text-indigo-300/70">
                            <Handshake size={10} />
                            <span>Servicio de: {item.vendorName}</span>
                          </div>
                        )}
                      </div>
                    ) : isVendorItem ? (
                      <div className="space-y-1.5">
                        <SearchSelect
                          value={item.vendorServiceId ?? ''}
                          onChange={(id) => updateItem(idx, { vendorServiceId: id })}
                          placeholder="Seleccionar servicio de tercero..."
                          options={vendorServices.map((vs) => ({
                            id: vs.id,
                            label: vs.name,
                            sublabel: vs.vendor?.businessName,
                          }))}
                        />
                        <input
                          value={item.description}
                          onChange={(e) => updateItem(idx, { description: e.target.value })}
                          placeholder="Descripción para el cliente..."
                          className="w-full rounded-lg border border-white/10 bg-slate-800 px-2 py-1 text-sm text-slate-200 placeholder-slate-500 outline-none focus:border-indigo-500"
                        />
                        {item.vendorName && (
                          <div className="flex items-center gap-1.5 rounded-md bg-indigo-500/10 px-2 py-1 text-xs text-indigo-300">
                            <Handshake size={11} />
                            <span>Servicio de: <strong>{item.vendorName}</strong></span>
                          </div>
                        )}
                      </div>
                    ) : isOwnServiceItem ? (
                      <div className="space-y-1.5">
                        <SearchSelect
                          value={item.ownServiceId ?? ''}
                          onChange={(id) => updateItem(idx, { ownServiceId: id })}
                          placeholder="Seleccionar servicio del catálogo..."
                          options={ownServices.map((s) => ({
                            id: s.id,
                            label: s.name,
                            sublabel: CATEGORY_LABELS[s.category] ?? s.category,
                          }))}
                        />
                        <input
                          value={item.description}
                          onChange={(e) => updateItem(idx, { description: e.target.value })}
                          placeholder="Descripción para el cliente..."
                          className="w-full rounded-lg border border-white/10 bg-slate-800 px-2 py-1 text-sm text-slate-200 placeholder-slate-500 outline-none focus:border-indigo-500"
                        />
                      </div>
                    ) : item.type === 'SERVICE' ? (
                      <input
                        value={item.description}
                        onChange={(e) => updateItem(idx, { description: e.target.value })}
                        placeholder="Descripción del servicio..."
                        className="w-full rounded-lg border border-white/10 bg-slate-800 px-2 py-1 text-sm text-slate-200 placeholder-slate-500 outline-none focus:border-indigo-500"
                      />
                    ) : (
                      <SearchSelect
                        value={item.productId ?? ''}
                        onChange={(id) => updateItem(idx, { productId: id })}
                        placeholder="Seleccionar producto..."
                        options={products.map((p) => ({
                          id: p.id,
                          label: p.name,
                          sublabel: p.sku,
                        }))}
                      />
                    )}
                  </td>
                  <td className="py-2 pr-2 text-center align-top">
                    {readonly ? (
                      <span>{item.quantity}</span>
                    ) : (
                      <input
                        type="number"
                        min={1}
                        value={item.quantity}
                        onChange={(e) =>
                          updateItem(idx, { quantity: parseInt(e.target.value) || 1 })
                        }
                        className="w-16 rounded-lg border border-white/10 bg-slate-800 px-2 py-1 text-center text-sm text-slate-200 outline-none focus:border-indigo-500"
                      />
                    )}
                  </td>
                  <td className="py-2 pr-2 text-center align-top">
                    {item.type === 'RENTAL' ? (
                      readonly ? (
                        <span>{item.days ?? 1}</span>
                      ) : (
                        <input
                          type="number"
                          min={1}
                          value={item.days ?? 1}
                          onChange={(e) =>
                            updateItem(idx, { days: parseInt(e.target.value) || 1 })
                          }
                          className="w-14 rounded-lg border border-white/10 bg-slate-800 px-2 py-1 text-center text-sm text-slate-200 outline-none focus:border-indigo-500"
                        />
                      )
                    ) : (
                      <span className="text-slate-600">—</span>
                    )}
                  </td>
                  <td className="py-2 pr-2 text-right align-top">
                    {readonly ? (
                      <span>{formatCOP(item.unitPrice)}</span>
                    ) : (
                      <input
                        type="number"
                        min={0}
                        value={item.unitPrice}
                        onChange={(e) =>
                          updateItem(idx, { unitPrice: parseFloat(e.target.value) || 0 })
                        }
                        className="w-28 rounded-lg border border-white/10 bg-slate-800 px-2 py-1 text-right text-sm text-slate-200 outline-none focus:border-indigo-500"
                      />
                    )}
                  </td>
                  <td className="py-2 pr-2 text-center align-top">
                    {readonly ? (
                      <span>{item.discount}%</span>
                    ) : (
                      <input
                        type="number"
                        min={0}
                        max={100}
                        value={item.discount}
                        onChange={(e) =>
                          updateItem(idx, { discount: parseFloat(e.target.value) || 0 })
                        }
                        className="w-16 rounded-lg border border-white/10 bg-slate-800 px-2 py-1 text-center text-sm text-slate-200 outline-none focus:border-indigo-500"
                      />
                    )}
                  </td>
                  <td className="py-2 text-right font-medium text-white align-top">
                    {formatCOP(calcItemTotal(item))}
                  </td>
                  {!readonly && (
                    <td className="py-2 pl-2 align-top">
                      <button
                        onClick={() => removeItem(idx)}
                        className="text-slate-600 hover:text-red-400 opacity-0 group-hover:opacity-100 transition-opacity"
                      >
                        <Trash2 size={14} />
                      </button>
                    </td>
                  )}
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>

      {!readonly && (
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={addItem}
            className="flex items-center gap-2 rounded-xl border border-dashed border-white/20 px-4 py-2 text-sm text-slate-400 hover:border-indigo-500/50 hover:text-indigo-300 transition-colors"
          >
            <Plus size={14} />
            Agregar ítem
          </button>
          {ownServices.length > 0 && (
            <button
              type="button"
              onClick={addOwnServiceItem}
              className="flex items-center gap-2 rounded-xl border border-dashed border-emerald-500/30 px-4 py-2 text-sm text-emerald-400/70 hover:border-emerald-500/60 hover:text-emerald-300 transition-colors"
            >
              <Briefcase size={14} />
              Agregar servicio
            </button>
          )}
          {vendorServices.length > 0 && (
            <button
              type="button"
              onClick={addVendorItem}
              className="flex items-center gap-2 rounded-xl border border-dashed border-indigo-500/30 px-4 py-2 text-sm text-indigo-400/70 hover:border-indigo-500/60 hover:text-indigo-300 transition-colors"
            >
              <Handshake size={14} />
              Desde tercero
            </button>
          )}
        </div>
      )}

      <div className="flex justify-end">
        <div className="w-72 space-y-2 rounded-xl border border-white/10 bg-white/5 p-4">
          <div className="flex justify-between text-sm">
            <span className="text-slate-400">Subtotal</span>
            <span className="text-white">{formatCOP(subtotal)}</span>
          </div>
          <div className="flex items-center justify-between text-sm">
            <span className="text-slate-400">Descuento</span>
            {readonly ? (
              <span className="text-slate-300">
                {discountPercent}% = {formatCOP(discountAmt)}
              </span>
            ) : (
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  min={0}
                  max={100}
                  value={discountPercent}
                  onChange={(e) => onDiscountChange(parseFloat(e.target.value) || 0)}
                  className="w-16 rounded-lg border border-white/10 bg-slate-800 px-2 py-1 text-right text-sm text-slate-200 outline-none focus:border-indigo-500"
                />
                <span className="text-slate-500 text-xs">%</span>
                <span className="text-slate-300 text-xs">= {formatCOP(discountAmt)}</span>
              </div>
            )}
          </div>
          <div className="flex items-center justify-between text-sm">
            <span className="text-slate-400">IVA</span>
            {readonly ? (
              <span className="text-slate-300">
                {taxPercent}% = {formatCOP(taxAmt)}
              </span>
            ) : (
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  min={0}
                  value={taxPercent}
                  onChange={(e) => onTaxChange(parseFloat(e.target.value) || 0)}
                  className="w-16 rounded-lg border border-white/10 bg-slate-800 px-2 py-1 text-right text-sm text-slate-200 outline-none focus:border-indigo-500"
                />
                <span className="text-slate-500 text-xs">%</span>
                <span className="text-slate-300 text-xs">= {formatCOP(taxAmt)}</span>
              </div>
            )}
          </div>
          <div className="border-t border-white/10 pt-2 flex justify-between font-bold text-base">
            <span className="text-slate-200">Total</span>
            <span className="text-white">{formatCOP(total)}</span>
          </div>
        </div>
      </div>
    </div>
  )
}
