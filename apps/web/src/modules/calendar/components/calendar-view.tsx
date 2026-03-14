'use client';

import React, { useMemo } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import {
  startOfMonth, endOfMonth, startOfWeek, endOfWeek, addDays, addMonths, subMonths,
  format, isSameDay, isSameMonth, isWithinInterval, parseISO,
} from 'date-fns';
import { es } from 'date-fns/locale';
import type { CalendarEvent } from '@xenith/shared-types';
import { getEventColor } from './event-type-badge';

interface Props {
  events: CalendarEvent[];
  onDayClick?: (date: Date) => void;
  onEventClick?: (event: CalendarEvent) => void;
  currentMonth: Date;
  onMonthChange: (date: Date) => void;
}

const DAYS = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'];

export function CalendarView({ events, onDayClick, onEventClick, currentMonth, onMonthChange }: Props) {
  const weeks = useMemo(() => {
    const start = startOfWeek(startOfMonth(currentMonth), { weekStartsOn: 1 });
    const end = endOfWeek(endOfMonth(currentMonth), { weekStartsOn: 1 });
    const days: Date[] = [];
    let cur = start;
    while (cur <= end) {
      days.push(cur);
      cur = addDays(cur, 1);
    }
    const result: Date[][] = [];
    for (let i = 0; i < days.length; i += 7) result.push(days.slice(i, i + 7));
    return result;
  }, [currentMonth]);

  function getEventsForDay(day: Date) {
    return events.filter((ev) => {
      const start = parseISO(ev.startDate);
      const end = parseISO(ev.endDate);
      return isSameDay(day, start) || isSameDay(day, end) || isWithinInterval(day, { start, end });
    });
  }

  const today = new Date();

  return (
    <div className="rounded-xl border border-white/10 bg-white/5 overflow-hidden">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-white/10">
        <button onClick={() => onMonthChange(subMonths(currentMonth, 1))} className="rounded-lg p-1.5 text-slate-400 hover:bg-white/5">
          <ChevronLeft size={18} />
        </button>
        <h2 className="text-sm font-semibold capitalize text-white">
          {format(currentMonth, 'MMMM yyyy', { locale: es })}
        </h2>
        <button onClick={() => onMonthChange(addMonths(currentMonth, 1))} className="rounded-lg p-1.5 text-slate-400 hover:bg-white/5">
          <ChevronRight size={18} />
        </button>
      </div>

      {/* Day headers */}
      <div className="grid grid-cols-7 border-b border-white/10">
        {DAYS.map((d) => (
          <div key={d} className="py-2 text-center text-xs font-medium text-slate-400">{d}</div>
        ))}
      </div>

      {/* Weeks */}
      {weeks.map((week, wi) => (
        <div key={wi} className="grid grid-cols-7 border-b border-white/10 last:border-0">
          {week.map((day, di) => {
            const dayEvents = getEventsForDay(day);
            const isToday = isSameDay(day, today);
            const isCurrentMonth = isSameMonth(day, currentMonth);
            return (
              <div
                key={di}
                onClick={() => onDayClick?.(day)}
                className={`min-h-[80px] cursor-pointer border-r border-white/10 last:border-0 p-1.5 ${
                  isCurrentMonth ? 'bg-transparent' : 'bg-slate-900/40'
                } hover:bg-white/5`}
              >
                <div className={`mb-1 flex h-6 w-6 items-center justify-center rounded-full text-xs font-medium ${
                  isToday ? 'bg-indigo-600 text-white' : isCurrentMonth ? 'text-slate-200' : 'text-slate-600'
                }`}>
                  {format(day, 'd')}
                </div>
                <div className="space-y-0.5">
                  {dayEvents.slice(0, 3).map((ev) => (
                    <div
                      key={ev.id}
                      onClick={(e) => { e.stopPropagation(); onEventClick?.(ev); }}
                      className="truncate rounded px-1 py-0.5 text-xs text-white cursor-pointer hover:opacity-80"
                      style={{ backgroundColor: ev.color ?? getEventColor(ev.type) }}
                      title={ev.title}
                    >
                      {ev.title}
                    </div>
                  ))}
                  {dayEvents.length > 3 && (
                    <div className="text-xs text-slate-400 pl-1">+{dayEvents.length - 3} más</div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      ))}
    </div>
  );
}
