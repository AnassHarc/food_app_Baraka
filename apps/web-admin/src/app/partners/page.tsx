'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import Sidebar from '@/components/Sidebar';
import {
  Search,
  CheckCircle2,
  XCircle,
  Clock,
  MapPin,
  Download,
} from 'lucide-react';
import { adminApi, getApiErrorMessage } from '@shared/api/index';
import { useRequireRole } from '@/hooks/useRequireRole';

interface Partner {
  id: string;
  name: string;
  address: string;
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
  createdAt: string;
  city: { name: string } | null;
  user: { email: string; phone: string | null; isVerified: boolean };
  _count: { offers: number };
}

const STATUS_FILTERS = [
  { label: 'Tous', value: '' },
  { label: 'En attente', value: 'PENDING' },
  { label: 'Approuvés', value: 'APPROVED' },
  { label: 'Refusés', value: 'REJECTED' },
] as const;

const STATUS_BADGES = {
  APPROVED: {
    label: 'Approuvé',
    className: 'text-green-600 bg-green-50',
    icon: CheckCircle2,
  },
  PENDING: {
    label: 'En attente',
    className: 'text-orange-600 bg-orange-50',
    icon: Clock,
  },
  REJECTED: {
    label: 'Refusé',
    className: 'text-red-600 bg-red-50',
    icon: XCircle,
  },
} as const;

export default function PartnersPage() {
  const ready = useRequireRole('ADMIN');
  const [partners, setPartners] = useState<Partner[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('');
  const [busyId, setBusyId] = useState<string | null>(null);

  const fetchPartners = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const response = await adminApi.getBusinesses({
        ...(query.trim() ? { q: query.trim() } : {}),
        ...(statusFilter ? { status: statusFilter } : {}),
      });
      setPartners(response.data);
    } catch (err) {
      setError(
        getApiErrorMessage(err, 'Impossible de charger les partenaires.'),
      );
    } finally {
      setLoading(false);
    }
  }, [query, statusFilter]);

  useEffect(() => {
    if (!ready) return;
    const timeout = setTimeout(fetchPartners, 250);
    return () => clearTimeout(timeout);
  }, [ready, fetchPartners]);

  const handleStatus = async (
    id: string,
    status: 'APPROVED' | 'REJECTED' | 'PENDING',
  ) => {
    setBusyId(id);
    setError(null);

    try {
      const response = await adminApi.updateBusinessStatus(id, status);
      setPartners((current) =>
        current.map((partner) =>
          partner.id === id
            ? {
                ...partner,
                status: response.data.status,
                user: { ...partner.user, isVerified: response.data.isApproved },
              }
            : partner,
        ),
      );
    } catch (err) {
      setError(
        getApiErrorMessage(err, 'Impossible de mettre à jour ce partenaire.'),
      );
    } finally {
      setBusyId(null);
    }
  };

  const handleExport = () => {
    const header = ['Nom', 'Email', 'Téléphone', 'Ville', 'Statut', 'Offres'];
    const rows = partners.map((partner) => [
      partner.name,
      partner.user.email,
      partner.user.phone ?? '',
      partner.city?.name ?? '',
      STATUS_BADGES[partner.status].label,
      String(partner._count.offers),
    ]);

    const csv = [header, ...rows]
      .map((row) =>
        row
          .map((value) => `"${String(value).replace(/"/g, '""')}"`)
          .join(','),
      )
      .join('\n');

    const blob = new Blob([`\uFEFF${csv}`], {
      type: 'text/csv;charset=utf-8;',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'baraka-partenaires.csv';
    link.click();
    URL.revokeObjectURL(url);
  };

  const counts = useMemo(
    () => ({
      total: partners.length,
      pending: partners.filter((partner) => partner.status === 'PENDING')
        .length,
    }),
    [partners],
  );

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
        <header className="flex justify-between items-center mb-8 gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">
              Gestion des Partenaires
            </h1>
            <p className="text-slate-500">
              Validez et gérez les établissements partenaires sur la plateforme.
            </p>
          </div>

          <button
            onClick={handleExport}
            disabled={partners.length === 0}
            className="bg-slate-900 text-white font-bold px-6 py-3 rounded-xl hover:bg-slate-800 transition-colors shadow-sm flex items-center gap-2 disabled:opacity-50"
          >
            <Download size={18} />
            Exporter (.csv)
          </button>
        </header>

        {error && (
          <div className="mb-6 flex items-center justify-between gap-4 p-4 bg-red-50 text-red-600 rounded-2xl text-sm font-medium">
            <span>{error}</span>
            <button onClick={fetchPartners} className="font-bold underline">
              Réessayer
            </button>
          </div>
        )}

        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="p-4 border-b border-slate-100 flex flex-col lg:flex-row gap-4 bg-slate-50/50">
            <div className="flex-1 relative">
              <Search
                className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                size={18}
              />
              <input
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Rechercher par nom, ville ou email..."
                className="w-full pl-10 pr-4 py-2 bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-green-600/20 transition-all"
              />
            </div>
            <div className="flex gap-2 flex-wrap">
              {STATUS_FILTERS.map((filter) => (
                <button
                  key={filter.value}
                  onClick={() => setStatusFilter(filter.value)}
                  className={`px-4 py-2 rounded-xl text-sm font-medium border transition-colors ${
                    statusFilter === filter.value
                      ? 'bg-slate-900 text-white border-slate-900'
                      : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  {filter.label}
                </button>
              ))}
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead className="bg-slate-50 text-xs text-slate-500 uppercase tracking-wider">
                <tr>
                  <th className="px-6 py-4">Établissement</th>
                  <th className="px-6 py-4">Ville</th>
                  <th className="px-6 py-4">Offres</th>
                  <th className="px-6 py-4">Inscription</th>
                  <th className="px-6 py-4">Statut</th>
                  <th className="px-6 py-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {loading ? (
                  [1, 2, 3].map((i) => (
                    <tr key={i} className="animate-pulse">
                      <td colSpan={6} className="px-6 py-4 h-16 bg-slate-50/50"></td>
                    </tr>
                  ))
                ) : partners.length === 0 ? (
                  <tr>
                    <td
                      colSpan={6}
                      className="px-6 py-12 text-center text-slate-500"
                    >
                      Aucun partenaire ne correspond à votre recherche.
                    </td>
                  </tr>
                ) : (
                  partners.map((partner) => {
                    const badge = STATUS_BADGES[partner.status];

                    return (
                      <tr
                        key={partner.id}
                        className="hover:bg-slate-50/50 transition-colors"
                      >
                        <td className="px-6 py-4">
                          <div className="font-bold text-slate-900">
                            {partner.name}
                          </div>
                          <div className="text-xs text-slate-500">
                            {partner.user.email}
                          </div>
                        </td>
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-1 text-slate-600">
                            <MapPin size={14} className="text-slate-400" />
                            {partner.city?.name ?? '—'}
                          </div>
                        </td>
                        <td className="px-6 py-4 text-slate-600">
                          {partner._count.offers}
                        </td>
                        <td className="px-6 py-4 text-slate-600">
                          {new Date(partner.createdAt).toLocaleDateString(
                            'fr-MA',
                          )}
                        </td>
                        <td className="px-6 py-4">
                          <span
                            className={`flex items-center gap-1.5 font-bold text-xs px-2.5 py-1 rounded-full w-fit uppercase tracking-wider ${badge.className}`}
                          >
                            <badge.icon size={14} />
                            {badge.label}
                          </span>
                        </td>
                        <td className="px-6 py-4 text-right">
                          <div className="flex justify-end gap-2">
                            {partner.status !== 'APPROVED' && (
                              <button
                                onClick={() =>
                                  handleStatus(partner.id, 'APPROVED')
                                }
                                disabled={busyId === partner.id}
                                title="Approuver"
                                className="p-2 text-green-600 hover:bg-green-50 rounded-lg transition-colors disabled:opacity-40"
                              >
                                <CheckCircle2 size={20} />
                              </button>
                            )}
                            {partner.status !== 'REJECTED' && (
                              <button
                                onClick={() =>
                                  handleStatus(partner.id, 'REJECTED')
                                }
                                disabled={busyId === partner.id}
                                title="Refuser"
                                className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors disabled:opacity-40"
                              >
                                <XCircle size={20} />
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          <div className="p-4 bg-slate-50 border-t border-slate-100 flex justify-between items-center text-xs text-slate-500">
            <span>
              {counts.total} partenaire(s) • {counts.pending} en attente
            </span>
          </div>
        </div>
      </main>
    </div>
  );
}
