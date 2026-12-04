'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  LayoutDashboard,
  Store,
  Users,
  ShoppingBag,
  ShieldCheck,
  Map,
  CreditCard,
  MessageSquare,
  LogOut,
} from 'lucide-react';
import { clearSession } from '@shared/auth/index';

const MENU_ITEMS = [
  { icon: LayoutDashboard, label: "Vue d'ensemble", href: '/' },
  { icon: Store, label: 'Partenaires', href: '/partners' },
  { icon: Users, label: 'Clients', href: '/customers' },
  { icon: ShoppingBag, label: 'Commandes', href: '/orders' },
  { icon: ShieldCheck, label: 'Modération', href: '/moderation' },
  { icon: Map, label: 'Villes & Zones', href: '/cities' },
  { icon: CreditCard, label: 'Finances', href: '/finances' },
  { icon: MessageSquare, label: 'Avis & Plaintes', href: '/reviews' },
];

export default function Sidebar() {
  const pathname = usePathname();
  const router = useRouter();

  const handleLogout = () => {
    clearSession();
    router.replace('/login');
  };

  return (
    <aside className="w-64 bg-slate-900 text-slate-300 h-screen sticky top-0 flex flex-col">
      <div className="p-6">
        <Link href="/" className="flex items-center gap-2">
          <span className="text-2xl font-bold text-white">Baraka</span>
          <span className="text-[10px] bg-slate-800 text-slate-400 px-2 py-0.5 rounded-full font-bold uppercase tracking-wider">
            Admin
          </span>
        </Link>
      </div>

      <nav className="flex-1 px-4 py-4 space-y-1 overflow-y-auto">
        {MENU_ITEMS.map((item) => {
          const isActive =
            item.href === '/'
              ? pathname === '/'
              : pathname === item.href || pathname.startsWith(`${item.href}/`);

          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-colors ${
                isActive
                  ? 'bg-green-600 text-white'
                  : 'hover:bg-slate-800 hover:text-white'
              }`}
            >
              <item.icon size={20} />
              {item.label}
            </Link>
          );
        })}
      </nav>

      <div className="p-4 border-t border-slate-800">
        <button
          onClick={handleLogout}
          className="flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium text-slate-400 hover:bg-slate-800 hover:text-white w-full transition-colors"
        >
          <LogOut size={20} />
          Déconnexion
        </button>
      </div>
    </aside>
  );
}
