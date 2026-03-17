'use client';

interface Props {
  title: string;
  value: string | number;
  description?: string;
  trend?: number;
  icon?: React.ReactNode;
}

export function StatCardLarge({ title, value, description, trend, icon }: Props) {
  return (
    <div className="rounded-xl border border-white/10 bg-white/5 p-5">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm text-slate-400">{title}</p>
          <p className="mt-1 text-2xl font-bold text-white">{value}</p>
          {description && <p className="mt-0.5 text-xs text-slate-500">{description}</p>}
        </div>
        {icon && (
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-500/15 text-indigo-400">
            {icon}
          </div>
        )}
      </div>
      {trend !== undefined && (
        <div className={`mt-2 flex items-center gap-1 text-xs ${trend >= 0 ? 'text-green-400' : 'text-red-400'}`}>
          <span>
            {trend >= 0 ? '↑' : '↓'}
            {Math.abs(trend)}%
          </span>
        </div>
      )}
    </div>
  );
}
