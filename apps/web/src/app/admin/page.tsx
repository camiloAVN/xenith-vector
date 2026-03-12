'use client';

import { useEffect, useState } from 'react';
import { Building2 } from 'lucide-react';
import { apiGet } from '@/lib/api-client';
import type { Tenant } from '@xenith/shared-types';

interface Stats {
  total: number;
  active: number;
  suspended: number;
}

export default function AdminDashboard() {
  const [stats, setStats] = useState<Stats | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiGet<Tenant[]>('/api/tenants')
      .then((tenants) => {
        setStats({
          total: tenants.length,
          active: tenants.filter((t) => t.status === 'ACTIVE').length,
          suspended: tenants.filter((t) => t.status === 'SUSPENDED').length,
        });
      })
      .catch(() => setStats(null))
      .finally(() => setLoading(false));
  }, []);

  const cards = [
    { label: 'Total Tenants', value: stats?.total, color: 'text-violet-700 bg-violet-50' },
    { label: 'Tenants Activos', value: stats?.active, color: 'text-green-700 bg-green-50' },
    { label: 'Tenants Suspendidos', value: stats?.suspended, color: 'text-red-700 bg-red-50' },
  ];

  return (
    <div>
      <h1 className="mb-6 text-2xl font-bold text-gray-900">Dashboard</h1>
      <div className="grid gap-4 sm:grid-cols-3">
        {cards.map((card) => (
          <div key={card.label} className="rounded-lg border border-gray-200 bg-white p-5 shadow-sm">
            <div className={`mb-3 inline-flex rounded-lg p-2 ${card.color}`}>
              <Building2 size={20} />
            </div>
            <p className="text-sm text-gray-500">{card.label}</p>
            <p className="mt-1 text-3xl font-bold text-gray-900">
              {loading ? '—' : (card.value ?? '—')}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}
