'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Plus, List, CalendarDays } from 'lucide-react';
import { ModuleGate } from '@/components/module-gate';
import { CalendarView } from '@/modules/calendar/components/calendar-view';
import { EventTypeBadge, EventStatusBadge } from '@/modules/calendar/components/event-type-badge';
import { useCalendarEvents, useUpcomingEvents } from '@/modules/calendar/hooks/use-events';
import { startOfMonth, endOfMonth, format } from 'date-fns';
import { es } from 'date-fns/locale';
import type { CalendarEvent } from '@xenith/shared-types';

export default function CalendarPage() {
  const router = useRouter();
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [view, setView] = useState<'month' | 'list'>('month');

  const start = format(startOfMonth(currentMonth), 'yyyy-MM-dd');
  const end = format(endOfMonth(currentMonth), 'yyyy-MM-dd');
  const { data: events = [] } = useCalendarEvents(start, end);
  const { data: upcoming = [] } = useUpcomingEvents(5);

  function handleEventClick(ev: CalendarEvent) {
    router.push(`/calendar/${ev.id}`);
  }

  function handleDayClick(date: Date) {
    const formatted = format(date, 'yyyy-MM-dd');
    router.push(`/calendar/new?date=${formatted}`);
  }

  return (
    <ModuleGate moduleSlug="calendar">
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="text-2xl font-bold text-white">Calendario</h1>
          <div className="flex items-center gap-2">
            <div className="flex gap-1 rounded-xl bg-white/5 p-1">
              <button onClick={() => setView('month')} className={`rounded-lg px-3 py-1.5 text-sm ${view === 'month' ? 'bg-indigo-600 text-white' : 'text-slate-400'}`}>
                <CalendarDays size={14} />
              </button>
              <button onClick={() => setView('list')} className={`rounded-lg px-3 py-1.5 text-sm ${view === 'list' ? 'bg-indigo-600 text-white' : 'text-slate-400'}`}>
                <List size={14} />
              </button>
            </div>
            <button onClick={() => router.push('/calendar/new')} className="flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700">
              <Plus size={15} /> Nuevo Evento
            </button>
          </div>
        </div>

        <div className="grid gap-6 lg:grid-cols-4">
          <div className="lg:col-span-3">
            {view === 'month' ? (
              <CalendarView
                events={events}
                currentMonth={currentMonth}
                onMonthChange={setCurrentMonth}
                onEventClick={handleEventClick}
                onDayClick={handleDayClick}
              />
            ) : (
              <div className="space-y-2">
                {events.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-white/10 p-12 text-center text-slate-400">
                    No hay eventos este mes.
                  </div>
                ) : (
                  events.map((ev) => (
                    <div key={ev.id} onClick={() => router.push(`/calendar/${ev.id}`)} className="flex items-center justify-between rounded-xl border border-white/10 bg-white/5 p-4 cursor-pointer hover:bg-white/8">
                      <div className="flex items-center gap-3">
                        <div className="h-3 w-3 rounded-full" style={{ backgroundColor: ev.color ?? '#64748B' }} />
                        <div>
                          <p className="font-medium text-white">{ev.title}</p>
                          <p className="text-xs text-slate-400">{format(new Date(ev.startDate), 'PPP p', { locale: es })}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <EventTypeBadge type={ev.type} />
                        <EventStatusBadge status={ev.status} />
                      </div>
                    </div>
                  ))
                )}
              </div>
            )}
          </div>

          <div className="space-y-4">
            <h2 className="text-sm font-semibold text-slate-300">Próximos Eventos</h2>
            {upcoming.length === 0 ? (
              <p className="text-sm text-slate-500">Sin eventos próximos</p>
            ) : (
              upcoming.map((ev) => (
                <div key={ev.id} onClick={() => router.push(`/calendar/${ev.id}`)} className="cursor-pointer rounded-xl border border-white/10 bg-white/5 p-3 hover:bg-white/8">
                  <div className="flex items-start gap-2">
                    <div className="mt-1 h-2 w-2 flex-shrink-0 rounded-full" style={{ backgroundColor: ev.color ?? '#64748B' }} />
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-white">{ev.title}</p>
                      <p className="text-xs text-slate-400">{format(new Date(ev.startDate), 'd MMM, HH:mm', { locale: es })}</p>
                      <div className="mt-1"><EventTypeBadge type={ev.type} /></div>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </ModuleGate>
  );
}
