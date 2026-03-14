'use client';

import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { ArrowLeft, Edit, X, Check, Package, CheckSquare, Plus } from 'lucide-react';
import { ModuleGate } from '@/components/module-gate';
import { EventTypeBadge, EventStatusBadge } from '@/modules/calendar/components/event-type-badge';
import { useEvent, useCancelEvent, useUpdateEventStatus } from '@/modules/calendar/hooks/use-events';
import { useEventEquipment, useCheckOutEquipment, useReturnEquipment } from '@/modules/calendar/hooks/use-event-equipment';
import { useAuth } from '@/providers/auth-provider';
import { hasModule } from '@/lib/module-loader';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';

export default function EventDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { user } = useAuth();
  const { data: event } = useEvent(id);
  const { data: equipmentRaw } = useEventEquipment(id);
  const equipment = (equipmentRaw as any[]) ?? [];
  const cancelEvent = useCancelEvent();
  const updateStatus = useUpdateEventStatus(id);
  const checkOut = useCheckOutEquipment(id);
  const returnEquip = useReturnEquipment(id);
  const hasInventory = hasModule(user?.modules ?? [], 'inventory');
  const hasTasks = hasModule(user?.modules ?? [], 'tasks');

  if (!event) return <div className="text-slate-400">Cargando...</div>;

  const dateRow = (label: string, date: string | null | undefined) =>
    date ? (
      <div className="flex justify-between text-sm py-1.5 border-b border-white/5">
        <span className="text-slate-400">{label}</span>
        <span className="text-white">{format(new Date(date), 'PPP p', { locale: es })}</span>
      </div>
    ) : null;

  return (
    <ModuleGate moduleSlug="calendar">
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-wrap items-start gap-3">
          <button onClick={() => router.back()} className="rounded-xl p-1.5 text-slate-400 hover:bg-white/5"><ArrowLeft size={18} /></button>
          <div className="flex-1 min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-2xl font-bold text-white">{event.title}</h1>
              <EventTypeBadge type={event.type} />
              <EventStatusBadge status={event.status} />
            </div>
            {event.description && <p className="mt-1 text-sm text-slate-400">{event.description}</p>}
          </div>
          <div className="flex gap-2">
            <Link href={`/calendar/${id}/edit`} className="flex items-center gap-1 rounded-xl border border-white/10 px-3 py-2 text-sm text-slate-300 hover:bg-white/5">
              <Edit size={14} /> Editar
            </Link>
            {event.status !== 'CANCELLED' && event.status !== 'COMPLETED' && (
              <>
                <button onClick={() => updateStatus.mutate('COMPLETED')} className="flex items-center gap-1 rounded-xl bg-green-600 px-3 py-2 text-sm text-white hover:bg-green-700">
                  <Check size={14} /> Completar
                </button>
                <button onClick={() => cancelEvent.mutate(id)} className="flex items-center gap-1 rounded-xl bg-red-600/20 px-3 py-2 text-sm text-red-300 hover:bg-red-600/30">
                  <X size={14} /> Cancelar
                </button>
              </>
            )}
          </div>
        </div>

        <div className="grid gap-6 lg:grid-cols-2">
          {/* Info */}
          <div className="space-y-4">
            <div className="rounded-xl border border-white/10 bg-white/5 p-4">
              <h3 className="mb-3 text-sm font-semibold text-white">Fechas</h3>
              {dateRow('Montaje', event.setupDate)}
              {dateRow('Inicio', event.startDate)}
              {dateRow('Fin', event.endDate)}
              {dateRow('Desmontaje', event.teardownDate)}
            </div>

            <div className="rounded-xl border border-white/10 bg-white/5 p-4">
              <h3 className="mb-3 text-sm font-semibold text-white">Detalles</h3>
              <div className="space-y-2">
                {event.location && (
                  <div className="flex justify-between text-sm">
                    <span className="text-slate-400">Lugar</span>
                    <span className="text-white">{event.location}</span>
                  </div>
                )}
                {event.address && (
                  <div className="flex justify-between text-sm">
                    <span className="text-slate-400">Dirección</span>
                    <span className="text-white text-right">{event.address}</span>
                  </div>
                )}
                {event.contact && (
                  <div className="flex justify-between text-sm">
                    <span className="text-slate-400">Cliente</span>
                    <Link href={`/contacts/${event.contactId}`} className="text-indigo-400 hover:text-indigo-300">
                      {event.contact.firstName} {event.contact.lastName}
                    </Link>
                  </div>
                )}
                {event.assignedTo && (
                  <div className="flex justify-between text-sm">
                    <span className="text-slate-400">Responsable</span>
                    <span className="text-white">{event.assignedTo.firstName} {event.assignedTo.lastName}</span>
                  </div>
                )}
                {event.budget && (
                  <div className="flex justify-between text-sm">
                    <span className="text-slate-400">Presupuesto</span>
                    <span className="text-white">${Number(event.budget).toLocaleString('es-CO')}</span>
                  </div>
                )}
                {event.notes && (
                  <div className="pt-2">
                    <p className="text-xs text-slate-400 mb-1">Notas</p>
                    <p className="text-sm text-slate-200">{event.notes}</p>
                  </div>
                )}
              </div>
            </div>
          </div>

          <div className="space-y-4">
            {/* Equipment section */}
            {hasInventory && (
              <div className="rounded-xl border border-white/10 bg-white/5 p-4">
                <div className="flex items-center justify-between mb-3">
                  <h3 className="flex items-center gap-2 text-sm font-semibold text-white"><Package size={15} /> Equipos</h3>
                  <div className="flex gap-2">
                    <button onClick={() => checkOut.mutate()} className="rounded-lg bg-yellow-600/20 px-2 py-1 text-xs text-yellow-300 hover:bg-yellow-600/30">Checkout</button>
                    <button onClick={() => returnEquip.mutate()} className="rounded-lg bg-green-600/20 px-2 py-1 text-xs text-green-300 hover:bg-green-600/30">Retorno</button>
                  </div>
                </div>
                {equipment.length === 0 ? (
                  <p className="text-sm text-slate-400">No hay equipos asignados.</p>
                ) : (
                  <div className="space-y-2">
                    {(equipment as any[]).map((eq) => (
                      <div key={eq.id} className="flex items-center justify-between text-sm">
                        <span className="text-slate-200">{eq.stockItem?.product?.name} — {eq.stockItem?.serialNumber}</span>
                        <span className={`text-xs ${eq.returnedAt ? 'text-green-400' : eq.checkedOutAt ? 'text-yellow-400' : 'text-slate-400'}`}>
                          {eq.returnedAt ? 'Retornado' : eq.checkedOutAt ? 'En uso' : 'Asignado'}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Tasks section */}
            {hasTasks && (
              <div className="rounded-xl border border-white/10 bg-white/5 p-4">
                <div className="flex items-center justify-between mb-3">
                  <h3 className="flex items-center gap-2 text-sm font-semibold text-white"><CheckSquare size={15} /> Tareas</h3>
                </div>
                {(event as any).boards && (event as any).boards.length > 0 ? (
                  <div className="space-y-2">
                    {(event as any).boards.map((board: any) => (
                      <div key={board.id} className="flex items-center justify-between text-sm">
                        <span className="text-slate-200">{board.name}</span>
                        <Link href={`/tasks/${board.id}`} className="text-indigo-400 hover:text-indigo-300 text-xs">Ver tablero →</Link>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div>
                    <p className="text-sm text-slate-400 mb-2">No hay tablero de tareas para este evento.</p>
                    <Link href={`/tasks/new?eventId=${id}`} className="flex items-center gap-1 text-xs text-indigo-400 hover:text-indigo-300">
                      <Plus size={12} /> Crear tablero
                    </Link>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </ModuleGate>
  );
}
