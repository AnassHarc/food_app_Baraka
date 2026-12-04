'use client';

import { useEffect, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import Header from '@/components/Header';
import QRCode from 'react-qr-code';
import { Clock, MapPin, QrCode as QrIcon, ShoppingBag } from 'lucide-react';
import { getApiErrorMessage, reservationsApi } from '@shared/api/index';
import { getToken } from '@shared/auth/index';

interface Order {
  id: string;
  qrCode: string;
  quantity: number;
  totalPrice: number;
  status: string;
  offer: {
    title: string;
    pickupStart: string;
    pickupEnd: string;
    imageUrls: string[];
    business: {
      name: string;
      address: string;
    };
  };
}

const STATUS_LABELS: Record<string, string> = {
  PENDING: 'À collecter',
  CONFIRMED: 'Confirmée',
  COLLECTED: 'Collectée',
  CANCELLED: 'Annulée',
  REFUNDED: 'Remboursée',
};

const STATUS_CLASSES: Record<string, string> = {
  PENDING: 'bg-orange-100 text-orange-700',
  CONFIRMED: 'bg-blue-100 text-blue-700',
  COLLECTED: 'bg-green-100 text-green-700',
  CANCELLED: 'bg-gray-100 text-gray-600',
  REFUNDED: 'bg-red-100 text-red-700',
};

export default function OrdersPage() {
  const router = useRouter();
  const [orders, setOrders] = useState<Order[]>([]);
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!getToken()) {
      router.replace('/login');
      return;
    }

    const fetchOrders = async () => {
      try {
        const response = await reservationsApi.getMy();
        setOrders(response.data);
        if (response.data.length > 0) {
          setSelectedOrder(response.data[0]);
        }
      } catch (err) {
        setError(
          getApiErrorMessage(
            err,
            'Impossible de charger vos réservations pour le moment.',
          ),
        );
      } finally {
        setLoading(false);
      }
    };
    fetchOrders();
  }, [router]);

  if (loading) {
    return (
      <main className="min-h-screen bg-gray-50">
        <Header />
        <div className="flex items-center justify-center h-[60vh]">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-green-600"></div>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-gray-50">
      <Header />

      <div className="container mx-auto max-w-4xl px-4 py-8">
        <h1 className="text-3xl font-bold text-gray-900 mb-8">Mes Réservations</h1>

        {error && (
          <div className="mb-6 p-4 bg-red-50 text-red-600 rounded-2xl text-sm font-medium">
            {error}
          </div>
        )}

        {orders.length === 0 ? (
          <div className="bg-white p-12 rounded-3xl text-center border border-gray-100 shadow-sm">
            <ShoppingBag className="mx-auto text-gray-200 mb-4" size={64} />
            <h2 className="text-xl font-bold text-gray-900 mb-2">Aucune réservation</h2>
            <p className="text-gray-500 mb-8">Vous n&apos;avez pas encore sauvé de baraka.</p>
            <Link href="/" className="bg-green-600 text-white font-bold px-8 py-3 rounded-2xl hover:bg-green-700 transition-colors">
              Découvrir les offres
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            {/* Orders List */}
            <div className="space-y-4">
              {orders.map((order) => (
                <div 
                  key={order.id}
                  onClick={() => setSelectedOrder(order)}
                  className={`bg-white p-4 rounded-3xl border transition-all cursor-pointer ${
                    selectedOrder?.id === order.id ? 'border-green-600 ring-2 ring-green-600/10' : 'border-gray-100 hover:border-gray-200'
                  }`}
                >
                  <div className="flex gap-4">
                    <div className="relative w-20 h-20 rounded-2xl overflow-hidden shrink-0">
                      <Image 
                        src={order.offer.imageUrls?.[0] || 'https://images.unsplash.com/photo-1509440159596-0249088772ff?w=400&q=80'} 
                        alt={order.offer.title} 
                        fill 
                        sizes="80px"
                        className="object-cover" 
                      />
                    </div>
                    <div className="flex-1">
                      <div className="flex justify-between items-start mb-1">
                        <h3 className="font-bold text-gray-900 line-clamp-1">{order.offer.title}</h3>
                        <span className={`text-[10px] font-bold px-2 py-1 rounded-full uppercase tracking-wider shrink-0 ${
                          STATUS_CLASSES[order.status] ?? 'bg-gray-100 text-gray-600'
                        }`}>
                          {STATUS_LABELS[order.status] ?? order.status}
                        </span>
                      </div>
                      <p className="text-sm text-gray-500 mb-2">{order.offer.business.name}</p>
                      <div className="flex justify-between items-center">
                        <span className="font-bold text-green-600">{order.totalPrice} MAD</span>
                        <span className="text-xs text-gray-400">#{order.id.slice(0, 8)}</span>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* QR Code Details */}
            <div className="md:sticky md:top-24 h-fit">
              {selectedOrder ? (
                <div className="bg-white rounded-3xl p-8 border border-gray-100 shadow-sm text-center">
                  <h2 className="text-xl font-bold mb-6">Votre QR Code</h2>
                  
                  <div className="bg-white p-6 rounded-3xl border-2 border-dashed border-gray-200 inline-block mb-6">
                    <QRCode value={selectedOrder.qrCode} size={200} />
                  </div>

                  <div className="text-sm font-mono text-gray-400 mb-8 tracking-widest uppercase">
                    {selectedOrder.qrCode}
                  </div>

                  <div className="space-y-4 text-left">
                    <div className="flex items-center gap-3 p-3 bg-gray-50 rounded-2xl">
                      <Clock size={20} className="text-gray-400" />
                      <div>
                        <p className="text-[10px] text-gray-500 font-bold uppercase">Heure de collecte</p>
                        <p className="text-sm font-bold">
                          {new Date(selectedOrder.offer.pickupStart).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} - {new Date(selectedOrder.offer.pickupEnd).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-3 p-3 bg-gray-50 rounded-2xl">
                      <MapPin size={20} className="text-gray-400" />
                      <div>
                        <p className="text-[10px] text-gray-500 font-bold uppercase">Adresse</p>
                        <p className="text-sm font-bold truncate">{selectedOrder.offer.business.address}</p>
                      </div>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="bg-gray-50 rounded-3xl p-12 border border-dashed border-gray-200 text-center">
                  <QrIcon size={48} className="mx-auto text-gray-300 mb-4" />
                  <p className="text-gray-500">Sélectionnez une réservation pour voir son QR Code</p>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </main>
  );
}
