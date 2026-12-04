import OfferDetailsClient from './offer-details-client';

// The detail screen depends on the dynamic route parameter and loads its data
// on the client, so it is allowed to block instead of being prerendered.
export const instant = false;

export default async function OfferDetailsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  return <OfferDetailsClient id={id} />;
}
