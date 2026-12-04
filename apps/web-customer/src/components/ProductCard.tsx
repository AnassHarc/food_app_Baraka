'use client';

import Link from 'next/link';
import Image from 'next/image';
import { Clock, MapPin } from 'lucide-react';

interface ProductCardProps {
  id: string;
  title: string;
  businessName: string;
  originalPrice: number;
  discountedPrice: number;
  pickupTime: string;
  distance: string;
  imageUrl: string;
}

export default function ProductCard({
  id,
  title,
  businessName,
  originalPrice,
  discountedPrice,
  pickupTime,
  distance,
  imageUrl,
}: ProductCardProps) {
  return (
    <Link href={`/offers/${id}`}>
      <div className="group bg-white rounded-2xl overflow-hidden border border-gray-100 shadow-sm hover:shadow-md transition-all duration-300 cursor-pointer h-full">
      <div className="relative h-48 w-full overflow-hidden">
        <Image
          src={imageUrl}
          alt={title}
          fill
          sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
          className="object-cover group-hover:scale-105 transition-transform duration-500"
        />
        <div className="absolute top-3 right-3 bg-white/90 backdrop-blur-sm px-3 py-1 rounded-full text-xs font-bold text-green-700 shadow-sm z-10">
          -{Math.round((1 - discountedPrice / originalPrice) * 100)}%
        </div>
      </div>
      
      <div className="p-4">
        <div className="flex justify-between items-start mb-1">
          <h3 className="font-bold text-gray-900 line-clamp-1">{title}</h3>
        </div>
        <p className="text-sm text-gray-500 mb-3 flex items-center gap-1">
          <MapPin size={14} className="text-orange-500" />
          {businessName} • {distance}
        </p>
        
        <div className="flex items-center gap-2 mb-4 text-xs bg-orange-50 text-orange-700 px-2 py-1 rounded-md w-fit">
          <Clock size={14} />
          Collecte : {pickupTime}
        </div>
        
        <div className="flex items-center justify-between">
          <div className="flex items-baseline gap-2">
            <span className="text-xl font-bold text-green-600">{discountedPrice} MAD</span>
            <span className="text-sm text-gray-400 line-through">{originalPrice} MAD</span>
          </div>
          <button className="bg-green-600 text-white text-sm font-bold px-4 py-2 rounded-xl hover:bg-green-700 transition-colors shadow-sm">
            Réserver
          </button>
        </div>
      </div>
      </div>
    </Link>
  );
}
