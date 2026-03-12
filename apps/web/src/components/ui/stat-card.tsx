import type { ReactNode } from 'react';
import { TrendingUp, TrendingDown } from 'lucide-react';

interface StatCardProps {
  title: string;
  value: string | number;
  icon?: ReactNode;
  trend?: number;
  description?: string;
  className?: string;
}

export function StatCard({ title, value, icon, trend, description, className = '' }: StatCardProps) {
  return (
    <div className={`rounded-xl border border-white/10 bg-white/5 p-5 ${className}`}>
      <div className="flex items-start justify-between">
        <div className="flex-1">
          <p className="text-xs font-medium tracking-wider text-slate-400 uppercase">{title}</p>
          <p className="mt-2 text-3xl font-bold text-white">{value}</p>
          {description && <p className="mt-1 text-sm text-slate-400">{description}</p>}
          {trend !== undefined && (
            <div
              className={`mt-2 flex items-center gap-1 text-xs ${trend >= 0 ? 'text-emerald-400' : 'text-red-400'}`}
            >
              {trend >= 0 ? <TrendingUp size={13} /> : <TrendingDown size={13} />}
              <span>{Math.abs(trend)}% este mes</span>
            </div>
          )}
        </div>
        {icon && (
          <div className="ml-4 flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-500/15 text-indigo-400">
            {icon}
          </div>
        )}
      </div>
    </div>
  );
}
