'use client';
import { format, subDays, startOfMonth, endOfMonth, startOfYear } from 'date-fns';

interface DateRange {
  from: string;
  to: string;
}

interface Props {
  value: DateRange;
  onChange: (range: DateRange) => void;
}

function today() {
  return format(new Date(), 'yyyy-MM-dd');
}

function startOfCurrentQuarter(): Date {
  const now = new Date();
  const month = now.getMonth();
  const quarterStartMonth = month - (month % 3);
  return new Date(now.getFullYear(), quarterStartMonth, 1);
}

function endOfCurrentQuarter(): Date {
  const now = new Date();
  const month = now.getMonth();
  const quarterEndMonth = month - (month % 3) + 2;
  const lastDay = new Date(now.getFullYear(), quarterEndMonth + 1, 0);
  return lastDay;
}

const PRESETS = [
  {
    label: 'Últimos 7 días',
    fn: () => ({ from: format(subDays(new Date(), 7), 'yyyy-MM-dd'), to: today() }),
  },
  {
    label: 'Últimos 30 días',
    fn: () => ({ from: format(subDays(new Date(), 30), 'yyyy-MM-dd'), to: today() }),
  },
  {
    label: 'Este mes',
    fn: () => ({
      from: format(startOfMonth(new Date()), 'yyyy-MM-dd'),
      to: format(endOfMonth(new Date()), 'yyyy-MM-dd'),
    }),
  },
  {
    label: 'Este trimestre',
    fn: () => ({
      from: format(startOfCurrentQuarter(), 'yyyy-MM-dd'),
      to: format(endOfCurrentQuarter(), 'yyyy-MM-dd'),
    }),
  },
  {
    label: 'Este año',
    fn: () => ({ from: format(startOfYear(new Date()), 'yyyy-MM-dd'), to: today() }),
  },
];

export function DateRangePicker({ value, onChange }: Props) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <div className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/5 px-3 py-1.5">
        <input
          type="date"
          value={value.from}
          onChange={(e) => onChange({ ...value, from: e.target.value })}
          className="bg-transparent text-sm text-white [color-scheme:dark]"
        />
        <span className="text-slate-500">—</span>
        <input
          type="date"
          value={value.to}
          onChange={(e) => onChange({ ...value, to: e.target.value })}
          className="bg-transparent text-sm text-white [color-scheme:dark]"
        />
      </div>
      <div className="flex flex-wrap gap-1">
        {PRESETS.map((p) => (
          <button
            key={p.label}
            onClick={() => onChange(p.fn())}
            className="rounded-lg bg-white/5 px-2 py-1 text-xs text-slate-400 hover:bg-white/10 hover:text-white"
          >
            {p.label}
          </button>
        ))}
      </div>
    </div>
  );
}
