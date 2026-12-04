import { z } from 'zod';

export const adminListQuerySchema = z.object({
  q: z.string().trim().max(100).optional(),
});

export const businessStatusFilterSchema = adminListQuerySchema.extend({
  status: z.enum(['PENDING', 'APPROVED', 'REJECTED']).optional(),
});

export const ordersFilterSchema = adminListQuerySchema.extend({
  status: z
    .enum(['PENDING', 'CONFIRMED', 'COLLECTED', 'CANCELLED', 'REFUNDED'])
    .optional(),
});

export const offersFilterSchema = adminListQuerySchema.extend({
  status: z.enum(['ACTIVE', 'INACTIVE']).optional(),
});

export const updateBusinessStatusSchema = z.object({
  status: z.enum(['PENDING', 'APPROVED', 'REJECTED']),
});

export const updateOfferModerationSchema = z.object({
  isActive: z.boolean(),
});

export const createCitySchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, 'Le nom de la ville est trop court')
    .max(80, 'Le nom de la ville est trop long'),
});

export const adminIdSchema = z.uuid('Identifiant invalide');

export type AdminListQuery = z.infer<typeof adminListQuerySchema>;
export type BusinessStatusFilter = z.infer<typeof businessStatusFilterSchema>;
export type OrdersFilter = z.infer<typeof ordersFilterSchema>;
export type OffersFilter = z.infer<typeof offersFilterSchema>;
export type UpdateBusinessStatusDto = z.infer<
  typeof updateBusinessStatusSchema
>;
export type UpdateOfferModerationDto = z.infer<
  typeof updateOfferModerationSchema
>;
export type CreateCityDto = z.infer<typeof createCitySchema>;
