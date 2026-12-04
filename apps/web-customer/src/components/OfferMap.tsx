'use client';

import { useEffect, useMemo } from 'react';
import Link from 'next/link';
import { CircleMarker, MapContainer, Popup, TileLayer, useMap } from 'react-leaflet';
import type { LatLngBoundsExpression, LatLngExpression } from 'leaflet';
import 'leaflet/dist/leaflet.css';

export interface MapOffer {
  id: string;
  title: string;
  discountedPrice: number;
  business: {
    name: string;
    address?: string;
    latitude?: number | null;
    longitude?: number | null;
  };
}

interface OfferMapProps {
  offers: MapOffer[];
  userLocation?: LatLngExpression | null;
  center?: LatLngExpression;
}

function isValidCoord(value: number | null | undefined): value is number {
  return typeof value === 'number' && Number.isFinite(value);
}

function FitBounds({ bounds }: { bounds: LatLngBoundsExpression | null }) {
  const map = useMap();

  useEffect(() => {
    if (!bounds) return;
    map.fitBounds(bounds, { padding: [40, 40], maxZoom: 15 });
  }, [map, bounds]);

  return null;
}

export function OfferMap({ offers, userLocation, center }: OfferMapProps) {
  const locatedOffers = useMemo(
    () =>
      offers.filter(
        (offer) =>
          isValidCoord(offer.business.latitude) &&
          isValidCoord(offer.business.longitude),
      ),
    [offers],
  );

  const bounds = useMemo((): LatLngBoundsExpression | null => {
    const points: [number, number][] = [];

    for (const offer of locatedOffers) {
      points.push([offer.business.latitude as number, offer.business.longitude as number]);
    }

    if (userLocation && Array.isArray(userLocation)) {
      points.push([userLocation[0] as number, userLocation[1] as number]);
    }

    if (points.length === 0) return null;
    if (points.length === 1) {
      return [
        [points[0][0] - 0.01, points[0][1] - 0.01],
        [points[0][0] + 0.01, points[0][1] + 0.01],
      ];
    }

    return points;
  }, [locatedOffers, userLocation]);

  const mapCenter: LatLngExpression =
    center ?? userLocation ?? [33.5731, -7.5898]; // Casablanca fallback

  return (
    <div className="h-[70vh] w-full overflow-hidden rounded-3xl border border-gray-100 shadow-sm">
      <MapContainer
        center={mapCenter}
        zoom={13}
        scrollWheelZoom={true}
        className="h-full w-full"
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />

        {locatedOffers.map((offer) => (
          <CircleMarker
            key={offer.id}
            center={[offer.business.latitude as number, offer.business.longitude as number]}
            radius={9}
            pathOptions={{ color: '#16a34a', fillColor: '#16a34a', fillOpacity: 0.9 }}
          >
            <Popup>
              <div className="min-w-[160px]">
                <p className="font-bold">{offer.title}</p>
                <p className="text-sm">{offer.business.name}</p>
                {offer.business.address && (
                  <p className="text-xs text-gray-600">{offer.business.address}</p>
                )}
                <p className="text-sm font-semibold text-green-700 my-1">
                  {offer.discountedPrice} MAD
                </p>
                <Link href={`/offers/${offer.id}`} className="text-green-600 underline">
                  Voir l&apos;offre
                </Link>
              </div>
            </Popup>
          </CircleMarker>
        ))}

        {userLocation && (
          <CircleMarker
            center={userLocation}
            radius={10}
            pathOptions={{ color: '#2563eb', fillColor: '#2563eb', fillOpacity: 0.9 }}
          >
            <Popup>Vous êtes ici</Popup>
          </CircleMarker>
        )}

        <FitBounds bounds={bounds} />
      </MapContainer>
    </div>
  );
}
