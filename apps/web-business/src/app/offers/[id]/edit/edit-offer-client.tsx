'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import Sidebar from '@/components/Sidebar';
import OfferForm, {
  type OfferFormInitialValues,
} from '@/components/OfferForm';
import { ArrowLeft } from 'lucide-react';
import { businessApi, getApiErrorMessage } from '@shared/api/index';
import { useRequireRole } from '@/hooks/useRequireRole';

export default function EditOfferClient({ offerId }: { offerId: string }) {
  const ready = useRequireRole('BUSINESS');
  const [offer, setOffer] = useState<OfferFormInitialValues | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!ready) return;

    businessApi
      .getOffer(offerId)
      .then((response) => {
        const data = response.data;
        setOffer({
          id: data.id,
          title: data.title,
          description: data.description,
          categoryId: data.categoryId,
          originalPrice: data.originalPrice,
          discountedPrice: data.discountedPrice,
          quantity: data.quantity,
          pickupStart: data.pickupStart,
          pickupEnd: data.pickupEnd,
          imageUrls: data.imageUrls ?? [],
        });
      })
      .catch((err) => {
        setError(getApiErrorMessage(err, 'Impossible de charger ce panier.'));
      });
  }, [ready, offerId]);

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
        <header className="flex items-center gap-4 mb-8">
          <Link
            href="/offers"
            className="p-2 hover:bg-gray-100 rounded-full transition-colors text-gray-500"
          >
            <ArrowLeft size={24} />
          </Link>
          <div>
            <h1 className="text-2xl font-bold text-gray-900">
              Modifier le panier
            </h1>
            <p className="text-gray-500">
              Mettez à jour les informations de votre panier surprise.
            </p>
          </div>
        </header>

        {error ? (
          <div className="p-4 bg-red-50 text-red-600 rounded-2xl text-sm font-medium">
            {error}
          </div>
        ) : offer ? (
          <OfferForm offer={offer} />
        ) : (
          <div className="flex items-center justify-center py-20">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-green-600"></div>
          </div>
        )}
      </main>
    </div>
  );
}
