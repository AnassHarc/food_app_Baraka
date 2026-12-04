'use client';

import { useEffect, useMemo, useState } from 'react';
import Sidebar from '@/components/Sidebar';
import {
  Plus,
  Search,
  Edit2,
  Trash2,
  Power,
} from 'lucide-react';
import Link from 'next/link';
import { businessApi, getApiErrorMessage, offersApi } from '@shared/api/index';
import { useRequireRole } from '@/hooks/useRequireRole';

interface Offer {
  id: string;
  title: string;
  quantity: number;
  originalPrice: number;
  discountedPrice: number;
  isActive: boolean;
  pickupStart: string;
  pickupEnd: string;
  category: {
    name: string;
  };
  _count: {
    reservations: number;
  };
}

export default function OffersPage() {
  const ready = useRequireRole('BUSINESS');
  const [offers, setOffers] = useState<Offer[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);

  const fetchOffers = async () => {
    setLoading(true);
    setError(null);

    try {
      const response = await businessApi.getMyOffers();
      setOffers(response.data);
    } catch (err) {
      setError(
        getApiErrorMessage(err, 'Impossible de charger vos paniers.'),
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!ready) return;
    fetchOffers();
  }, [ready]);

  const filteredOffers = useMemo(() => {
    const term = query.trim().toLowerCase();
    if (!term) return offers;

    return offers.filter(
      (offer) =>
        offer.title.toLowerCase().includes(term) ||
        offer.category.name.toLowerCase().includes(term),
    );
  }, [offers, query]);

  const handleToggle = async (offer: Offer) => {
    setBusyId(offer.id);
    setError(null);

    try {
      await offersApi.update(offer.id, { isActive: !offer.isActive });
      setOffers((current) =>
        current.map((item) =>
          item.id === offer.id ? { ...item, isActive: !item.isActive } : item,
        ),
      );
    } catch (err) {
      setError(
        getApiErrorMessage(err, 'Impossible de modifier ce panier.'),
      );
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (offer: Offer) => {
    if (
      !window.confirm(
        `Retirer « ${offer.title} » de la vente ? Les réservations existantes restent valables.`,
      )
    ) {
      return;
    }

    setBusyId(offer.id);
    setError(null);

    try {
      await offersApi.remove(offer.id);
      setOffers((current) =>
        current.map((item) =>
          item.id === offer.id ? { ...item, isActive: false } : item,
        ),
      );
    } catch (err) {
      setError(
        getApiErrorMessage(err, 'Impossible de retirer ce panier.'),
      );
    } finally {
      setBusyId(null);
    }
  };

  if (!ready) {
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
        <header className="flex justify-between items-center mb-8">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Mes Paniers</h1>
            <p className="text-gray-500">
              Gérez vos offres et paniers surprise en vente.
            </p>
          </div>

          <Link
            href="/offers/new"
            className="bg-green-600 text-white font-bold px-6 py-3 rounded-xl hover:bg-green-700 transition-colors flex items-center gap-2 shadow-sm"
          >
            <Plus size={20} />
            Nouveau Panier
          </Link>
        </header>

        {error && (
          <div className="mb-6 flex items-center justify-between gap-4 p-4 bg-red-50 text-red-600 rounded-2xl text-sm font-medium">
            <span>{error}</span>
            <button onClick={fetchOffers} className="font-bold underline">
              Réessayer
            </button>
          </div>
        )}

        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
          <div className="p-4 border-b border-gray-100">
            <div className="relative">
              <Search
                className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
                size={18}
              />
              <input
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Rechercher un panier ou une catégorie..."
                className="w-full pl-10 pr-4 py-2 bg-gray-50 border border-gray-100 rounded-xl focus:outline-none focus:ring-2 focus:ring-green-600/20 focus:bg-white transition-all"
              />
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead className="bg-gray-50 text-xs text-gray-500 uppercase tracking-wider">
                <tr>
                  <th className="px-6 py-4">Produit</th>
                  <th className="px-6 py-4">Catégorie</th>
                  <th className="px-6 py-4">Prix</th>
                  <th className="px-6 py-4">Stock</th>
                  <th className="px-6 py-4">Réservations</th>
                  <th className="px-6 py-4">Statut</th>
                  <th className="px-6 py-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 text-sm">
                {loading ? (
                  [1, 2, 3].map((i) => (
                    <tr key={i} className="animate-pulse">
                      <td colSpan={7} className="px-6 py-4 h-16 bg-gray-50/50"></td>
                    </tr>
                  ))
                ) : filteredOffers.length === 0 ? (
                  <tr>
                    <td
                      colSpan={7}
                      className="px-6 py-12 text-center text-gray-500"
                    >
                      {offers.length === 0
                        ? 'Aucun panier trouvé. Commencez par en créer un !'
                        : 'Aucun panier ne correspond à votre recherche.'}
                    </td>
                  </tr>
                ) : (
                  filteredOffers.map((offer) => {
                    const soldOut = offer.quantity <= 0;
                    const isOnSale = offer.isActive && !soldOut;

                    return (
                      <tr
                        key={offer.id}
                        className="hover:bg-gray-50 transition-colors"
                      >
                        <td className="px-6 py-4">
                          <div className="font-bold text-gray-900">
                            {offer.title}
                          </div>
                          <div className="text-xs text-gray-500">
                            Collecte:{' '}
                            {new Date(offer.pickupStart).toLocaleString([], {
                              day: '2-digit',
                              month: 'short',
                              hour: '2-digit',
                              minute: '2-digit',
                            })}{' '}
                            -{' '}
                            {new Date(offer.pickupEnd).toLocaleTimeString([], {
                              hour: '2-digit',
                              minute: '2-digit',
                            })}
                          </div>
                        </td>
                        <td className="px-6 py-4">
                          <span className="px-2 py-1 bg-gray-100 text-gray-600 rounded-lg text-[10px] font-bold uppercase">
                            {offer.category.name}
                          </span>
                        </td>
                        <td className="px-6 py-4">
                          <div className="font-bold text-green-600">
                            {offer.discountedPrice} MAD
                          </div>
                          <div className="text-xs text-gray-400 line-through">
                            {offer.originalPrice} MAD
                          </div>
                        </td>
                        <td className="px-6 py-4 text-gray-600">
                          {offer.quantity} restants
                        </td>
                        <td className="px-6 py-4 text-gray-600">
                          {offer._count.reservations} réservés
                        </td>
                        <td className="px-6 py-4">
                          <span
                            className={`px-2 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                              isOnSale
                                ? 'bg-green-100 text-green-700'
                                : 'bg-red-100 text-red-700'
                            }`}
                          >
                            {isOnSale
                              ? 'En vente'
                              : soldOut
                                ? 'Épuisé'
                                : 'Retiré'}
                          </span>
                        </td>
                        <td className="px-6 py-4 text-right">
                          <div className="flex justify-end gap-2">
                            <Link
                              href={`/offers/${offer.id}/edit`}
                              aria-label="Modifier"
                              className="p-2 text-gray-400 hover:text-green-600 transition-colors"
                            >
                              <Edit2 size={18} />
                            </Link>
                            <button
                              onClick={() => handleToggle(offer)}
                              disabled={busyId === offer.id || soldOut}
                              aria-label={
                                offer.isActive ? 'Retirer de la vente' : 'Remettre en vente'
                              }
                              title={
                                offer.isActive ? 'Retirer de la vente' : 'Remettre en vente'
                              }
                              className="p-2 text-gray-400 hover:text-blue-600 transition-colors disabled:opacity-40"
                            >
                              <Power size={18} />
                            </button>
                            <button
                              onClick={() => handleDelete(offer)}
                              disabled={busyId === offer.id}
                              aria-label="Retirer définitivement"
                              className="p-2 text-gray-400 hover:text-red-600 transition-colors disabled:opacity-40"
                            >
                              <Trash2 size={18} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      </main>
    </div>
  );
}
