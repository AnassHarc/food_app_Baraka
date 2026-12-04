'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import Sidebar from '@/components/Sidebar';
import {
  Users,
  Store,
  ShoppingBag,
  TrendingUp,
  AlertCircle,
  CheckCircle2,
  Clock,
  XCircle,
} from 'lucide-react';
import { adminApi, getApiErrorMessage } from '@shared/api/index';
import { useRequireRole } from '@/hooks/useRequireRole';

interface PendingPartner {
  id: string;
  name: string;
  city: { name: string } | null;
  user: { email: string };
}

interface RecentReservation {
  id: string;
  totalPrice: number;
  status: string;
  createdAt: string;
  customer: {
    user: { firstName: string | null; lastName: string | null };
  };
  offer: {
    title: string;
    business: { name: string };
  };
}

interface AdminStats {
  totalCustomers: number;
  totalBusinesses: number;
  pendingBusinesses: number;
  totalOffers: number;
  activeOffers: number;
  totalReservations: number;
  totalRevenue: number;
  pendingPartners: PendingPartner[];
  recentReservations: RecentReservation[];
}

const STATUS_LABELS: Record<string, string> = {
  PENDING: 'En attente',
  CONFIRMED: 'Confirmée',
  COLLECTED: 'Collectée',
  CANCELLED: 'Annulée',
  REFUNDED: 'Remboursée',
};

export default function Home() {
  const ready = useRequireRole('ADMIN');
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const fetchStats = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const response = await adminApi.getStats();
      setStats(response.data);
    } catch (err) {
      setError(
        getApiErrorMessage(err, 'Impossible de charger les statistiques.'),
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!ready) return;
    fetchStats();
  }, [ready, fetchStats]);

  const handleStatus = async (
    id: string,
    status: 'APPROVED' | 'REJECTED',
  ) => {
    setBusyId(id);
    setError(null);

    try {
      await adminApi.updateBusinessStatus(id, status);
      await fetchStats();
    } catch (err) {
      setError(
        getApiErrorMessage(err, "Impossible de mettre à jour le partenaire."),
      );
    } finally {
      setBusyId(null);
    }
  };

  if (!ready || loading) {
    return (
      <div className="flex min-h-screen bg-slate-50">
        <Sidebar />
        <main className="flex-1 p-8 flex items-center justify-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-green-600"></div>
        </main>
      </div>
    );
  }

  const cards = [
    {
      label: 'Total Clients',
      value: stats?.totalCustomers ?? 0,
      icon: Users,
      color: 'text-blue-600',
      bg: 'bg-blue-50',
    },
    {
      label: 'Partenaires',
      value: stats?.totalBusinesses ?? 0,
      icon: Store,
      color: 'text-green-600',
      bg: 'bg-green-50',
    },
    {
      label: 'Total Commandes',
      value: stats?.totalReservations ?? 0,
      icon: ShoppingBag,
      color: 'text-orange-600',
      bg: 'bg-orange-50',
    },
    {
      label: 'Revenu Total',
      value: `${stats?.totalRevenue ?? 0} MAD`,
      icon: TrendingUp,
      color: 'text-purple-600',
      bg: 'bg-purple-50',
    },
  ];

  return (
    <div className="flex min-h-screen bg-slate-50">
      <Sidebar />

      <main className="flex-1 p-8">
        <header className="mb-8">
          <h1 className="text-2xl font-bold text-slate-900">
            Vue d&apos;ensemble du système
          </h1>
          <p className="text-slate-500">
            Statistiques globales de la plateforme Baraka Maroc
          </p>
        </header>

        {error && (
          <div className="mb-6 flex items-center justify-between gap-4 p-4 bg-red-50 text-red-600 rounded-2xl text-sm font-medium">
            <span>{error}</span>
            <button onClick={fetchStats} className="font-bold underline">
              Réessayer
            </button>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          {cards.map((stat) => (
            <div
              key={stat.label}
              className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100"
            >
              <div
                className={`${stat.bg} ${stat.color} w-12 h-12 rounded-xl flex items-center justify-center mb-4`}
              >
                <stat.icon size={24} />
              </div>
              <p className="text-sm font-medium text-slate-500 mb-1">
                {stat.label}
              </p>
              <p className="text-2xl font-bold text-slate-900">{stat.value}</p>
            </div>
          ))}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
            <div className="p-6 border-b border-slate-100 flex justify-between items-center">
              <h2 className="font-bold text-slate-900 flex items-center gap-2">
                <AlertCircle size={20} className="text-orange-500" />
                Approbations en attente
              </h2>
              <span className="bg-orange-100 text-orange-700 text-xs font-bold px-2 py-1 rounded-full">
                {stats?.pendingBusinesses ?? 0} en attente
              </span>
            </div>
            <div className="divide-y divide-slate-50">
              {stats && stats.pendingPartners.length > 0 ? (
                stats.pendingPartners.map((item) => (
                  <div
                    key={item.id}
                    className="p-4 hover:bg-slate-50 flex items-center justify-between transition-colors"
                  >
                    <div>
                      <p className="font-bold text-slate-900 text-sm">
                        {item.name}
                      </p>
                      <p className="text-xs text-slate-500">
                        {item.city?.name ?? 'Ville non renseignée'} •{' '}
                        {item.user.email}
                      </p>
                    </div>
                    <div className="flex gap-2">
                      <button
                        onClick={() => handleStatus(item.id, 'APPROVED')}
                        disabled={busyId === item.id}
                        aria-label="Approuver"
                        className="p-2 text-green-600 hover:bg-green-50 rounded-lg transition-colors disabled:opacity-40"
                      >
                        <CheckCircle2 size={18} />
                      </button>
                      <button
                        onClick={() => handleStatus(item.id, 'REJECTED')}
                        disabled={busyId === item.id}
                        aria-label="Refuser"
                        className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors disabled:opacity-40"
                      >
                        <XCircle size={18} />
                      </button>
                    </div>
                  </div>
                ))
              ) : (
                <div className="p-8 text-center text-sm text-slate-500">
                  Aucune demande en attente.
                </div>
              )}
            </div>
            <Link
              href="/partners"
              className="block w-full py-4 text-center text-sm font-bold text-slate-600 bg-slate-50 hover:bg-slate-100 transition-colors"
            >
              Voir tous les partenaires
            </Link>
          </div>

          <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
            <div className="p-6 border-b border-slate-100">
              <h2 className="font-bold text-slate-900 flex items-center gap-2">
                <Clock size={20} className="text-blue-500" />
                Activités récentes
              </h2>
            </div>
            <div className="p-6 space-y-5">
              {stats && stats.recentReservations.length > 0 ? (
                stats.recentReservations.map((reservation) => (
                  <div key={reservation.id} className="flex gap-4">
                    <div className="w-2 h-2 mt-1.5 rounded-full bg-blue-500 shrink-0"></div>
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-slate-900 truncate">
                        {reservation.offer.title} •{' '}
                        {reservation.totalPrice} MAD
                      </p>
                      <p className="text-xs text-slate-500">
                        {[
                          reservation.customer?.user?.firstName,
                          reservation.customer?.user?.lastName,
                        ]
                          .filter(Boolean)
                          .join(' ') || 'Client'}{' '}
                        • {reservation.offer.business.name} •{' '}
                        {STATUS_LABELS[reservation.status] ??
                          reservation.status}{' '}
                        •{' '}
                        {new Date(reservation.createdAt).toLocaleString(
                          'fr-MA',
                          {
                            day: '2-digit',
                            month: 'short',
                            hour: '2-digit',
                            minute: '2-digit',
                          },
                        )}
                      </p>
                    </div>
                  </div>
                ))
              ) : (
                <p className="text-sm text-slate-500">
                  Aucune réservation récente.
                </p>
              )}
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
