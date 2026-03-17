'use client';
import { useEffect, useState } from 'react';
import { Building2, Users, TrendingUp, BarChart3 } from 'lucide-react';
import { apiGet } from '@/lib/api-client';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

interface SuperAdminStats {
  totalTenants: number;
  activeTenants: number;
  suspendedTenants: number;
  trialTenants: number;
  totalUsers: number;
  mrr: number;
  modulePopularity: { module: string; count: number }[];
  tenantsByPlan: { plan: string; count: number }[];
  recentActivity: {
    id: string;
    action: string;
    createdAt: string;
    user?: { firstName: string; lastName: string };
  }[];
}

export default function AdminDashboard() {
  const [stats, setStats] = useState<SuperAdminStats | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiGet<SuperAdminStats>('/super-admin/stats')
      .then(setStats)
      .catch(() => null)
      .finally(() => setLoading(false));
  }, []);

  const statCards = [
    {
      label: 'Total Tenants',
      value: stats?.totalTenants,
      icon: <Building2 size={18} />,
      color: 'bg-violet-500/10 text-violet-400',
    },
    {
      label: 'Activos',
      value: stats?.activeTenants,
      icon: <Building2 size={18} />,
      color: 'bg-green-500/10 text-green-400',
    },
    {
      label: 'Total Usuarios',
      value: stats?.totalUsers,
      icon: <Users size={18} />,
      color: 'bg-blue-500/10 text-blue-400',
    },
    {
      label: 'MRR',
      value: stats ? `$${Math.round(stats.mrr).toLocaleString('es-CO')}` : '—',
      icon: <TrendingUp size={18} />,
      color: 'bg-yellow-500/10 text-yellow-400',
    },
  ];

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-gray-900">Dashboard</h1>
      <div className="grid gap-4 sm:grid-cols-4">
        {statCards.map((card) => (
          <div key={card.label} className="rounded-lg border border-gray-200 bg-white p-5 shadow-sm">
            <div className={`mb-3 inline-flex rounded-lg p-2 ${card.color}`}>{card.icon}</div>
            <p className="text-sm text-gray-500">{card.label}</p>
            <p className="mt-1 text-2xl font-bold text-gray-900">{loading ? '—' : (card.value ?? '—')}</p>
          </div>
        ))}
      </div>

      {stats?.modulePopularity && stats.modulePopularity.length > 0 && (
        <div className="rounded-lg border border-gray-200 bg-white p-5 shadow-sm">
          <h2 className="mb-4 flex items-center gap-2 text-sm font-semibold text-gray-700">
            <BarChart3 size={16} /> Módulos más populares
          </h2>
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={stats.modulePopularity} margin={{ top: 0, right: 0, left: 0, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="module" tick={{ fontSize: 12 }} />
              <YAxis tick={{ fontSize: 12 }} />
              <Tooltip />
              <Bar dataKey="count" fill="#7C3AED" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}

      {stats?.recentActivity && stats.recentActivity.length > 0 && (
        <div className="rounded-lg border border-gray-200 bg-white p-5 shadow-sm">
          <h2 className="mb-3 text-sm font-semibold text-gray-700">Actividad Reciente</h2>
          <div className="divide-y divide-gray-100">
            {stats.recentActivity.map((act) => (
              <div key={act.id} className="flex items-center justify-between py-2 text-sm">
                <div>
                  <span className="font-medium text-gray-900">
                    {act.user?.firstName} {act.user?.lastName}
                  </span>
                  <span className="ml-2 text-gray-500">{act.action}</span>
                </div>
                <span className="text-xs text-gray-400">
                  {new Date(act.createdAt).toLocaleString('es-CO')}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
