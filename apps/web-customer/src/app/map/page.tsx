'use client';

import { useCallback, useEffect, useState } from 'react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { LocateFixed, MapPinned } from 'lucide-react';
import Header from '@/components/Header';
import { getApiErrorMessage, offersApi } from '@shared/api/index';
import type { MapOffer } from '@/components/OfferMap';

const OfferMap = dynamic(() => import('@/components/OfferMap').then((m) => m.OfferMap), {
  ssr: false,
  loading: () => (
    <div className="h-[70vh] w-full rounded-3xl bg-gray-100 flex items-center justify-center">
      <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-green-600" />
    </div>
  ),
});

export default function MapPage() {
  const [offers, setOffers] = useState<MapOffer[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [userLocation, setUserLocation] = useState<[number, number] | null>(null);
  const [geoMessage, setGeoMessage] = useState<string | null>(null);
  const [locating, setLocating] = useState(false);

  useEffect(() => {
    offersApi
      .getAll()
      .then((response) => setOffers(response.data))
      .catch((err) =>
        setError(getApiErrorMessage(err, 'Impossible de charger les offres.')),
      )
      .finally(() => setLoading(false));
  }, []);

  const requestLocation = useCallback(() => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setGeoMessage("La géolocalisation n'est pas disponible sur ce navigateur.");
      return;
    }

    setLocating(true);
    setGeoMessage(null);

    navigator.geolocation.getCurrentPosition(
      (position) => {
        setUserLocation([position.coords.latitude, position.coords.longitude]);
        setGeoMessage('Position détectée.');
        setLocating(false);
      },
      (err) => {
        setGeoMessage(
          err.code === err.PERMISSION_DENIED
            ? 'Accès à la position refusé. Autorisez la géolocalisation dans votre navigateur.'
            : 'Impossible de détecter votre position. Réessayez.',
        );
        setLocating(false);
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 },
    );
  }, []);

  // Auto-request location once when the page opens.
  useEffect(() => {
    requestLocation();
  }, [requestLocation]);

  return (
    <main className="min-h-screen bg-gray-50">
      <Header />

      <section className="container mx-auto max-w-6xl px-4 py-8">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
          <div>
            <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
              <MapPinned size={24} className="text-green-600" />
              Carte des offres
            </h1>
            <p className="text-gray-500">
              Découvrez les paniers surprise près de vous. Partagez votre position pour vous localiser.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={requestLocation}
              disabled={locating}
              className="inline-flex items-center gap-2 bg-green-600 text-white font-bold px-5 py-3 rounded-2xl hover:bg-green-700 transition-colors disabled:opacity-50"
            >
              <LocateFixed size={18} />
              {locating ? 'Localisation...' : 'Me localiser'}
            </button>
            <Link
              href="/"
              className="px-5 py-3 rounded-2xl border border-gray-200 bg-white font-semibold text-gray-700 hover:bg-gray-50"
            >
              Liste
            </Link>
          </div>
        </div>

        {error && (
          <div className="mb-6 p-4 bg-red-50 text-red-600 rounded-2xl text-sm font-medium">
            {error}
          </div>
        )}

        {geoMessage && (
          <div className="mb-6 p-4 bg-blue-50 text-blue-700 rounded-2xl text-sm font-medium">
            {geoMessage}
          </div>
        )}

        {loading ? (
          <div className="h-[70vh] w-full rounded-3xl bg-gray-100 flex items-center justify-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-green-600" />
          </div>
        ) : (
          <OfferMap offers={offers} userLocation={userLocation} />
        )}
      </section>
    </main>
  );
}
