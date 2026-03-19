'use client';

import { use, useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowLeft, Download, Copy, Send, CheckCircle, XCircle, Receipt } from 'lucide-react';
import {
  useQuote,
  usePatchQuote,
  useSendQuote,
  useAcceptQuote,
  useRejectQuote,
  useDuplicateQuote,
} from '@/modules/quotes/hooks/use-quotes';
import {
  useAddQuoteItem,
  useUpdateQuoteItem,
  useRemoveQuoteItem,
} from '@/modules/quotes/hooks/use-quote-items';
import { useCreateInvoiceFromQuote } from '@/modules/quotes/hooks/use-invoices';
import { QuoteStatusBadge } from '@/modules/quotes/components/quote-status-badge';
import { QuoteItemEditor } from '@/modules/quotes/components/quote-item-editor';
import type { QuoteItemLocal } from '@/modules/quotes/components/quote-item-editor';
import { FormField } from '@/components/ui/form-field';
import { Modal } from '@/components/ui/modal';
import { ModuleGate } from '@/components/module-gate';
import { useContacts } from '@/modules/crm/hooks/use-contacts';
import { useProducts } from '@/modules/inventory/hooks/use-products';
import { useAuth } from '@/providers/auth-provider';
import { useToast } from '@/providers/toast-provider';
import { hasModule } from '@/lib/module-loader';
import { apiGet } from '@/lib/api-client';
import type { QuoteItem, VendorService, Service } from '@xenith/shared-types';

const BASE_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3001';

function toLocal(item: QuoteItem): QuoteItemLocal {
  return {
    id: item.id,
    type: item.type as 'RENTAL' | 'SERVICE' | 'SALE',
    productId: item.productId ?? undefined,
    vendorServiceId: item.vendorServiceId ?? undefined,
    vendorId: item.vendorId ?? undefined,
    vendorName: item.vendor?.businessName ?? undefined,
    description: item.description,
    quantity: item.quantity,
    days: item.days ?? undefined,
    unitPrice: Number(item.unitPrice),
    discount: Number(item.discount),
  };
}

export default function QuoteDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const router = useRouter();
  const { user } = useAuth();
  const { toast } = useToast();
  const hasInventory = hasModule(user?.modules ?? [], 'inventory');

  const { data: quote, isLoading } = useQuote(id);
  const { data: contactsData } = useContacts({ page: 1 });
  const { data: productsData } = useProducts({ isActive: 'true', pageSize: 100 });
  const contacts = (contactsData?.data ?? []) as Array<{
    id: string;
    firstName: string;
    lastName: string;
  }>;
  const products = (productsData?.data ?? []) as Array<{
    id: string;
    name: string;
    sku: string;
    dailyRentalPrice: number | null;
    stock?: { available: number };
  }>;

  const hasTerceros = hasModule(user?.modules ?? [], 'terceros');
  const [vendorServices, setVendorServices] = useState<VendorService[]>([]);
  useEffect(() => {
    if (!hasTerceros) return;
    apiGet<VendorService[]>('/vendors/services')
      .then(setVendorServices)
      .catch(() => undefined);
  }, [hasTerceros]);

  const hasServicios = hasModule(user?.modules ?? [], 'servicios');
  const [ownServices, setOwnServices] = useState<Service[]>([]);
  useEffect(() => {
    if (!hasServicios) return;
    apiGet<{ data: Service[] }>('/services?isActive=true&pageSize=100')
      .then((res) => setOwnServices(res.data))
      .catch(() => undefined);
  }, [hasServicios]);

  const patchQuote = usePatchQuote(id);
  const sendQuote = useSendQuote();
  const acceptQuote = useAcceptQuote();
  const rejectQuote = useRejectQuote();
  const duplicateQuote = useDuplicateQuote();
  const createInvoice = useCreateInvoiceFromQuote();
  const addItem = useAddQuoteItem(id);
  const updateItem = useUpdateQuoteItem(id);
  const removeItem = useRemoveQuoteItem(id);

  const [localItems, setLocalItems] = useState<QuoteItemLocal[]>([]);
  const [discountPercent, setDiscountPercent] = useState(0);
  const [taxPercent, setTaxPercent] = useState(19);
  const [form, setForm] = useState({
    contactId: '',
    title: '',
    eventDate: '',
    eventLocation: '',
    validUntil: '',
    notes: '',
    internalNotes: '',
  });
  const [rejectOpen, setRejectOpen] = useState(false);
  const [rejectReason, setRejectReason] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!quote) return;
    setLocalItems((quote.items ?? []).map(toLocal));
    setDiscountPercent(Number(quote.discountPercent));
    setTaxPercent(Number(quote.taxPercent));
    setForm({
      contactId: quote.contactId,
      title: quote.title,
      eventDate: quote.eventDate ? quote.eventDate.split('T')[0] : '',
      eventLocation: quote.eventLocation ?? '',
      validUntil: quote.validUntil ? quote.validUntil.split('T')[0] : '',
      notes: quote.notes ?? '',
      internalNotes: quote.internalNotes ?? '',
    });
  }, [quote?.id]);

  const isDraft = quote?.status === 'DRAFT';
  const isRejected = quote?.status === 'REJECTED';
  const isEditable = isDraft || isRejected;
  const isSent = quote?.status === 'SENT' || quote?.status === 'VIEWED';
  const isAccepted = quote?.status === 'ACCEPTED';

  async function handleSave() {
    if (!isEditable) return;
    setSaving(true);
    try {
      await patchQuote.mutateAsync({
        ...form,
        contactId: form.contactId,
        eventDate: form.eventDate || undefined,
        validUntil: form.validUntil || undefined,
        discountPercent,
        taxPercent,
      });
      const existingIds = (quote?.items ?? []).map((i) => i.id);
      const localIds = localItems.filter((i) => i.id).map((i) => i.id);
      let removed = 0, added = 0, updated = 0;
      for (const existId of existingIds) {
        if (!localIds.includes(existId)) {
          await removeItem.mutateAsync(existId!);
          removed++;
        }
      }
      for (const item of localItems) {
        // eslint-disable-next-line @typescript-eslint/no-unused-vars
        const { vendorName: _vn, ownServiceId: _sid, ...payload } = item;
        if (!item.id) {
          await addItem.mutateAsync(payload);
          added++;
        } else {
          await updateItem.mutateAsync({ itemId: item.id, ...payload });
          updated++;
        }
      }
      const parts: string[] = [];
      if (added > 0) parts.push(`${added} ítem${added > 1 ? 's' : ''} agregado${added > 1 ? 's' : ''}`);
      if (updated > 0) parts.push(`${updated} ítem${updated > 1 ? 's' : ''} actualizado${updated > 1 ? 's' : ''}`);
      if (removed > 0) parts.push(`${removed} ítem${removed > 1 ? 's' : ''} eliminado${removed > 1 ? 's' : ''}`);
      toast.success('Cotización guardada', parts.length ? { description: parts.join(', ') } : undefined);
    } finally {
      setSaving(false);
    }
  }

  async function handleDownloadPdf() {
    if (!quote) return;
    const token = typeof window !== 'undefined' ? localStorage.getItem('access-token') : null;
    const res = await fetch(`${BASE_URL}/api/quotes/${id}/pdf`, {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    });
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${quote.number}.pdf`;
    a.click();
    URL.revokeObjectURL(url);
  }

  async function handleCreateInvoice() {
    const inv = await createInvoice.mutateAsync(id);
    router.push(`/invoices/${inv.id}`);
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
  if (!quote) {
    return <div className="p-8 text-center text-slate-400">Cotización no encontrada</div>;
  }

  return (
    <ModuleGate moduleSlug="quotes">
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-wrap items-start gap-4">
          <Link
            href="/quotes"
            className="mt-1 rounded-lg p-2 text-slate-400 hover:bg-white/5 hover:text-white"
          >
            <ArrowLeft size={18} />
          </Link>
          <div className="flex-1">
            <div className="flex items-center gap-3">
              <span className="font-mono text-xl font-bold text-indigo-300">{quote.number}</span>
              <QuoteStatusBadge status={quote.status} />
            </div>
            <p className="mt-0.5 text-sm text-slate-400">{quote.title}</p>
          </div>
          <div className="flex flex-wrap gap-2">
            {isEditable && (
              <>
                <button
                  onClick={handleSave}
                  disabled={saving}
                  className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-60"
                >
                  {saving ? 'Guardando...' : isRejected ? 'Guardar como Borrador' : 'Guardar'}
                </button>
                {isDraft && (
                  <button
                    onClick={() => sendQuote.mutate(id)}
                    className="flex items-center gap-2 rounded-xl border border-blue-500/30 bg-blue-500/10 px-4 py-2 text-sm text-blue-400 hover:bg-blue-500/20"
                  >
                    <Send size={14} /> Enviar
                  </button>
                )}
              </>
            )}
            {isSent && (
              <>
                <button
                  onClick={() => acceptQuote.mutate(id)}
                  className="flex items-center gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-2 text-sm text-emerald-400 hover:bg-emerald-500/20"
                >
                  <CheckCircle size={14} /> Aceptar
                </button>
                <button
                  onClick={() => setRejectOpen(true)}
                  className="flex items-center gap-2 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-2 text-sm text-red-400 hover:bg-red-500/20"
                >
                  <XCircle size={14} /> Rechazar
                </button>
              </>
            )}
            {isAccepted && (
              <button
                onClick={handleCreateInvoice}
                disabled={createInvoice.isPending}
                className="flex items-center gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-2 text-sm text-emerald-400 hover:bg-emerald-500/20"
              >
                <Receipt size={14} /> Crear Factura
              </button>
            )}
            <button
              onClick={() => duplicateQuote.mutate(id)}
              className="flex items-center gap-2 rounded-xl border border-white/10 px-4 py-2 text-sm text-slate-400 hover:bg-white/5"
            >
              <Copy size={14} /> Duplicar
            </button>
            <button
              onClick={handleDownloadPdf}
              className="flex items-center gap-2 rounded-xl border border-white/10 px-4 py-2 text-sm text-slate-400 hover:bg-white/5"
            >
              <Download size={14} /> PDF
            </button>
          </div>
        </div>

        {/* General info */}
        <div className="rounded-xl border border-white/10 bg-white/5 p-6">
          <h2 className="mb-4 text-sm font-semibold text-slate-300">Información General</h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {isEditable ? (
              <>
                <FormField
                  as="select"
                  label="Cliente *"
                  value={form.contactId}
                  onChange={(e) => setForm((f) => ({ ...f, contactId: e.target.value }))}
                >
                  <option value="">Seleccionar...</option>
                  {contacts.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.firstName} {c.lastName}
                    </option>
                  ))}
                </FormField>
                <FormField
                  label="Título *"
                  value={form.title}
                  onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
                />
                <FormField
                  label="Fecha del evento"
                  type="date"
                  value={form.eventDate}
                  onChange={(e) => setForm((f) => ({ ...f, eventDate: e.target.value }))}
                />
                <FormField
                  label="Ubicación del evento"
                  value={form.eventLocation}
                  onChange={(e) => setForm((f) => ({ ...f, eventLocation: e.target.value }))}
                />
                <FormField
                  label="Válida hasta"
                  type="date"
                  value={form.validUntil}
                  onChange={(e) => setForm((f) => ({ ...f, validUntil: e.target.value }))}
                />
                <div className="sm:col-span-2">
                  <FormField
                    as="textarea"
                    label="Notas para el cliente"
                    value={form.notes}
                    onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))}
                  />
                </div>
                <div className="sm:col-span-2">
                  <FormField
                    as="textarea"
                    label="Notas internas (no visibles en PDF)"
                    value={form.internalNotes}
                    onChange={(e) => setForm((f) => ({ ...f, internalNotes: e.target.value }))}
                  />
                </div>
              </>
            ) : (
              <div className="sm:col-span-2 grid grid-cols-2 gap-x-8 gap-y-2 text-sm">
                <div>
                  <span className="text-slate-400">Cliente: </span>
                  <span className="text-white">
                    {quote.contact
                      ? `${(quote.contact as { firstName: string; lastName: string }).firstName} ${(quote.contact as { firstName: string; lastName: string }).lastName}`
                      : '—'}
                  </span>
                </div>
                {quote.eventDate && (
                  <div>
                    <span className="text-slate-400">Evento: </span>
                    <span className="text-white">
                      {new Date(quote.eventDate).toLocaleDateString('es-CO')}
                    </span>
                  </div>
                )}
                {quote.eventLocation && (
                  <div>
                    <span className="text-slate-400">Lugar: </span>
                    <span className="text-white">{quote.eventLocation}</span>
                  </div>
                )}
                {quote.validUntil && (
                  <div>
                    <span className="text-slate-400">Válida hasta: </span>
                    <span className="text-white">
                      {new Date(quote.validUntil).toLocaleDateString('es-CO')}
                    </span>
                  </div>
                )}
                {quote.notes && (
                  <div className="col-span-2">
                    <span className="text-slate-400">Notas: </span>
                    <span className="text-white">{quote.notes}</span>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Items */}
        <div className="rounded-xl border border-white/10 bg-white/5 p-6">
          <h2 className="mb-4 text-sm font-semibold text-slate-300">Ítems de la Cotización</h2>
          <QuoteItemEditor
            items={localItems}
            products={hasInventory ? products : []}
            vendorServices={hasTerceros ? vendorServices : []}
            ownServices={hasServicios ? ownServices : []}
            discountPercent={discountPercent}
            taxPercent={taxPercent}
            onItemsChange={setLocalItems}
            onDiscountChange={setDiscountPercent}
            onTaxChange={setTaxPercent}
            readonly={!isEditable}
          />
        </div>
      </div>

      <Modal open={rejectOpen} onClose={() => setRejectOpen(false)} title="Rechazar Cotización">
        <div className="space-y-4">
          <FormField
            as="textarea"
            label="Motivo de rechazo (opcional)"
            value={rejectReason}
            onChange={(e) => setRejectReason(e.target.value)}
          />
          <div className="flex justify-end gap-3">
            <button
              onClick={() => setRejectOpen(false)}
              className="rounded-xl border border-white/10 px-4 py-2 text-sm text-slate-300 hover:bg-white/5"
            >
              Cancelar
            </button>
            <button
              onClick={async () => {
                await rejectQuote.mutateAsync({ id, reason: rejectReason });
                setRejectOpen(false);
              }}
              className="rounded-xl bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700"
            >
              Rechazar
            </button>
          </div>
        </div>
      </Modal>
    </ModuleGate>
  );
}
