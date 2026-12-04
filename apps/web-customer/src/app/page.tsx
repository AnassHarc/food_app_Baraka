'use client';

import { useEffect, useState } from 'react';
import Image from 'next/image';
import { ChevronRight, Search } from 'lucide-react';
import Header from '@/components/Header';
import ProductCard from '@/components/ProductCard';
import { getApiErrorMessage, offersApi } from '@shared/api/index';

interface Offer {
  id: string;
  title: string;
  originalPrice: number;
  discountedPrice: number;
  pickupStart: string;
  pickupEnd: string;
  quantity: number;
  imageUrls: string[];
  business: {
    name: string;
    city?: { name: string } | null;
  };
}

interface Category {
  id: string;
  name: string;
}

const FALLBACK_IMAGE =
  'https://images.unsplash.com/photo-1509440159596-0249088772ff?w=800&q=80';

function formatTimeRange(start: string, end: string) {
  const options: Intl.DateTimeFormatOptions = {
    hour: '2-digit',
    minute: '2-digit',
  };

  return `${new Date(start).toLocaleTimeString('fr-MA', options)} - ${new Date(end).toLocaleTimeString('fr-MA', options)}`;
}

export default function Home() {
  const [offers, setOffers] = useState<Offer[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [searchInput, setSearchInput] = useState('');
  const [query, setQuery] = useState('');
  const [reloadKey, setReloadKey] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    offersApi
      .getCategories()
      .then((response) => setCategories(response.data))
      .catch(() => {
        // Categories are a convenience; offers can still be browsed without them.
      });
  }, []);

  useEffect(() => {
    let cancelled = false;
    const fetchOffers = async () => {
      setLoading(true);
      setError(null);

      try {
        const response = await offersApi.getAll({
          ...(selectedCategory !== 'all'
            ? { categoryId: selectedCategory }
            : {}),
          ...(query ? { q: query } : {}),
        });

        if (!cancelled) {
          setOffers(response.data);
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            getApiErrorMessage(
              err,
              'Impossible de charger les offres pour le moment.',
            ),
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    fetchOffers();

    return () => {
      cancelled = true;
    };
  }, [selectedCategory, query, reloadKey]);

  const resetFilters = () => {
    setSelectedCategory('all');
    setSearchInput('');
    setQuery('');
    document.getElementById('offers')?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <main className="min-h-screen bg-gray-50">
      <Header />

      <section className="bg-green-600 text-white py-12 px-4">
        <div className="container mx-auto max-w-6xl">
          <div className="max-w-2xl">
            <h1 className="text-4xl md:text-5xl font-extrabold mb-6 leading-tight">
              Sauvez de délicieux repas à prix réduit.
            </h1>
            <p className="text-lg text-green-50 mb-8">
              Aidez-nous à réduire le gaspillage alimentaire au Maroc tout en
              économisant sur vos restaurants et commerces préférés.
            </p>

            <form
              onSubmit={(event) => {
                event.preventDefault();
                setQuery(searchInput.trim());
                document
                  .getElementById('offers')
                  ?.scrollIntoView({ behavior: 'smooth' });
              }}
              className="flex gap-2 bg-white rounded-2xl p-2 mb-6 max-w-xl shadow-lg"
            >
              <div className="relative flex-1">
                <Search
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
                  size={20}
                />
                <input
                  type="search"
                  value={searchInput}
                  onChange={(event) => setSearchInput(event.target.value)}
                  placeholder="Rechercher un panier, un commerce..."
                  className="w-full pl-11 pr-4 py-3 text-gray-900 rounded-xl outline-none focus:ring-2 focus:ring-green-600/20"
                />
              </div>
              <button
                type="submit"
                className="bg-green-600 text-white font-bold px-6 rounded-xl hover:bg-green-700 transition-colors"
              >
                Chercher
              </button>
            </form>

            <div className="flex flex-col sm:flex-row gap-4">
              <a
                href="#offers"
                className="bg-white text-green-600 text-center font-bold px-8 py-4 rounded-2xl hover:bg-gray-100 transition-colors shadow-lg"
              >
                Découvrir les offres
              </a>
              <a
                href="#how-it-works"
                className="bg-green-700 text-white text-center font-bold px-8 py-4 rounded-2xl hover:bg-green-800 transition-colors border border-green-500/30"
              >
                Comment ça marche ?
              </a>
            </div>
          </div>
        </div>
      </section>

      <section className="py-10 px-4 overflow-x-auto">
        <div className="container mx-auto max-w-6xl">
          <div className="flex gap-3 min-w-max pb-2">
            <button
              onClick={() => setSelectedCategory('all')}
              className={`px-6 py-2 rounded-full text-sm font-semibold transition-colors ${
                selectedCategory === 'all'
                  ? 'bg-green-600 text-white'
                  : 'bg-white text-gray-600 border border-gray-200 hover:border-green-600'
              }`}
            >
              Tout
            </button>
            {categories.map((category) => (
              <button
                key={category.id}
                onClick={() => setSelectedCategory(category.id)}
                className={`px-6 py-2 rounded-full text-sm font-semibold transition-colors ${
                  selectedCategory === category.id
                    ? 'bg-green-600 text-white'
                    : 'bg-white text-gray-600 border border-gray-200 hover:border-green-600'
                }`}
              >
                {category.name}
              </button>
            ))}
          </div>
        </div>
      </section>

      <section id="offers" className="pb-20 px-4 scroll-mt-24">
        <div className="container mx-auto max-w-6xl">
          <div className="flex justify-between items-center mb-8 gap-4">
            <div>
              <h2 className="text-2xl font-bold text-gray-900">
                {query ? `Résultats pour « ${query} »` : 'À proximité de vous'}
              </h2>
              {!loading && (
                <p className="text-sm text-gray-500 mt-1">
                  {offers.length} panier(s) disponible(s)
                </p>
              )}
            </div>
            <button
              onClick={resetFilters}
              className="text-green-600 font-semibold flex items-center gap-1 hover:underline shrink-0"
            >
              Voir tout <ChevronRight size={20} />
            </button>
          </div>

          {error && (
            <div className="mb-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 p-4 bg-red-50 text-red-600 rounded-2xl text-sm font-medium">
              <span>{error}</span>
              <button
                onClick={() => setReloadKey((value) => value + 1)}
                className="font-bold underline"
              >
                Réessayer
              </button>
            </div>
          )}

          {loading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {[1, 2, 3, 4].map((i) => (
                <div
                  key={i}
                  className="bg-gray-200 animate-pulse h-80 rounded-2xl"
                ></div>
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {offers.length > 0 ? (
                offers.map((offer) => (
                  <ProductCard
                    key={offer.id}
                    id={offer.id}
                    title={offer.title}
                    businessName={offer.business.name}
                    originalPrice={offer.originalPrice}
                    discountedPrice={offer.discountedPrice}
                    pickupTime={formatTimeRange(
                      offer.pickupStart,
                      offer.pickupEnd,
                    )}
                    distance={offer.business.city?.name ?? 'Maroc'}
                    imageUrl={offer.imageUrls?.[0] || FALLBACK_IMAGE}
                  />
                ))
              ) : (
                <div className="col-span-full py-12 text-center bg-white rounded-3xl border border-dashed border-gray-200">
                  <p className="text-gray-500 font-medium">
                    Aucune offre ne correspond à votre recherche pour le moment.
                  </p>
                  <button
                    onClick={resetFilters}
                    className="mt-4 text-green-600 font-bold"
                  >
                    Voir toutes les offres
                  </button>
                </div>
              )}
            </div>
          )}

          <div
            id="how-it-works"
            className="mt-16 grid grid-cols-1 md:grid-cols-3 gap-6 scroll-mt-24"
          >
            {[
              {
                step: '1',
                title: 'Découvrez',
                text: 'Trouvez un panier surprise près de chez vous à petit prix.',
              },
              {
                step: '2',
                title: 'Réservez',
                text: 'Réservez en quelques secondes et recevez votre QR code.',
              },
              {
                step: '3',
                title: 'Récupérez',
                text: 'Présentez votre QR code au commerce pendant la plage horaire.',
              },
            ].map((item) => (
              <div
                key={item.step}
                className="bg-white rounded-3xl p-6 border border-gray-100 shadow-sm"
              >
                <div className="w-10 h-10 rounded-full bg-green-100 text-green-700 font-bold flex items-center justify-center mb-4">
                  {item.step}
                </div>
                <h3 className="text-lg font-bold text-gray-900 mb-2">
                  {item.title}
                </h3>
                <p className="text-sm text-gray-600">{item.text}</p>
              </div>
            ))}
          </div>

          <div className="mt-16 bg-white rounded-3xl p-8 md:p-12 border border-orange-100 flex flex-col md:flex-row items-center gap-8">
            <div className="flex-1">
              <span className="text-orange-600 font-bold text-sm uppercase tracking-wider mb-2 block">
                Impact Baraka
              </span>
              <h2 className="text-3xl font-bold text-gray-900 mb-4">
                Rejoignez le mouvement anti-gaspi au Maroc
              </h2>
              <p className="text-gray-600 mb-6">
                Chaque panier sauvé, c&apos;est environ 2.5kg de CO2e évités.
                Ensemble, préservons les ressources de notre beau pays.
              </p>
              <div className="flex gap-8">
                <div>
                  <div className="text-3xl font-bold text-green-600">12.5k</div>
                  <div className="text-sm text-gray-500">Paniers sauvés</div>
                </div>
                <div>
                  <div className="text-3xl font-bold text-green-600">31.2t</div>
                  <div className="text-sm text-gray-500">CO2e économisés</div>
                </div>
              </div>
            </div>
            <div className="flex-1 w-full max-w-md">
              <div className="relative aspect-video rounded-2xl overflow-hidden shadow-2xl rotate-2">
                <Image
                  src="https://images.unsplash.com/photo-1542838132-92c53300491e?w=800&q=80"
                  alt="Impact alimentaire"
                  fill
                  sizes="(max-width: 768px) 100vw, 400px"
                  className="object-cover"
                />
              </div>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
