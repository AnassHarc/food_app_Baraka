'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Image from 'next/image';
import Header from '@/components/Header';
import {
  ArrowLeft,
  Clock,
  Heart,
  Info,
  MapPin,
  Minus,
  Plus,
  Share2,
} from 'lucide-react';
import { getApiErrorMessage, offersApi, reservationsApi } from '@shared/api/index';
import { getToken } from '@shared/auth/index';

interface OfferDetails {
  id: string;
  title: string;
  description: string | null;
  originalPrice: number;
  discountedPrice: number;
  pickupStart: string;
  pickupEnd: string;
  quantity: number;
  imageUrls: string[];
  business: {
    name: string;
    address: string;
    city?: { name: string } | null;
  };
}

export default function OfferDetailsClient({ id }: { id: string }) {
  const router = useRouter();
  const [offer, setOffer] = useState<OfferDetails | null>(null);
  const [quantity, setQuantity] = useState(1);
  const [loading, setLoading] = useState(true);
  const [reserving, setReserving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [favorite, setFavorite] = useState(false);

  useEffect(() => {
    let cancelled = false;

    const fetchOffer = async () => {
      setLoading(true);
      setError(null);

      try {
        const response = await offersApi.getOne(id);
        if (!cancelled) {
          setOffer(response.data);
        }
      } catch (err) {
        if (!cancelled) {
          setError(getApiErrorMessage(err, 'Cette offre est introuvable.'));
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    fetchOffer();

    return () => {
      cancelled = true;
    };
  }, [id]);

  const handleShare = async () => {
    if (!offer) return;

    const url = window.location.href;

    try {
      if (navigator.share) {
        await navigator.share({ title: offer.title, url });
      } else {
        await navigator.clipboard.writeText(url);
        alert('Lien copié dans le presse-papiers !');
      }
    } catch {
      // The user cancelled the share sheet: nothing to do.
    }
  };

  const handleReserve = async () => {
    if (!offer) return;

    if (!getToken()) {
      router.push('/login');
      return;
    }

    setReserving(true);
    setError(null);

    try {
      await reservationsApi.create({
        offerId: offer.id,
        quantity,
        paymentMethod: 'CASH_ON_PICKUP',
      });
      router.push('/orders');
    } catch (err) {
      setError(
        getApiErrorMessage(
          err,
          'La réservation a échoué. Veuillez réessayer.',
        ),
      );
    } finally {
      setReserving(false);
    }
  };

  if (loading) {
    return (
      <main className="min-h-screen bg-white">
        <Header />
        <div className="flex items-center justify-center h-[60vh]">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-green-600"></div>
        </div>
      </main>
    );
  }

  if (!offer) {
    return (
      <main className="min-h-screen bg-white">
        <Header />
        <div className="text-center py-20 px-4">
          <h2 className="text-2xl font-bold text-gray-900">
            {error ?? 'Offre non trouvée'}
          </h2>
          <button
            onClick={() => router.push('/')}
            className="mt-4 text-green-600 font-bold"
          >
            Retour à l&apos;accueil
          </button>
        </div>
      </main>
    );
  }

  const soldOut = offer.quantity <= 0;

  return (
    <main className="min-h-screen bg-white pb-28">
      <Header />

      <div className="relative h-[40vh] w-full">
        <Image
          src={
            offer.imageUrls?.[0] ||
            'https://images.unsplash.com/photo-1509440159596-0249088772ff?w=1200&q=80'
          }
          alt={offer.title}
          fill
          sizes="100vw"
          priority
          className="object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/30 to-transparent" />
        <div className="absolute top-4 left-4 flex gap-2 z-10">
          <button
            onClick={() => router.back()}
            aria-label="Retour"
            className="bg-white/90 backdrop-blur-sm p-2 rounded-full shadow-lg"
          >
            <ArrowLeft size={20} />
          </button>
        </div>
        <div className="absolute top-4 right-4 flex gap-2 z-10">
          <button
            onClick={handleShare}
            aria-label="Partager"
            className="bg-white/90 backdrop-blur-sm p-2 rounded-full shadow-lg"
          >
            <Share2 size={20} />
          </button>
          <button
            onClick={() => setFavorite((value) => !value)}
            aria-label="Ajouter aux favoris"
            className={`bg-white/90 backdrop-blur-sm p-2 rounded-full shadow-lg transition-colors ${
              favorite ? 'text-red-500' : 'text-gray-700'
            }`}
          >
            <Heart size={20} fill={favorite ? 'currentColor' : 'none'} />
          </button>
        </div>
      </div>

      <div className="container mx-auto max-w-3xl px-4 py-8">
        <div className="flex justify-between items-start gap-4 mb-6">
          <div>
            <h1 className="text-3xl font-bold text-gray-900 mb-2">
              {offer.title}
            </h1>
            <div className="flex items-center gap-2 text-gray-600">
              <span className="font-bold text-green-600">
                {offer.business.name}
              </span>
              {offer.business.city?.name && (
                <>
                  <span>•</span>
                  <span className="text-sm">{offer.business.city.name}</span>
                </>
              )}
            </div>
          </div>
          <div className="text-right shrink-0">
            <div className="text-3xl font-bold text-green-600">
              {offer.discountedPrice} MAD
            </div>
            <div className="text-sm text-gray-400 line-through">
              {offer.originalPrice} MAD
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-8">
          <div className="flex items-center gap-3 p-4 bg-orange-50 rounded-2xl border border-orange-100">
            <Clock className="text-orange-600" size={24} />
            <div>
              <p className="text-xs text-orange-700 font-bold uppercase tracking-wider">
                Collecte
              </p>
              <p className="text-sm font-bold text-gray-900">
                {new Date(offer.pickupStart).toLocaleDateString('fr-MA', {
                  weekday: 'short',
                  day: 'numeric',
                  month: 'short',
                })}{' '}
                •{' '}
                {new Date(offer.pickupStart).toLocaleTimeString('fr-MA', {
                  hour: '2-digit',
                  minute: '2-digit',
                })}{' '}
                -{' '}
                {new Date(offer.pickupEnd).toLocaleTimeString('fr-MA', {
                  hour: '2-digit',
                  minute: '2-digit',
                })}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-3 p-4 bg-green-50 rounded-2xl border border-green-100">
            <MapPin className="text-green-600" size={24} />
            <div className="min-w-0">
              <p className="text-xs text-green-700 font-bold uppercase tracking-wider">
                Adresse
              </p>
              <p className="text-sm font-bold text-gray-900 truncate">
                {offer.business.address}
              </p>
            </div>
          </div>
        </div>

        <div className="mb-8">
          <h2 className="text-xl font-bold text-gray-900 mb-4">Description</h2>
          <p className="text-gray-600 leading-relaxed">
            {offer.description || 'Pas de description disponible.'}
          </p>
        </div>

        <div className="flex items-center gap-2 p-4 bg-blue-50 text-blue-700 rounded-2xl border border-blue-100 mb-8">
          <Info size={20} />
          <p className="text-sm">
            En réservant ce panier, vous sauvez des aliments du gaspillage !
            {soldOut
              ? ' Ce panier est malheureusement épuisé.'
              : ` Il reste ${offer.quantity} panier(s).`}
          </p>
        </div>

        {error && (
          <div className="mb-8 p-4 bg-red-50 text-red-600 rounded-2xl text-sm font-medium">
            {error}
          </div>
        )}
      </div>

      <div className="fixed bottom-0 left-0 right-0 bg-white border-t border-gray-100 p-4 z-50">
        <div className="container mx-auto max-w-3xl flex items-center justify-between gap-4">
          <div className="flex items-center gap-4 bg-gray-50 p-2 rounded-2xl border border-gray-200">
            <button
              onClick={() => setQuantity((value) => Math.max(1, value - 1))}
              disabled={quantity <= 1}
              aria-label="Diminuer la quantité"
              className="w-10 h-10 flex items-center justify-center bg-white rounded-xl shadow-sm hover:bg-gray-50 disabled:opacity-40"
            >
              <Minus size={20} />
            </button>
            <span className="font-bold text-lg w-4 text-center">{quantity}</span>
            <button
              onClick={() =>
                setQuantity((value) => Math.min(offer.quantity, value + 1))
              }
              disabled={quantity >= offer.quantity}
              aria-label="Augmenter la quantité"
              className="w-10 h-10 flex items-center justify-center bg-white rounded-xl shadow-sm hover:bg-gray-50 disabled:opacity-40"
            >
              <Plus size={20} />
            </button>
          </div>

          <button
            onClick={handleReserve}
            disabled={reserving || soldOut}
            className="flex-1 bg-green-600 text-white font-bold py-4 rounded-2xl hover:bg-green-700 transition-colors shadow-lg disabled:opacity-50"
          >
            {soldOut
              ? 'Épuisé'
              : reserving
                ? 'Réservation...'
                : `Réserver pour ${(offer.discountedPrice * quantity).toFixed(2)} MAD`}
          </button>
        </div>
      </div>
    </main>
  );
}
