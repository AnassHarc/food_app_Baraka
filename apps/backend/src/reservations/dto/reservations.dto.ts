import { z } from 'zod';

export const createReservationSchema = z.object({
  offerId: z.uuid('Offre invalide'),
  quantity: z
    .number()
    .int('La quantité doit être un nombre entier')
    .min(1, 'La quantité doit être au moins 1')
    .max(50, 'La quantité maximale est de 50 paniers'),
  paymentMethod: z.enum(['ONLINE', 'CASH_ON_PICKUP']),
});

export const qrCodeSchema = z
  .string()
  .trim()
  .min(4, 'Code QR invalide')
  .max(100, 'Code QR invalide');

export const reservationIdSchema = z.uuid('Réservation invalide');

export type CreateReservationDto = z.infer<typeof createReservationSchema>;
