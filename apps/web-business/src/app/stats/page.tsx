'use client';

import { useEffect, useState } from 'react';
import Sidebar from '@/components/Sidebar';
import StatCard from '@/components/StatCard';
import {
  ShoppingBag,
  TrendingUp,
  Wallet,
  CheckCircle2,
} from 'lucide-react';
import { businessApi, getApiErrorMessage } from '@shared/api/index';
import { useRequireRole } from '@/hooks/useRequireRole';

interface BusinessStats {
  totalSales: number;
  todaySales: number;
  totalOrders: number;
  collectedOrders: number;
  pendingOrders: number;
  collectionRate: number;
  activeOffers: number;
  totalOffers: number;
}

interface BusinessOrder {
  id: string;
  quantity: number;
  totalPrice: number;
  status: string;
  createdAt: string;
  offer: { title: string };
  customer: {
    user: { firstName: string | null; lastName: string | null; email: string };
  };
}

const STATUS_LABELS: Record<string, string> = {
  PENDING: 'En attente',
  CONFIRMED: 'Confirmée',
  COLLECTED: 'Collectée',
  CANCELLED: 'Annulée',
  REFUNDED: 'Remboursée',
};

export default function StatsPage() {
  const ready = useRequireRole('BUSINESS');
  const [stats, setStats] = useState<BusinessStats | null>(null);
  const [orders, setOrders] = useState<BusinessOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!ready) return;

    const fetchData = async () => {
      try {
        const [statsRes, ordersRes] = await Promise.all([
          businessApi.getStats(),
          businessApi.getOrders(),
        ]);
        setStats(statsRes.data);
        setOrders(ordersRes.data);
      } catch (err) {
        setError(
          getApiErrorMessage(err, 'Impossible de charger vos statistiques.'),
        );
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [ready]);

  if (!ready || loading) {
    return (
      <div className="flex min-h-screen bg-gray-50">
        <Sidebar />
        <main className="flex-1 p-8 flex items-center justify-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-green-600"></div>
        </main>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen bg-gray-50">
      <Sidebar />

      <main className="flex-1 p-8">
        <header className="mb-8">
          <h1 className="text-2xl font-bold text-gray-900">Ventes & Stats</h1>
          <p className="text-gray-500">
            Suivez les performances de votre établissement sur Baraka.
          </p>
        </header>

        {error && (
          <div className="mb-6 p-4 bg-red-50 text-red-600 rounded-2xl text-sm font-medium">
            {error}
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <StatCard
            label="Ventes totales"
            value={`${stats?.totalSales ?? 0} MAD`}
            icon={Wallet}
          />
          <StatCard
            label="Ventes aujourd'hui"
            value={`${stats?.todaySales ?? 0} MAD`}
            icon={TrendingUp}
          />
          <StatCard
            label="Paniers vendus"
            value={stats?.totalOrders ?? 0}
            icon={ShoppingBag}
          />
          <StatCard
            label="Taux de collecte"
            value={`${stats?.collectionRate ?? 0}%`}
            icon={CheckCircle2}
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 mb-8">
          <div className="bg-white rounded-2xl border border-gray-100 p-6">
            <p className="text-sm text-gray-500 mb-1">Paniers actifs</p>
            <p className="text-2xl font-bold text-gray-900">
              {stats?.activeOffers ?? 0}
            </p>
          </div>
          <div className="bg-white rounded-2xl border border-gray-100 p-6">
            <p className="text-sm text-gray-500 mb-1">Collectes en attente</p>
            <p className="text-2xl font-bold text-gray-900">
              {stats?.pendingOrders ?? 0}
            </p>
          </div>
          <div className="bg-white rounded-2xl border border-gray-100 p-6">
            <p className="text-sm text-gray-500 mb-1">Total des paniers créés</p>
            <p className="text-2xl font-bold text-gray-900">
              {stats?.totalOffers ?? 0}
            </p>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
          <div className="p-6 border-b border-gray-100">
            <h2 className="font-bold text-gray-900">Réservations récentes</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead className="bg-gray-50 text-xs text-gray-500 uppercase tracking-wider">
                <tr>
                  <th className="px-6 py-4">Client</th>
                  <th className="px-6 py-4">Panier</th>
                  <th className="px-6 py-4">Quantité</th>
                  <th className="px-6 py-4">Total</th>
                  <th className="px-6 py-4">Statut</th>
                  <th className="px-6 py-4">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 text-sm">
                {orders.length === 0 ? (
                  <tr>
                    <td
                      colSpan={6}
                      className="px-6 py-12 text-center text-gray-500"
                    >
                      Aucune réservation pour le moment.
                    </td>
                  </tr>
                ) : (
                  orders.map((order) => (
                    <tr key={order.id} className="hover:bg-gray-50">
                      <td className="px-6 py-4">
                        <div className="font-medium text-gray-900">
                          {[order.customer?.user?.firstName, order.customer?.user?.lastName]
                            .filter(Boolean)
                            .join(' ') || 'Client'}
                        </div>
                        <div className="text-xs text-gray-500">
                          {order.customer?.user?.email}
                        </div>
                      </td>
                      <td className="px-6 py-4 text-gray-600">
                        {order.offer?.title}
                      </td>
                      <td className="px-6 py-4 text-gray-600">
                        {order.quantity}
                      </td>
                      <td className="px-6 py-4 font-bold text-green-600">
                        {order.totalPrice} MAD
                      </td>
                      <td className="px-6 py-4">
                        <span className="px-2 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider bg-gray-100 text-gray-600">
                          {STATUS_LABELS[order.status] ?? order.status}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-gray-500">
                        {new Date(order.createdAt).toLocaleDateString('fr-MA')}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </main>
    </div>
  );
}
