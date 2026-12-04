'use client';

import { useEffect, useState } from 'react';
import Sidebar from '@/components/Sidebar';
import { MessageSquare, Star } from 'lucide-react';
import { adminApi, getApiErrorMessage } from '@shared/api/index';
import { useRequireRole } from '@/hooks/useRequireRole';

interface Review {
  id: string;
  rating: number;
  comment: string | null;
  createdAt: string;
  customer: {
    user: { firstName: string | null; lastName: string | null; email: string };
  };
  business: { id: string; name: string };
}

export default function ReviewsPage() {
  const ready = useRequireRole('ADMIN');
  const [reviews, setReviews] = useState<Review[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!ready) return;

    adminApi
      .getReviews()
      .then((response) => setReviews(response.data))
      .catch((err) =>
        setError(getApiErrorMessage(err, 'Impossible de charger les avis.')),
      )
      .finally(() => setLoading(false));
  }, [ready]);

  if (!ready || loading) {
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
          <h1 className="text-2xl font-bold text-slate-900">
            Avis & Plaintes
          </h1>
          <p className="text-slate-500">
            Consultez les retours laissés par les clients sur les partenaires.
          </p>
        </header>

        {error && (
          <div className="mb-6 p-4 bg-red-50 text-red-600 rounded-2xl text-sm font-medium">
            {error}
          </div>
        )}

        {reviews.length === 0 ? (
          <div className="bg-white p-12 rounded-3xl text-center border border-slate-200 shadow-sm">
            <MessageSquare className="mx-auto text-slate-200 mb-4" size={64} />
            <h2 className="text-xl font-bold text-slate-900 mb-2">
              Aucun avis pour le moment
            </h2>
            <p className="text-slate-500">
              Les avis laissés par les clients apparaîtront ici.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {reviews.map((review) => {
              const author =
                [review.customer?.user?.firstName, review.customer?.user?.lastName]
                  .filter(Boolean)
                  .join(' ') || 'Client';

              return (
                <div
                  key={review.id}
                  className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6"
                >
                  <div className="flex items-start justify-between gap-4 mb-3">
                    <div>
                      <p className="font-bold text-slate-900">{author}</p>
                      <p className="text-xs text-slate-500">
                        {review.customer?.user?.email} • {review.business.name}
                      </p>
                    </div>
                    <span className="flex items-center gap-0.5 text-orange-500 shrink-0">
                      {Array.from({ length: 5 }).map((_, index) => (
                        <Star
                          key={index}
                          size={14}
                          fill={index < review.rating ? 'currentColor' : 'none'}
                          className={
                            index < review.rating
                              ? 'text-orange-500'
                              : 'text-slate-300'
                          }
                        />
                      ))}
                    </span>
                  </div>
                  <p className="text-sm text-slate-600 leading-relaxed">
                    {review.comment || 'Aucun commentaire.'}
                  </p>
                  <p className="mt-4 text-xs text-slate-400">
                    {new Date(review.createdAt).toLocaleDateString('fr-MA', {
                      day: '2-digit',
                      month: 'long',
                      year: 'numeric',
                    })}
                  </p>
                </div>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
}
