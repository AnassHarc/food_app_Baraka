'use client';

import Link from 'next/link';
import Sidebar from '@/components/Sidebar';
import OfferForm from '@/components/OfferForm';
import { ArrowLeft } from 'lucide-react';
import { useRequireRole } from '@/hooks/useRequireRole';

export default function NewOfferPage() {
  const ready = useRequireRole('BUSINESS');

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
            <h1 className="text-2xl font-bold text-gray-900">Nouveau Panier</h1>
            <p className="text-gray-500">
              Ajoutez un nouveau panier surprise pour vos clients.
            </p>
          </div>
        </header>

        <OfferForm />
      </main>
    </div>
  );
}
