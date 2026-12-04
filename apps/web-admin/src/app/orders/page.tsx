'use client';

import { useCallback, useEffect, useState } from 'react';
import Sidebar from '@/components/Sidebar';
import { Search, ShoppingBag } from 'lucide-react';
import { adminApi, getApiErrorMessage } from '@shared/api/index';
import { useRequireRole } from '@/hooks/useRequireRole';

interface AdminOrder {
  id: string;
  qrCode: string;
  quantity: number;
  totalPrice: number;
  status: string;
  createdAt: string;
  order: {
    paymentMethod: string;
    paymentStatus: string;
  } | null;
  customer: {
    user: { firstName: string | null; lastName: string | null; email: string };
  };
  offer: {
    title: string;
    business: { id: string; name: string };
  };
}

const STATUS_OPTIONS = [
  { label: 'Toutes', value: '' },
  { label: 'En attente', value: 'PENDING' },
  { label: 'Confirmées', value: 'CONFIRMED' },
  { label: 'Collectées', value: 'COLLECTED' },
  { label: 'Annulées', value: 'CANCELLED' },
  { label: 'Remboursées', value: 'REFUNDED' },
] as const;

const STATUS_LABELS: Record<string, string> = {
  PENDING: 'En attente',
  CONFIRMED: 'Confirmée',
  COLLECTED: 'Collectée',
  CANCELLED: 'Annulée',
  REFUNDED: 'Remboursée',
};

export default function OrdersPage() {
  const ready = useRequireRole('ADMIN');
  const [orders, setOrders] = useState<AdminOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState('');

  const fetchOrders = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const response = await adminApi.getOrders({
        ...(query.trim() ? { q: query.trim() } : {}),
        ...(status ? { status } : {}),
      });
      setOrders(response.data);
    } catch (err) {
      setError(
        getApiErrorMessage(err, 'Impossible de charger les commandes.'),
      );
    } finally {
      setLoading(false);
    }
  }, [query, status]);

  useEffect(() => {
    if (!ready) return;
    const timeout = setTimeout(fetchOrders, 250);
    return () => clearTimeout(timeout);
  }, [ready, fetchOrders]);

  if (!ready) {
    return (
      <div className="flex min-h-screen bg-slate-50">
        <Sidebar />
        <main className="flex-1 p-8 flex items-center justify-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-green-600"></div>
        </main>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen bg-slate-50">
      <Sidebar />

      <main className="flex-1 p-8">
        <header className="mb-8">
          <h1 className="text-2xl font-bold text-slate-900">Commandes</h1>
          <p className="text-slate-500">
            Suivez toutes les réservations effectuées sur Baraka.
          </p>
        </header>

        {error && (
          <div className="mb-6 flex items-center justify-between gap-4 p-4 bg-red-50 text-red-600 rounded-2xl text-sm font-medium">
            <span>{error}</span>
            <button onClick={fetchOrders} className="font-bold underline">
              Réessayer
            </button>
          </div>
        )}

        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="p-4 border-b border-slate-100 flex flex-col lg:flex-row gap-4 bg-slate-50/50">
            <div className="flex-1 relative max-w-md">
              <Search
                className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                size={18}
              />
              <input
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Rechercher un QR, client, panier ou partenaire..."
                className="w-full pl-10 pr-4 py-2 bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-green-600/20 transition-all"
              />
            </div>
            <select
              value={status}
              onChange={(event) => setStatus(event.target.value)}
              className="px-4 py-2 bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-green-600/20"
            >
              {STATUS_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead className="bg-slate-50 text-xs text-slate-500 uppercase tracking-wider">
                <tr>
                  <th className="px-6 py-4">Commande</th>
                  <th className="px-6 py-4">Client</th>
                  <th className="px-6 py-4">Partenaire</th>
                  <th className="px-6 py-4">Total</th>
                  <th className="px-6 py-4">Paiement</th>
                  <th className="px-6 py-4">Statut</th>
                  <th className="px-6 py-4">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {loading ? (
                  [1, 2, 3].map((i) => (
                    <tr key={i} className="animate-pulse">
                      <td colSpan={7} className="px-6 py-4 h-16 bg-slate-50/50"></td>
                    </tr>
                  ))
                ) : orders.length === 0 ? (
                  <tr>
                    <td
                      colSpan={7}
                      className="px-6 py-12 text-center text-slate-500"
                    >
                      <ShoppingBag
                        className="mx-auto text-slate-200 mb-3"
                        size={40}
                      />
                      Aucune commande trouvée.
                    </td>
                  </tr>
                ) : (
                  orders.map((order) => (
                    <tr
                      key={order.id}
                      className="hover:bg-slate-50/50 transition-colors"
                    >
                      <td className="px-6 py-4">
                        <div className="font-bold text-slate-900">
                          {order.offer.title}
                        </div>
                        <div className="text-xs text-slate-500">
                          #{order.id.slice(0, 8)} • {order.quantity} panier(s)
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="text-slate-900">
                          {[order.customer?.user?.firstName, order.customer?.user?.lastName]
                            .filter(Boolean)
                            .join(' ') || 'Client'}
                        </div>
                        <div className="text-xs text-slate-500">
                          {order.customer?.user?.email}
                        </div>
                      </td>
                      <td className="px-6 py-4 text-slate-600">
                        {order.offer.business.name}
                      </td>
                      <td className="px-6 py-4 font-bold text-green-600">
                        {order.totalPrice} MAD
                      </td>
                      <td className="px-6 py-4 text-xs text-slate-500">
                        {order.order?.paymentMethod === 'ONLINE'
                          ? 'En ligne'
                          : 'Sur place'}{' '}
                        • {order.order?.paymentStatus ?? '—'}
                      </td>
                      <td className="px-6 py-4">
                        <span className="px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider bg-slate-100 text-slate-600">
                          {STATUS_LABELS[order.status] ?? order.status}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-slate-600">
                        {new Date(order.createdAt).toLocaleDateString('fr-MA')}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          <div className="p-4 bg-slate-50 border-t border-slate-100 text-xs text-slate-500">
            {orders.length} commande(s) affichée(s)
          </div>
        </div>
      </main>
    </div>
  );
}
