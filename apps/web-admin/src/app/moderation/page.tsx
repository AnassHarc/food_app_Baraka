'use client';

import { useCallback, useEffect, useState } from 'react';
import Sidebar from '@/components/Sidebar';
import { Search, ShieldCheck, Eye, EyeOff } from 'lucide-react';
import { adminApi, getApiErrorMessage } from '@shared/api/index';
import { useRequireRole } from '@/hooks/useRequireRole';

interface ModeratedOffer {
  id: string;
  title: string;
  quantity: number;
  originalPrice: number;
  discountedPrice: number;
  isActive: boolean;
  pickupStart: string;
  pickupEnd: string;
  createdAt: string;
  business: { id: string; name: string };
  category: { name: string };
  _count: { reservations: number };
}

const STATUS_OPTIONS = [
  { label: 'Toutes', value: '' },
  { label: 'En vente', value: 'ACTIVE' },
  { label: 'Retirées', value: 'INACTIVE' },
] as const;

export default function ModerationPage() {
  const ready = useRequireRole('ADMIN');
  const [offers, setOffers] = useState<ModeratedOffer[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);

  const fetchOffers = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const response = await adminApi.getOffers({
        ...(query.trim() ? { q: query.trim() } : {}),
        ...(status ? { status } : {}),
      });
      setOffers(response.data);
    } catch (err) {
      setError(
        getApiErrorMessage(err, 'Impossible de charger les offres.'),
      );
    } finally {
      setLoading(false);
    }
  }, [query, status]);

  useEffect(() => {
    if (!ready) return;
    const timeout = setTimeout(fetchOffers, 250);
    return () => clearTimeout(timeout);
  }, [ready, fetchOffers]);

  const toggleOffer = async (offer: ModeratedOffer) => {
    setBusyId(offer.id);
    setError(null);

    try {
      await adminApi.moderateOffer(offer.id, !offer.isActive);
      setOffers((current) =>
        current.map((item) =>
          item.id === offer.id
            ? { ...item, isActive: !item.isActive }
            : item,
        ),
      );
    } catch (err) {
      setError(
        getApiErrorMessage(err, "Impossible de modérer cette offre."),
      );
    } finally {
      setBusyId(null);
    }
  };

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
          <h1 className="text-2xl font-bold text-slate-900">Modération</h1>
          <p className="text-slate-500">
            Contrôlez les paniers publiés sur la plateforme.
          </p>
        </header>

        {error && (
          <div className="mb-6 flex items-center justify-between gap-4 p-4 bg-red-50 text-red-600 rounded-2xl text-sm font-medium">
            <span>{error}</span>
            <button onClick={fetchOffers} className="font-bold underline">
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
                placeholder="Rechercher un panier ou un partenaire..."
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
                  <th className="px-6 py-4">Panier</th>
                  <th className="px-6 py-4">Partenaire</th>
                  <th className="px-6 py-4">Catégorie</th>
                  <th className="px-6 py-4">Prix</th>
                  <th className="px-6 py-4">Stock</th>
                  <th className="px-6 py-4">Réservations</th>
                  <th className="px-6 py-4">Statut</th>
                  <th className="px-6 py-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {loading ? (
                  [1, 2, 3].map((i) => (
                    <tr key={i} className="animate-pulse">
                      <td colSpan={8} className="px-6 py-4 h-16 bg-slate-50/50"></td>
                    </tr>
                  ))
                ) : offers.length === 0 ? (
                  <tr>
                    <td
                      colSpan={8}
                      className="px-6 py-12 text-center text-slate-500"
                    >
                      <ShieldCheck
                        className="mx-auto text-slate-200 mb-3"
                        size={40}
                      />
                      Aucune offre à modérer.
                    </td>
                  </tr>
                ) : (
                  offers.map((offer) => (
                    <tr
                      key={offer.id}
                      className="hover:bg-slate-50/50 transition-colors"
                    >
                      <td className="px-6 py-4">
                        <div className="font-bold text-slate-900">
                          {offer.title}
                        </div>
                        <div className="text-xs text-slate-500">
                          Publié le{' '}
                          {new Date(offer.createdAt).toLocaleDateString(
                            'fr-MA',
                          )}
                        </div>
                      </td>
                      <td className="px-6 py-4 text-slate-600">
                        {offer.business.name}
                      </td>
                      <td className="px-6 py-4 text-slate-600">
                        {offer.category.name}
                      </td>
                      <td className="px-6 py-4">
                        <div className="font-bold text-green-600">
                          {offer.discountedPrice} MAD
                        </div>
                        <div className="text-xs text-slate-400 line-through">
                          {offer.originalPrice} MAD
                        </div>
                      </td>
                      <td className="px-6 py-4 text-slate-600">
                        {offer.quantity}
                      </td>
                      <td className="px-6 py-4 text-slate-600">
                        {offer._count.reservations}
                      </td>
                      <td className="px-6 py-4">
                        <span
                          className={`px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                            offer.isActive
                              ? 'bg-green-50 text-green-600'
                              : 'bg-red-50 text-red-600'
                          }`}
                        >
                          {offer.isActive ? 'En vente' : 'Retirée'}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-right">
                        <button
                          onClick={() => toggleOffer(offer)}
                          disabled={busyId === offer.id}
                          title={offer.isActive ? 'Retirer' : 'Publier'}
                          className={`p-2 rounded-lg transition-colors disabled:opacity-40 ${
                            offer.isActive
                              ? 'text-red-600 hover:bg-red-50'
                              : 'text-green-600 hover:bg-green-50'
                          }`}
                        >
                          {offer.isActive ? (
                            <EyeOff size={18} />
                          ) : (
                            <Eye size={18} />
                          )}
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          <div className="p-4 bg-slate-50 border-t border-slate-100 text-xs text-slate-500">
            {offers.length} offre(s) affichée(s)
          </div>
        </div>
      </main>
    </div>
  );
}
