'use client';

import { useCallback, useEffect, useState } from 'react';
import Sidebar from '@/components/Sidebar';
import { Map, Plus, Building2 } from 'lucide-react';
import { adminApi, getApiErrorMessage } from '@shared/api/index';
import { useRequireRole } from '@/hooks/useRequireRole';

interface City {
  id: string;
  name: string;
  _count: { businesses: number };
}

export default function CitiesPage() {
  const ready = useRequireRole('ADMIN');
  const [cities, setCities] = useState<City[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [saving, setSaving] = useState(false);

  const fetchCities = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const response = await adminApi.getCities();
      setCities(response.data);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Impossible de charger les villes.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!ready) return;
    fetchCities();
  }, [ready, fetchCities]);

  const handleCreate = async (event: React.FormEvent) => {
    event.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) return;

    setSaving(true);
    setError(null);

    try {
      const response = await adminApi.createCity(trimmed);
      setCities((current) => [
        ...current,
        { ...response.data, _count: { businesses: 0 } },
      ]);
      setName('');
    } catch (err) {
      setError(getApiErrorMessage(err, "Impossible d'ajouter cette ville."));
    } finally {
      setSaving(false);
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
          <h1 className="text-2xl font-bold text-slate-900">Villes & Zones</h1>
          <p className="text-slate-500">
            Gérez les villes dans lesquelles Baraka est disponible.
          </p>
        </header>

        {error && (
          <div className="mb-6 p-4 bg-red-50 text-red-600 rounded-2xl text-sm font-medium">
            {error}
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="p-6 border-b border-slate-100">
              <h2 className="font-bold text-slate-900">
                Villes disponibles ({cities.length})
              </h2>
            </div>

            {loading ? (
              <div className="p-8 space-y-3">
                {[1, 2, 3].map((i) => (
                  <div
                    key={i}
                    className="h-12 bg-slate-50 rounded-xl animate-pulse"
                  />
                ))}
              </div>
            ) : cities.length === 0 ? (
              <div className="p-12 text-center text-slate-500">
                <Map className="mx-auto text-slate-200 mb-3" size={40} />
                Aucune ville enregistrée.
              </div>
            ) : (
              <ul className="divide-y divide-slate-100">
                {cities.map((city) => (
                  <li
                    key={city.id}
                    className="px-6 py-4 flex items-center justify-between hover:bg-slate-50/50"
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-green-50 text-green-600 flex items-center justify-center">
                        <Map size={20} />
                      </div>
                      <span className="font-bold text-slate-900">
                        {city.name}
                      </span>
                    </div>
                    <span className="flex items-center gap-1.5 text-xs text-slate-500">
                      <Building2 size={14} />
                      {city._count.businesses} partenaire(s)
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 h-fit">
            <h2 className="font-bold text-slate-900 mb-4 flex items-center gap-2">
              <Plus size={20} className="text-green-600" />
              Ajouter une ville
            </h2>
            <form onSubmit={handleCreate} className="space-y-4">
              <div>
                <label
                  htmlFor="city"
                  className="block text-sm font-bold text-slate-700 mb-2"
                >
                  Nom de la ville
                </label>
                <input
                  id="city"
                  type="text"
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  required
                  minLength={2}
                  maxLength={80}
                  placeholder="Ex: Tanger"
                  className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-green-600/20 focus:bg-white transition-all"
                />
              </div>
              <button
                type="submit"
                disabled={saving}
                className="w-full bg-slate-900 text-white font-bold py-3 rounded-xl hover:bg-slate-800 transition-colors disabled:opacity-50"
              >
                {saving ? 'Ajout...' : 'Ajouter'}
              </button>
            </form>
          </div>
        </div>
      </main>
    </div>
  );
}
