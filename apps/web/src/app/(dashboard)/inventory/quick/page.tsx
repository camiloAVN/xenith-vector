'use client';

import { useEffect, useRef, useState } from 'react';
import { CheckCircle2, X, LogOut, PackageCheck, Loader2 } from 'lucide-react';
import { useSearchItemByQuery, useCheckOut, useCheckIn } from '@/modules/inventory/hooks/use-stock-items';
import { StockStatusBadge } from '@/modules/inventory/components/stock-status-badge';
import { ModuleGate } from '@/components/module-gate';
import type { StockItem } from '@xenith/shared-types';

export default function QuickPage() {
  const [mode, setMode] = useState<'checkout' | 'checkin'>('checkout');
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState<StockItem[]>([]);
  const [done, setDone] = useState(false);
  const [error, setError] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  const requiredStatus = mode === 'checkout' ? 'AVAILABLE' : 'RENTED';
  const { data: results } = useSearchItemByQuery(query, requiredStatus);
  const checkOut = useCheckOut();
  const checkIn = useCheckIn();
  const isPending = checkOut.isPending || checkIn.isPending;

  useEffect(() => {
    inputRef.current?.focus();
  }, [mode]);

  // Auto-add when exact 1 result matches query closely
  useEffect(() => {
    const items = results?.data ?? [];
    if (query.length >= 2 && items.length === 1) {
      const item = items[0];
      if (!selected.some((s) => s.id === item.id)) {
        addItem(item);
      }
    }
  }, [results]);

  function addItem(item: StockItem) {
    if (selected.some((s) => s.id === item.id)) {
      setError(`El item ${item.serialNumber ?? item.id} ya está en la lista`);
      return;
    }
    setSelected((prev) => [...prev, item]);
    setQuery('');
    setError('');
    // vibración opcional
    if (navigator.vibrate) navigator.vibrate(50);
    inputRef.current?.focus();
  }

  function removeItem(id: string) {
    setSelected((prev) => prev.filter((i) => i.id !== id));
  }

  async function handleConfirm() {
    if (selected.length === 0) return;
    if (mode === 'checkout') {
      await checkOut.mutateAsync({ itemIds: selected.map((i) => i.id) });
    } else {
      await checkIn.mutateAsync({ itemIds: selected.map((i) => i.id) });
    }
    setDone(true);
  }

  function handleReset() {
    setSelected([]);
    setQuery('');
    setDone(false);
    setError('');
    setTimeout(() => inputRef.current?.focus(), 100);
  }

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      const items = results?.data ?? [];
      if (items.length === 1) {
        addItem(items[0]);
      } else if (items.length === 0) {
        setError('No se encontró ningún equipo disponible con ese código');
      }
    }
  };

  return (
    <ModuleGate moduleSlug="inventory">
      <div className="mx-auto max-w-lg space-y-6">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-white">Checkout Rápido</h1>
          <p className="mt-1 text-sm text-slate-400">Escanea o escribe el serial del equipo</p>
        </div>

        {/* Toggle modo */}
        <div className="flex rounded-2xl border border-white/10 bg-white/5 p-1.5">
          <button
            onClick={() => { setMode('checkout'); setSelected([]); setDone(false); }}
            className={`flex flex-1 items-center justify-center gap-2 rounded-xl py-3 text-base font-semibold transition-colors ${
              mode === 'checkout' ? 'bg-orange-600 text-white' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <LogOut size={18} />
            SALIDA
          </button>
          <button
            onClick={() => { setMode('checkin'); setSelected([]); setDone(false); }}
            className={`flex flex-1 items-center justify-center gap-2 rounded-xl py-3 text-base font-semibold transition-colors ${
              mode === 'checkin' ? 'bg-emerald-600 text-white' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <PackageCheck size={18} />
            ENTRADA
          </button>
        </div>

        {done ? (
          <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-8 text-center">
            <CheckCircle2 size={48} className="mx-auto mb-4 text-emerald-400" />
            <p className="text-xl font-bold text-white">
              {mode === 'checkout' ? '¡Salida registrada!' : '¡Entrada registrada!'}
            </p>
            <p className="mt-2 text-sm text-slate-400">{selected.length} equipo(s) procesados</p>
            <button
              onClick={handleReset}
              className="mt-6 rounded-xl bg-indigo-600 px-6 py-3 text-sm font-semibold text-white hover:bg-indigo-700"
            >
              Nueva operación
            </button>
          </div>
        ) : (
          <>
            {/* Input grande */}
            <div>
              <input
                ref={inputRef}
                type="text"
                value={query}
                onChange={(e) => { setQuery(e.target.value); setError(''); }}
                onKeyDown={handleKeyDown}
                placeholder="Serial, barcode o nombre del equipo..."
                className="w-full rounded-2xl border-2 border-white/10 bg-white/5 px-5 py-4 text-lg text-white placeholder-slate-500 outline-none focus:border-indigo-500"
                autoComplete="off"
              />
              {error && <p className="mt-2 text-sm text-red-400">{error}</p>}
              {/* Resultados */}
              {query.length >= 1 && (results?.data ?? []).length > 1 && (
                <div className="mt-2 overflow-hidden rounded-xl border border-white/10 bg-slate-800">
                  {(results?.data ?? []).slice(0, 5).map((item) => (
                    <button
                      key={item.id}
                      onClick={() => addItem(item)}
                      className="flex w-full items-center gap-3 border-b border-white/5 px-4 py-3 text-left hover:bg-white/5 last:border-0"
                    >
                      <span className="flex-1">
                        <span className="font-medium text-white">{item.product?.name}</span>
                        <span className="ml-2 text-sm text-slate-400">{item.serialNumber}</span>
                      </span>
                      <StockStatusBadge status={item.status} />
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Lista seleccionados */}
            {selected.length > 0 && (
              <div className="space-y-2">
                <p className="text-sm font-medium text-slate-400">
                  {selected.length} equipo(s) en lista:
                </p>
                {selected.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center gap-3 rounded-xl border border-white/10 bg-white/5 px-4 py-3"
                  >
                    <CheckCircle2 size={18} className="flex-shrink-0 text-emerald-400" />
                    <div className="flex-1">
                      <p className="text-sm font-semibold text-white">{item.product?.name}</p>
                      <p className="text-xs text-slate-400">{item.serialNumber ?? 'Sin serial'}</p>
                    </div>
                    <button onClick={() => removeItem(item.id)} className="text-slate-500 hover:text-red-400">
                      <X size={16} />
                    </button>
                  </div>
                ))}

                {/* Botón confirmar */}
                <button
                  onClick={handleConfirm}
                  disabled={isPending}
                  className={`flex w-full items-center justify-center gap-2 rounded-2xl py-4 text-base font-bold text-white transition-colors disabled:opacity-60 ${
                    mode === 'checkout' ? 'bg-orange-600 hover:bg-orange-700' : 'bg-emerald-600 hover:bg-emerald-700'
                  }`}
                >
                  {isPending ? (
                    <><Loader2 size={18} className="animate-spin" /> Procesando...</>
                  ) : (
                    <>{mode === 'checkout' ? <LogOut size={18} /> : <PackageCheck size={18} />}
                    Confirmar {mode === 'checkout' ? 'Salida' : 'Entrada'} ({selected.length})</>
                  )}
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </ModuleGate>
  );
}
