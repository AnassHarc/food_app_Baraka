import { z } from 'zod';

const isoDate = z.string().refine(
  (value) => !Number.isNaN(Date.parse(value)),
  'Date invalide (format ISO attendu)',
);

const offerFields = z.object({
  title: z
    .string()
    .trim()
    .min(3, 'Le titre doit contenir au moins 3 caractères')
    .max(120),
  description: z.string().trim().max(2000).optional(),
  categoryId: z.uuid('Catégorie invalide'),
  originalPrice: z
    .number()
    .positive('Le prix doit être positif')
    .max(100000),
  discountedPrice: z
    .number()
    .positive('Le prix doit être positif')
    .max(100000),
  quantity: z
    .number()
    .int('La quantité doit être un nombre entier')
    .min(1, 'La quantité doit être au moins 1')
    .max(10000),
  pickupStart: isoDate,
  pickupEnd: isoDate,
  imageUrls: z.array(z.url('URL image invalide')).max(6),
  isActive: z.boolean().optional(),
});

function validateDateRange(
  data: { pickupStart?: string; pickupEnd?: string },
  ctx: z.RefinementCtx,
) {
  if (
    data.pickupStart &&
    data.pickupEnd &&
    new Date(data.pickupEnd).getTime() <= new Date(data.pickupStart).getTime()
  ) {
    ctx.addIssue({
      code: 'custom',
      path: ['pickupEnd'],
      message: "L'heure de fin doit être après l'heure de début",
    });
  }
}

function validatePrices(
  data: { originalPrice?: number; discountedPrice?: number },
  ctx: z.RefinementCtx,
) {
  if (
    data.originalPrice !== undefined &&
    data.discountedPrice !== undefined &&
    data.discountedPrice > data.originalPrice
  ) {
    ctx.addIssue({
      code: 'custom',
      path: ['discountedPrice'],
      message: 'Le prix réduit doit être inférieur au prix original',
    });
  }
}

export const createOfferSchema = offerFields
  .extend({
    imageUrls: z.array(z.url('URL image invalide')).max(6).default([]),
  })
  .superRefine((data, ctx) => {
    validateDateRange(data, ctx);
    validatePrices(data, ctx);
  });

export const updateOfferSchema = offerFields
  .partial()
  .superRefine((data, ctx) => {
    validateDateRange(data, ctx);
    validatePrices(data, ctx);
  });

export const listOffersQuerySchema = z.object({
  cityId: z.uuid().optional(),
  categoryId: z.uuid().optional(),
  businessId: z.uuid().optional(),
  q: z.string().trim().max(100).optional(),
});

export const offerIdSchema = z.uuid('Identifiant d&apos;offre invalide');

export type CreateOfferDto = z.infer<typeof createOfferSchema>;
export type UpdateOfferDto = z.infer<typeof updateOfferSchema>;
export type ListOffersQuery = z.infer<typeof listOffersQuerySchema>;
