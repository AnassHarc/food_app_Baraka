'use client';

import { useEffect, useState } from 'react';
import Sidebar from '@/components/Sidebar';
import { CreditCard, TrendingUp, Wallet, Percent } from 'lucide-react';
import { adminApi, getApiErrorMessage } from '@shared/api/index';
import { useRequireRole } from '@/hooks/useRequireRole';

interface PaymentGroup {
  total: number;
  count: number;
}

interface FinanceData {
  collectedRevenue: number;
  paymentTotals: Record<string, PaymentGroup>;
  payouts: Array<{
    id: string;
    amount: number;
    status: string;
    processedAt: string | null;
    createdAt: string;
    business: { id: string; name: string };
  }>;
  commissions: Array<{
    id: string;
    rate: number;
    createdAt: string;
    business: { id: string; name: string };
  }>;
}

const PAYMENT_LABELS: Record<string, string> = {
  PENDING: 'En attente',
  PAID: 'Payé',
  FAILED: 'Échoué',
  REFUNDED: 'Remboursé',
};

export default function FinancesPage() {
  const ready = useRequireRole('ADMIN');
  const [data, setData] = useState<FinanceData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!ready) return;

    adminApi
      .getFinances()
      .then((response) => setData(response.data))
      .catch((err) =>
        setError(
          getApiErrorMessage(err, 'Impossible de charger les finances.'),
        ),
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

  const paymentGroups = Object.entries(data?.paymentTotals ?? {});
  const totalPayouts = (data?.payouts ?? []).reduce(
    (sum, payout) => sum + payout.amount,
    0,
  );

  return (
    <div className="flex min-h-screen bg-slate-50">
      <Sidebar />

      <main className="flex-1 p-8">
        <header className="mb-8">
          <h1 className="text-2xl font-bold text-slate-900">Finances</h1>
          <p className="text-slate-500">
            Aperçu des revenus, paiements et reversements de la plateforme.
          </p>
        </header>

        {error && (
          <div className="mb-6 p-4 bg-red-50 text-red-600 rounded-2xl text-sm font-medium">
            {error}
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm">
            <div className="bg-green-50 text-green-600 w-12 h-12 rounded-xl flex items-center justify-center mb-4">
              <TrendingUp size={24} />
            </div>
            <p className="text-sm text-slate-500 mb-1">Revenus collectés</p>
            <p className="text-2xl font-bold text-slate-900">
              {data?.collectedRevenue ?? 0} MAD
            </p>
          </div>
          <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm">
            <div className="bg-blue-50 text-blue-600 w-12 h-12 rounded-xl flex items-center justify-center mb-4">
              <Wallet size={24} />
            </div>
            <p className="text-sm text-slate-500 mb-1">Total reversements</p>
            <p className="text-2xl font-bold text-slate-900">
              {totalPayouts.toFixed(2)} MAD
            </p>
          </div>
          <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm">
            <div className="bg-purple-50 text-purple-600 w-12 h-12 rounded-xl flex items-center justify-center mb-4">
              <CreditCard size={24} />
            </div>
            <p className="text-sm text-slate-500 mb-1">Paiements enregistrés</p>
            <p className="text-2xl font-bold text-slate-900">
              {paymentGroups.reduce((sum, [, group]) => sum + group.count, 0)}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-8">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="p-6 border-b border-slate-100">
              <h2 className="font-bold text-slate-900">Paiements par statut</h2>
            </div>
            {paymentGroups.length === 0 ? (
              <p className="p-8 text-sm text-slate-500">
                Aucun paiement enregistré.
              </p>
            ) : (
              <ul className="divide-y divide-slate-100">
                {paymentGroups.map(([status, group]) => (
                  <li
                    key={status}
                    className="px-6 py-4 flex items-center justify-between"
                  >
                    <span className="text-sm font-medium text-slate-700">
                      {PAYMENT_LABELS[status] ?? status}
                    </span>
                    <span className="text-sm text-slate-500">
                      {group.count} •{' '}
                      <span className="font-bold text-slate-900">
                        {group.total} MAD
                      </span>
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="p-6 border-b border-slate-100">
              <h2 className="font-bold text-slate-900">Commissions</h2>
            </div>
            {data && data.commissions.length > 0 ? (
              <ul className="divide-y divide-slate-100">
                {data.commissions.map((commission) => (
                  <li
                    key={commission.id}
                    className="px-6 py-4 flex items-center justify-between"
                  >
                    <span className="text-sm font-medium text-slate-700">
                      {commission.business.name}
                    </span>
                    <span className="flex items-center gap-1 text-sm text-slate-500">
                      <Percent size={14} />
                      {commission.rate}% •{' '}
                      {new Date(commission.createdAt).toLocaleDateString(
                        'fr-MA',
                      )}
                    </span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="p-8 text-sm text-slate-500">
                Aucune commission enregistrée.
              </p>
            )}
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="p-6 border-b border-slate-100">
            <h2 className="font-bold text-slate-900">Reversements récents</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead className="bg-slate-50 text-xs text-slate-500 uppercase tracking-wider">
                <tr>
                  <th className="px-6 py-4">Partenaire</th>
                  <th className="px-6 py-4">Montant</th>
                  <th className="px-6 py-4">Statut</th>
                  <th className="px-6 py-4">Créé le</th>
                  <th className="px-6 py-4">Traité le</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {!data || data.payouts.length === 0 ? (
                  <tr>
                    <td
                      colSpan={5}
                      className="px-6 py-10 text-center text-slate-500"
                    >
                      Aucun reversement enregistré.
                    </td>
                  </tr>
                ) : (
                  data.payouts.map((payout) => (
                    <tr key={payout.id} className="hover:bg-slate-50/50">
                      <td className="px-6 py-4 font-medium text-slate-900">
                        {payout.business.name}
                      </td>
                      <td className="px-6 py-4 font-bold text-green-600">
                        {payout.amount} MAD
                      </td>
                      <td className="px-6 py-4 text-slate-600">
                        {payout.status}
                      </td>
                      <td className="px-6 py-4 text-slate-600">
                        {new Date(payout.createdAt).toLocaleDateString('fr-MA')}
                      </td>
                      <td className="px-6 py-4 text-slate-600">
                        {payout.processedAt
                          ? new Date(payout.processedAt).toLocaleDateString(
                              'fr-MA',
                            )
                          : '—'}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </main>
    </div>
  );
}
