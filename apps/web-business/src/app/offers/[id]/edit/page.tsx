import EditOfferClient from './edit-offer-client';

// The editing screen is entirely client-side and depends on the dynamic route
// parameter, so it cannot be prerendered into an instant static shell.
export const instant = false;

export default async function EditOfferPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  return <EditOfferClient offerId={id} />;
}
