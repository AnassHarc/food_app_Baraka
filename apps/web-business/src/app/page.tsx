'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import Sidebar from '@/components/Sidebar';
import StatCard from '@/components/StatCard';
import { ShoppingBag, TrendingUp, Users, Wallet, Plus, ChevronRight } from 'lucide-react';
import { businessApi, getApiErrorMessage } from '@shared/api/index';
import { useRequireRole } from '@/hooks/useRequireRole';

interface BusinessStats {
  totalSales: number;
  totalOrders: number;
  collectedOrders: number;
  collectionRate: number;
  activeOffers: number;
}

interface Offer {
  id: string;
  title: string;
  quantity: number;
  discountedPrice: number;
  isActive: boolean;
  _count: {
    reservations: number;
  };
}

export default function Home() {
  const ready = useRequireRole('BUSINESS');
  const [stats, setStats] = useState<BusinessStats | null>(null);
  const [offers, setOffers] = useState<Offer[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!ready) return;

    const fetchData = async () => {
      try {
        const [statsRes, offersRes] = await Promise.all([
          businessApi.getStats(),
          businessApi.getMyOffers(),
        ]);
        setStats(statsRes.data);
        setOffers(offersRes.data);
      } catch (err) {
        setError(
          getApiErrorMessage(
            err,
            'Impossible de charger les données de votre établissement.',
          ),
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
        <header className="flex justify-between items-center mb-8">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Tableau de bord</h1>
            <p className="text-gray-500">Gérez vos paniers surprise et suivez vos ventes.</p>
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
          <div className="mb-6 p-4 bg-red-50 text-red-600 rounded-2xl text-sm font-medium">
            {error}
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <StatCard 
            label="Ventes totales" 
            value={`${stats?.totalSales || 0} MAD`} 
            icon={Wallet} 
            trend="+0%" 
            trendUp={true} 
          />
          <StatCard 
            label="Paniers vendus" 
            value={stats?.totalOrders || 0} 
            icon={ShoppingBag} 
            trend="+0" 
            trendUp={true} 
          />
          <StatCard 
            label="Taux de collecte" 
            value={`${stats?.collectionRate || 0}%`} 
            icon={TrendingUp} 
            trend="+0%" 
            trendUp={true} 
          />
          <StatCard 
            label="Paniers actifs" 
            value={stats?.activeOffers || 0} 
            icon={Users} 
            trend="+0" 
            trendUp={true} 
          />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Active Offers */}
          <div className="lg:col-span-3 bg-white rounded-2xl border border-gray-100 shadow-sm">
            <div className="p-6 border-b border-gray-100 flex justify-between items-center">
              <h2 className="font-bold text-gray-900">Vos Paniers</h2>
              <Link
                href="/offers"
                className="text-green-600 text-sm font-semibold hover:underline flex items-center gap-1"
              >
                Gérer tout <ChevronRight size={16} />
              </Link>
            </div>
            <div className="p-0 overflow-hidden">
              <table className="w-full text-left">
                <thead className="bg-gray-50 text-xs text-gray-500 uppercase">
                  <tr>
                    <th className="px-6 py-4">Nom du panier</th>
                    <th className="px-6 py-4">Quantité restante</th>
                    <th className="px-6 py-4">Prix</th>
                    <th className="px-6 py-4">Réservations</th>
                    <th className="px-6 py-4">Statut</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 text-sm">
                  {offers.map((offer) => (
                    <tr key={offer.id} className="hover:bg-gray-50 transition-colors">
                      <td className="px-6 py-4 font-medium text-gray-900">{offer.title}</td>
                      <td className="px-6 py-4 text-gray-500">{offer.quantity}</td>
                      <td className="px-6 py-4 text-gray-900 font-bold">{offer.discountedPrice} MAD</td>
                      <td className="px-6 py-4 text-gray-500">{offer._count.reservations}</td>
                      <td className="px-6 py-4">
                        <span className={`px-2 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                          offer.isActive && offer.quantity > 0 ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'
                        }`}>
                          {offer.isActive && offer.quantity > 0 ? 'En vente' : 'Épuisé/Inactif'}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
