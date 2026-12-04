import { z } from 'zod';

/**
 * Personnel management. Staff are `BusinessStaff` records linked to an
 * existing `User`. The owner (business) manages staff; staff cannot manage
 * staff. `add` links by `userId` or `email`.
 */
export const addStaffSchema = z
  .object({
    userId: z.uuid('Utilisateur invalide').optional(),
    email: z.email('Adresse email invalide').optional(),
    firstName: z.string().trim().min(1).max(50).optional(),
    lastName: z.string().trim().min(1).max(50).optional(),
    phone: z.string().trim().max(20).optional().nullable(),
  })
  .refine((data) => Boolean(data.userId || data.email), {
    message: 'userId ou email requis',
    path: ['email'],
  });

export const updateStaffSchema = z.object({
  email: z.email('Adresse email invalide').optional(),
  firstName: z.string().trim().min(1).max(50).optional(),
  lastName: z.string().trim().min(1).max(50).optional(),
  phone: z.string().trim().max(20).optional().nullable(),
});

export const staffIdSchema = z.uuid('Membre introuvable');

export type AddStaffDto = z.infer<typeof addStaffSchema>;
export type UpdateStaffDto = z.infer<typeof updateStaffSchema>;
