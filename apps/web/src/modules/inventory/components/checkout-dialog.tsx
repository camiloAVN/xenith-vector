'use client';

import { useState } from 'react';
import { X, Search, Package } from 'lucide-react';
import { Modal } from '@/components/ui/modal';
import { FormField } from '@/components/ui/form-field';
import { StockStatusBadge } from './stock-status-badge';
import { useSearchItemByQuery, useCheckOut } from '../hooks/use-stock-items';
import type { StockItem } from '@xenith/shared-types';

interface Props {
  open: boolean;
  onClose: () => void;
}

export function CheckoutDialog({ open, onClose }: Props) {
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState<StockItem[]>([]);
  const [eventReference, setEventReference] = useState('');
  const [notes, setNotes] = useState('');
  const [done, setDone] = useState(false);

  const { data: results, isLoading } = useSearchItemByQuery(query, 'AVAILABLE');
  const checkOut = useCheckOut();

  const available = (results?.data ?? []).filter(
    (item) => !selected.some((s) => s.id === item.id),
  );

  function addItem(item: StockItem) {
    setSelected((prev) => [...prev, item]);
    setQuery('');
  }

  function removeItem(id: string) {
    setSelected((prev) => prev.filter((i) => i.id !== id));
  }

  async function handleConfirm() {
    if (selected.length === 0) return;
    await checkOut.mutateAsync({
      itemIds: selected.map((i) => i.id),
      eventReference: eventReference || undefined,
      notes: notes || undefined,
    });
    setDone(true);
  }

  function handleClose() {
    setSelected([]);
    setQuery('');
    setEventReference('');
    setNotes('');
    setDone(false);
    onClose();
  }

  return (
    <Modal open={open} onClose={handleClose} title="Salida de Equipos" size="lg">
      {done ? (
        <div className="space-y-4 py-4 text-center">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-emerald-500/20">
            <Package size={28} className="text-emerald-400" />
          </div>
          <p className="text-lg font-semibold text-white">¡Salida confirmada!</p>
          <p className="text-sm text-slate-400">{selected.length} equipo(s) marcados como En Renta</p>
          <button onClick={handleClose} className="rounded-xl bg-indigo-600 px-6 py-2.5 text-sm font-medium text-white hover:bg-indigo-700">
            Cerrar
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {/* Búsqueda */}
          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-400">Buscar equipo (serial, código, nombre)</label>
            <div className="relative">
              <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                autoFocus
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="SM58-001 o Shure..."
                className="w-full rounded-xl border border-white/10 bg-white/5 py-2 pl-9 pr-4 text-sm text-slate-200 placeholder-slate-500 outline-none focus:border-indigo-500/50"
              />
            </div>
            {query.length >= 1 && (
              <div className="mt-1 max-h-48 overflow-y-auto rounded-xl border border-white/10 bg-slate-800">
                {isLoading && <p className="px-4 py-3 text-xs text-slate-400">Buscando...</p>}
                {!isLoading && available.length === 0 && (
                  <p className="px-4 py-3 text-xs text-slate-400">Sin resultados disponibles</p>
                )}
                {available.map((item) => (
                  <button
                    key={item.id}
                    onClick={() => addItem(item)}
                    className="flex w-full items-center gap-3 border-b border-white/5 px-4 py-2.5 text-left text-sm last:border-0 hover:bg-white/5"
                  >
                    <span className="flex-1">
                      <span className="font-medium text-white">{item.product?.name}</span>
                      <span className="ml-2 text-xs text-slate-400">{item.serialNumber ?? 'Sin serial'}</span>
                    </span>
                    <StockStatusBadge status={item.status} />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Lista seleccionados */}
          {selected.length > 0 && (
            <div>
              <p className="mb-2 text-xs font-medium text-slate-400">Equipos seleccionados ({selected.length})</p>
              <div className="max-h-40 space-y-1 overflow-y-auto">
                {selected.map((item) => (
                  <div key={item.id} className="flex items-center gap-3 rounded-xl border border-white/10 bg-white/5 px-3 py-2">
                    <div className="flex-1">
                      <p className="text-sm font-medium text-white">{item.product?.name}</p>
                      <p className="text-xs text-slate-400">
                        {item.serialNumber ?? 'Sin serial'} · {item.location?.name ?? 'Sin ubicación'}
                      </p>
                    </div>
                    <button onClick={() => removeItem(item.id)} className="text-slate-500 hover:text-red-400">
                      <X size={14} />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          <FormField
            label="Referencia de evento"
            value={eventReference}
            onChange={(e) => setEventReference(e.target.value)}
            placeholder="Boda Rodríguez - 15 Marzo"
          />
          <FormField
            as="textarea"
            label="Notas"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Observaciones adicionales..."
          />

          <div className="flex justify-end gap-3 pt-2">
            <button onClick={handleClose} className="rounded-xl border border-white/10 px-4 py-2 text-sm text-slate-300 hover:bg-white/5">
              Cancelar
            </button>
            <button
              onClick={handleConfirm}
              disabled={selected.length === 0 || checkOut.isPending}
              className="rounded-xl bg-orange-600 px-4 py-2 text-sm font-medium text-white hover:bg-orange-700 disabled:opacity-50"
            >
              {checkOut.isPending ? 'Procesando...' : `Confirmar Salida (${selected.length})`}
            </button>
          </div>
        </div>
      )}
    </Modal>
  );
}
