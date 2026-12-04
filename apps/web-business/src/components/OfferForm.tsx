'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Save, ShoppingBag, Clock, Tag, Info } from 'lucide-react';
import { getApiErrorMessage, offersApi } from '@shared/api/index';

interface Category {
  id: string;
  name: string;
}

export interface OfferFormInitialValues {
  id: string;
  title: string;
  description: string | null;
  categoryId: string;
  originalPrice: number;
  discountedPrice: number;
  quantity: number;
  pickupStart: string;
  pickupEnd: string;
  imageUrls: string[];
}

function toLocalInput(value: string) {
  const date = new Date(value);
  const offset = date.getTimezoneOffset();
  const local = new Date(date.getTime() - offset * 60 * 1000);
  return local.toISOString().slice(0, 16);
}

const DEFAULT_IMAGE =
  'https://images.unsplash.com/photo-1509440159596-0249088772ff?w=800&q=80';

export default function OfferForm({
  offer,
}: {
  offer?: OfferFormInitialValues;
}) {
  const router = useRouter();
  const isEdit = Boolean(offer);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [formData, setFormData] = useState({
    title: offer?.title ?? '',
    description: offer?.description ?? '',
    originalPrice: offer ? String(offer.originalPrice) : '',
    discountedPrice: offer ? String(offer.discountedPrice) : '',
    quantity: offer ? String(offer.quantity) : '',
    pickupStart: offer ? toLocalInput(offer.pickupStart) : '',
    pickupEnd: offer ? toLocalInput(offer.pickupEnd) : '',
    categoryId: offer?.categoryId ?? '',
    imageUrl: offer?.imageUrls?.[0] ?? '',
  });

  useEffect(() => {
    offersApi
      .getCategories()
      .then((response) => {
        setCategories(response.data);
        setFormData((current) =>
          current.categoryId || response.data.length === 0
            ? current
            : { ...current, categoryId: response.data[0].id },
        );
      })
      .catch(() => {
        setError(
          'Impossible de charger les catégories. Vérifiez votre connexion.',
        );
      });
  }, []);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setLoading(true);
    setError(null);

    try {
      const payload = {
        title: formData.title.trim(),
        description: formData.description.trim() || undefined,
        categoryId: formData.categoryId,
        originalPrice: Number(formData.originalPrice),
        discountedPrice: Number(formData.discountedPrice),
        quantity: Number(formData.quantity),
        pickupStart: new Date(formData.pickupStart).toISOString(),
        pickupEnd: new Date(formData.pickupEnd).toISOString(),
        imageUrls: [formData.imageUrl.trim() || DEFAULT_IMAGE],
      };

      if (offer) {
        await offersApi.update(offer.id, payload);
      } else {
        await offersApi.create(payload);
      }

      router.push('/offers');
      router.refresh();
    } catch (err) {
      setError(
        getApiErrorMessage(
          err,
          isEdit
            ? 'Impossible de mettre à jour ce panier.'
            : 'Impossible de créer ce panier.',
        ),
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-4xl">
      {error && (
        <div className="mb-6 p-4 bg-red-50 text-red-600 rounded-2xl text-sm font-medium">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="space-y-6">
            <div className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm space-y-4">
              <h2 className="font-bold text-gray-900 flex items-center gap-2">
                <ShoppingBag size={20} className="text-green-600" />
                Informations Générales
              </h2>

              <div>
                <label
                  htmlFor="title"
                  className="block text-sm font-bold text-gray-700 mb-2"
                >
                  Titre du panier
                </label>
                <input
                  id="title"
                  type="text"
                  required
                  minLength={3}
                  placeholder="Ex: Panier Surprise Viennoiserie"
                  className="w-full px-4 py-3 bg-gray-50 border border-gray-100 rounded-xl focus:outline-none focus:ring-2 focus:ring-green-600/20 focus:bg-white transition-all"
                  value={formData.title}
                  onChange={(event) =>
                    setFormData({ ...formData, title: event.target.value })
                  }
                />
              </div>

              <div>
                <label
                  htmlFor="category"
                  className="block text-sm font-bold text-gray-700 mb-2"
                >
                  Catégorie
                </label>
                <select
                  id="category"
                  required
                  className="w-full px-4 py-3 bg-gray-50 border border-gray-100 rounded-xl focus:outline-none focus:ring-2 focus:ring-green-600/20 focus:bg-white transition-all"
                  value={formData.categoryId}
                  onChange={(event) =>
                    setFormData({ ...formData, categoryId: event.target.value })
                  }
                >
                  <option value="" disabled>
                    Choisir une catégorie
                  </option>
                  {categories.map((category) => (
                    <option key={category.id} value={category.id}>
                      {category.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="description"
                  className="block text-sm font-bold text-gray-700 mb-2"
                >
                  Description (optionnel)
                </label>
                <textarea
                  id="description"
                  rows={4}
                  placeholder="Que contient ce panier ? (croissants, pains, etc.)"
                  className="w-full px-4 py-3 bg-gray-50 border border-gray-100 rounded-xl focus:outline-none focus:ring-2 focus:ring-green-600/20 focus:bg-white transition-all resize-none"
                  value={formData.description}
                  onChange={(event) =>
                    setFormData({
                      ...formData,
                      description: event.target.value,
                    })
                  }
                />
              </div>
            </div>

            <div className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm space-y-4">
              <h2 className="font-bold text-gray-900 flex items-center gap-2">
                <Clock size={20} className="text-orange-600" />
                Horaires de Collecte
              </h2>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="pickupStart"
                    className="block text-sm font-bold text-gray-700 mb-2"
                  >
                    Début
                  </label>
                  <input
                    id="pickupStart"
                    type="datetime-local"
                    required
                    className="w-full px-4 py-3 bg-gray-50 border border-gray-100 rounded-xl focus:outline-none focus:ring-2 focus:ring-green-600/20 focus:bg-white transition-all"
                    value={formData.pickupStart}
                    onChange={(event) =>
                      setFormData({
                        ...formData,
                        pickupStart: event.target.value,
                      })
                    }
                  />
                </div>
                <div>
                  <label
                    htmlFor="pickupEnd"
                    className="block text-sm font-bold text-gray-700 mb-2"
                  >
                    Fin
                  </label>
                  <input
                    id="pickupEnd"
                    type="datetime-local"
                    required
                    className="w-full px-4 py-3 bg-gray-50 border border-gray-100 rounded-xl focus:outline-none focus:ring-2 focus:ring-green-600/20 focus:bg-white transition-all"
                    value={formData.pickupEnd}
                    onChange={(event) =>
                      setFormData({
                        ...formData,
                        pickupEnd: event.target.value,
                      })
                    }
                  />
                </div>
              </div>
            </div>
          </div>

          <div className="space-y-6">
            <div className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm space-y-4">
              <h2 className="font-bold text-gray-900 flex items-center gap-2">
                <Tag size={20} className="text-blue-600" />
                Prix et Quantité
              </h2>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="originalPrice"
                    className="block text-sm font-bold text-gray-700 mb-2"
                  >
                    Prix Original
                  </label>
                  <div className="relative">
                    <input
                      id="originalPrice"
                      type="number"
                      required
                      min={1}
                      step="0.01"
                      placeholder="90"
                      className="w-full pl-4 pr-12 py-3 bg-gray-50 border border-gray-100 rounded-xl focus:outline-none focus:ring-2 focus:ring-green-600/20 focus:bg-white transition-all"
                      value={formData.originalPrice}
                      onChange={(event) =>
                        setFormData({
                          ...formData,
                          originalPrice: event.target.value,
                        })
                      }
                    />
                    <span className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 text-xs font-bold">
                      MAD
                    </span>
                  </div>
                </div>
                <div>
                  <label
                    htmlFor="discountedPrice"
                    className="block text-sm font-bold text-gray-700 mb-2"
                  >
                    Prix Baraka
                  </label>
                  <div className="relative">
                    <input
                      id="discountedPrice"
                      type="number"
                      required
                      min={1}
                      step="0.01"
                      placeholder="30"
                      className="w-full pl-4 pr-12 py-3 bg-gray-50 border border-gray-100 rounded-xl focus:outline-none focus:ring-2 focus:ring-green-600/20 focus:bg-white transition-all font-bold text-green-600"
                      value={formData.discountedPrice}
                      onChange={(event) =>
                        setFormData({
                          ...formData,
                          discountedPrice: event.target.value,
                        })
                      }
                    />
                    <span className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 text-xs font-bold">
                      MAD
                    </span>
                  </div>
                </div>
              </div>

              <div>
                <label
                  htmlFor="quantity"
                  className="block text-sm font-bold text-gray-700 mb-2"
                >
                  Nombre de paniers
                </label>
                <input
                  id="quantity"
                  type="number"
                  required
                  min={1}
                  step={1}
                  placeholder="5"
                  className="w-full px-4 py-3 bg-gray-50 border border-gray-100 rounded-xl focus:outline-none focus:ring-2 focus:ring-green-600/20 focus:bg-white transition-all"
                  value={formData.quantity}
                  onChange={(event) =>
                    setFormData({ ...formData, quantity: event.target.value })
                  }
                />
              </div>

              <div>
                <label
                  htmlFor="imageUrl"
                  className="block text-sm font-bold text-gray-700 mb-2"
                >
                  Image (URL, optionnel)
                </label>
                <input
                  id="imageUrl"
                  type="url"
                  placeholder="https://..."
                  className="w-full px-4 py-3 bg-gray-50 border border-gray-100 rounded-xl focus:outline-none focus:ring-2 focus:ring-green-600/20 focus:bg-white transition-all"
                  value={formData.imageUrl}
                  onChange={(event) =>
                    setFormData({ ...formData, imageUrl: event.target.value })
                  }
                />
              </div>
            </div>

            <div className="bg-blue-50 p-6 rounded-2xl border border-blue-100 space-y-3">
              <div className="flex items-center gap-2 text-blue-800 font-bold">
                <Info size={20} />
                Conseil Anti-gaspi
              </div>
              <p className="text-sm text-blue-700 leading-relaxed">
                Les paniers avec une réduction de 60% ou plus sont sauvés 3x
                plus vite ! Pensez à proposer un prix attractif pour maximiser
                votre impact.
              </p>
            </div>
          </div>
        </div>

        <div className="flex justify-end gap-4 pt-4">
          <Link
            href="/offers"
            className="px-8 py-4 text-gray-600 font-bold hover:bg-gray-100 rounded-2xl transition-colors"
          >
            Annuler
          </Link>
          <button
            type="submit"
            disabled={loading || !formData.categoryId}
            className="bg-green-600 text-white font-bold px-12 py-4 rounded-2xl hover:bg-green-700 transition-colors shadow-lg flex items-center gap-2 disabled:opacity-50"
          >
            {loading ? (
              isEdit ? 'Enregistrement...' : 'Création...'
            ) : (
              <>
                <Save size={20} />
                {isEdit ? 'Enregistrer' : 'Mettre en vente'}
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
}
