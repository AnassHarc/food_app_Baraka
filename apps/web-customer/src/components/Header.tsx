'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { LogOut, MapPin, Search, ShoppingBag, User } from 'lucide-react';
import {
  AUTH_EVENT,
  clearSession,
  getStoredUser,
  type StoredUser,
} from '@shared/auth/index';

const ROLE_LABELS: Record<StoredUser['role'], string> = {
  CUSTOMER: 'Client',
  BUSINESS: 'Partenaire',
  ADMIN: 'Administrateur',
};

export default function Header() {
  const router = useRouter();
  const [user, setUser] = useState<StoredUser | null>(null);

  useEffect(() => {
    const syncUser = () => setUser(getStoredUser());

    syncUser();
    window.addEventListener(AUTH_EVENT, syncUser);
    window.addEventListener('storage', syncUser);

    return () => {
      window.removeEventListener(AUTH_EVENT, syncUser);
      window.removeEventListener('storage', syncUser);
    };
  }, []);

  const handleLogout = () => {
    clearSession();
    setUser(null);
    router.push('/login');
  };

  const displayName =
    [user?.firstName, user?.lastName].filter(Boolean).join(' ') ||
    user?.email ||
    '';

  return (
    <header className="sticky top-0 z-50 w-full bg-white border-b border-gray-100 shadow-sm">
      <div className="container mx-auto px-4 h-16 flex items-center justify-between">
        <div className="flex items-center gap-8">
          <Link href="/" className="flex items-center gap-2">
            <span className="text-2xl font-bold text-green-600">Baraka</span>
          </Link>

          <div className="hidden md:flex items-center gap-2 text-gray-500 bg-gray-50 px-4 py-2 rounded-full border border-gray-100">
            <MapPin size={18} className="text-orange-500" />
            <span className="text-sm">Casablanca, Maroc</span>
          </div>
        </div>

        <div className="flex items-center gap-4">
          <Link
            href="/#offers"
            aria-label="Rechercher des offres"
            className="p-2 text-gray-500 hover:text-green-600 transition-colors"
          >
            <Search size={22} />
          </Link>
          <Link
            href="/map"
            aria-label="Carte des offres"
            className="p-2 text-gray-500 hover:text-green-600 transition-colors"
          >
            <MapPin size={22} />
          </Link>
          <Link
            href="/orders"
            aria-label="Mes réservations"
            className="p-2 text-gray-500 hover:text-green-600 transition-colors relative"
          >
            <ShoppingBag size={22} />
            <span className="absolute top-1 right-1 w-2 h-2 bg-orange-500 rounded-full"></span>
          </Link>

          {user ? (
            <div className="flex items-center gap-3">
              <div className="hidden sm:flex flex-col items-end">
                <span className="text-sm font-bold text-gray-900 truncate max-w-[140px]">
                  {displayName}
                </span>
                <span className="text-[10px] text-gray-500 uppercase tracking-wider">
                  {ROLE_LABELS[user.role]}
                </span>
              </div>
              <button
                onClick={handleLogout}
                className="p-2 text-gray-400 hover:text-red-600 transition-colors"
                title="Se déconnecter"
                aria-label="Se déconnecter"
              >
                <LogOut size={20} />
              </button>
            </div>
          ) : (
            <Link
              href="/login"
              className="flex items-center gap-2 p-1 pl-3 border border-gray-200 rounded-full hover:bg-gray-50 transition-colors"
            >
              <span className="hidden sm:inline text-sm font-medium">
                Se connecter
              </span>
              <div className="bg-gray-100 p-1 rounded-full">
                <User size={20} className="text-gray-500" />
              </div>
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}
