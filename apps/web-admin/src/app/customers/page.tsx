'use client';

import { useCallback, useEffect, useState } from 'react';
import Sidebar from '@/components/Sidebar';
import { Search, Users, CheckCircle2, Clock } from 'lucide-react';
import { adminApi, getApiErrorMessage } from '@shared/api/index';
import { useRequireRole } from '@/hooks/useRequireRole';

interface Customer {
  id: string;
  email: string;
  firstName: string | null;
  lastName: string | null;
  phone: string | null;
  isVerified: boolean;
  createdAt: string;
  customer: {
    _count: { reservations: number; reviews: number; favorites: number };
  } | null;
}

export default function CustomersPage() {
  const ready = useRequireRole('ADMIN');
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState('');

  const fetchCustomers = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const response = await adminApi.getCustomers(
        query.trim() ? { q: query.trim() } : undefined,
      );
      setCustomers(response.data);
    } catch (err) {
      setError(
        getApiErrorMessage(err, 'Impossible de charger les clients.'),
      );
    } finally {
      setLoading(false);
    }
  }, [query]);

  useEffect(() => {
    if (!ready) return;
    const timeout = setTimeout(fetchCustomers, 250);
    return () => clearTimeout(timeout);
  }, [ready, fetchCustomers]);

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
          <h1 className="text-2xl font-bold text-slate-900">Clients</h1>
          <p className="text-slate-500">
            Consultez les clients inscrits sur la plateforme.
          </p>
        </header>

        {error && (
          <div className="mb-6 flex items-center justify-between gap-4 p-4 bg-red-50 text-red-600 rounded-2xl text-sm font-medium">
            <span>{error}</span>
            <button onClick={fetchCustomers} className="font-bold underline">
              Réessayer
            </button>
          </div>
        )}

        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="p-4 border-b border-slate-100 bg-slate-50/50">
            <div className="relative max-w-md">
              <Search
                className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                size={18}
              />
              <input
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Rechercher par nom, email ou téléphone..."
                className="w-full pl-10 pr-4 py-2 bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-green-600/20 transition-all"
              />
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead className="bg-slate-50 text-xs text-slate-500 uppercase tracking-wider">
                <tr>
                  <th className="px-6 py-4">Client</th>
                  <th className="px-6 py-4">Téléphone</th>
                  <th className="px-6 py-4">Réservations</th>
                  <th className="px-6 py-4">Avis</th>
                  <th className="px-6 py-4">Favoris</th>
                  <th className="px-6 py-4">Statut</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {loading ? (
                  [1, 2, 3].map((i) => (
                    <tr key={i} className="animate-pulse">
                      <td colSpan={6} className="px-6 py-4 h-16 bg-slate-50/50"></td>
                    </tr>
                  ))
                ) : customers.length === 0 ? (
                  <tr>
                    <td
                      colSpan={6}
                      className="px-6 py-12 text-center text-slate-500"
                    >
                      <Users className="mx-auto text-slate-200 mb-3" size={40} />
                      Aucun client trouvé.
                    </td>
                  </tr>
                ) : (
                  customers.map((customer) => {
                    const name =
                      [customer.firstName, customer.lastName]
                        .filter(Boolean)
                        .join(' ') || 'Client';

                    return (
                      <tr
                        key={customer.id}
                        className="hover:bg-slate-50/50 transition-colors"
                      >
                        <td className="px-6 py-4">
                          <div className="font-bold text-slate-900">{name}</div>
                          <div className="text-xs text-slate-500">
                            {customer.email}
                          </div>
                        </td>
                        <td className="px-6 py-4 text-slate-600">
                          {customer.phone ?? '—'}
                        </td>
                        <td className="px-6 py-4 text-slate-600">
                          {customer.customer?._count.reservations ?? 0}
                        </td>
                        <td className="px-6 py-4 text-slate-600">
                          {customer.customer?._count.reviews ?? 0}
                        </td>
                        <td className="px-6 py-4 text-slate-600">
                          {customer.customer?._count.favorites ?? 0}
                        </td>
                        <td className="px-6 py-4">
                          <span
                            className={`flex items-center gap-1.5 font-bold text-xs px-2.5 py-1 rounded-full w-fit uppercase tracking-wider ${
                              customer.isVerified
                                ? 'text-green-600 bg-green-50'
                                : 'text-orange-600 bg-orange-50'
                            }`}
                          >
                            {customer.isVerified ? (
                              <CheckCircle2 size={14} />
                            ) : (
                              <Clock size={14} />
                            )}
                            {customer.isVerified ? 'Vérifié' : 'En attente'}
                          </span>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          <div className="p-4 bg-slate-50 border-t border-slate-100 text-xs text-slate-500">
            {customers.length} client(s) affiché(s)
          </div>
        </div>
      </main>
    </div>
  );
}
